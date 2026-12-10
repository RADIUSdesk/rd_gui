/**
 * Usage graph controller: loads user-stats/index.json for the span, day and time zone, shows the
 * totals and the stacked bars, and recolours the chart from the CSS variables when the theme changes.
 */
Ext.define('Rd.view.common.vcUsageGraph', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcUsageGraph',

    URL     : '/cake4/rd_cake/user-stats/index.json',

    /**
     * No lookup() here: init runs while an enclosing form (the user / voucher drawer) is still
     * being built, and an early lookup makes Ext attach that form's fields twice ("Duplicate name").
     */
    init: function () {
        var me = this;
        Ext.asap(function () {
            if (!me.destroyed) { me.boot(); }
        });
    },

    /** One-time setup, once the surrounding views exist (also run by load() if that comes first). */
    boot: function (noLoad) {
        var me = this, S = Rd.util.Session;
        if (me.booted) { return; }
        me.booted = true;
        me.booting = true;
        me.lookup('day').setValue(new Date());
        me.tzId = S.timezoneId();
        S.loadTimezones().then(function (items) {
            var f = me.lookup('tz');
            if (me.destroyed || !f) { return; }
            f.getStore().setData(items);
            f.setValue(me.tzId);
        });
        Ext.on('rdtheme', me.applyColors, me);
        me.applyColors();
        me.updateNav();
        me.booting = false;
        if (!noLoad && me.getView().getItem()) {
            me.load();
        }
    },

    destroy: function () {
        Ext.un('rdtheme', this.applyColors, this);
        this.callParent();
    },

    // ------------------------------------------------------------ Loading

    span: function () {
        return this.lookup('span').getValue() || 'daily';
    },

    load: function () {
        if (this.booting) { return; }          // boot() loads once it is done
        this.boot(true);
        var me = this, v = me.getView(), chart = me.lookup('chart'), token = {},
            params = Ext.apply({
                type        : v.getGraphType(),
                username    : v.getItem(),
                span        : me.span(),
                day         : Ext.Date.format(me.lookup('day').getValue() || new Date(), 'd/m/Y'),
                timezone_id : me.tzId
            }, v.getParams() || {});
        if (!v.getItem()) {
            return;
        }
        me.loadToken = token;
        v.setMasked({ xtype: 'loadmask', message: 'Loading usage…' });
        Rd.util.Session.request(me.URL, params).then(function (r) {
            if (me.destroyed || me.loadToken !== token) { return; }
            v.setMasked(false);
            me.show(r);
        }, function (err) {
            if (me.destroyed || me.loadToken !== token) { return; }
            v.setMasked(false);
            me.show({ items: [], metaData: {} });
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load the usage'));
        });
        return chart;
    },

    /** The backend labels hours "Thu\n13:00", days "Mon 07 Dec" (week) and "07 Dec" (month). */
    shortLabel: function (t, span) {
        t = String(t || '');
        if (span === 'daily') {
            return t.split('\n').pop();
        }
        if (span === 'monthly') {
            return t.split(' ')[0];
        }
        return t.replace(/ \w+$/, '');      // "Mon 07"
    },

    show: function (r) {
        var me = this, U = Rd.util.Ui, span = me.span(), m = r.metaData || {}, items = r.items || [],
            any = items.some(function (i) { return (parseFloat(i.data_in) || 0) + (parseFloat(i.data_out) || 0) > 0; });
        me.niceAxis(items);         // Before the data: the chart redraws on setData
        me.lookup('chart').getStore().setData(items.map(function (i) {
            return Ext.apply({}, { label: String(i.time_unit).replace('\n', ' '), time_unit: me.shortLabel(i.time_unit, span) }, i);
        }));
        me.lookup('empty').setHidden(any);
        me.lookup('chart').setHidden(!any);     // An all-zero chart only shows "0 B" axes
        me.hasData = any;
        if (any && me.colorsPending) {
            me.applyColors();
        }
        me.lookup('totals').setHtml('<div class="rd-ug-t">' +
            '<span title="Data in"><i class="rd-ug-sw in"></i><b class="num">' + U.bytes(m.totalIn || r.totalIn) + '</b> in</span>' +
            '<span title="Data out"><i class="rd-ug-sw out"></i><b class="num">' + U.bytes(m.totalOut || r.totalOut) + '</b> out</span>' +
            '<span><i class="x-fa fa-exchange-alt"></i><b class="num">' + U.bytes(m.totalInOut || r.totalInOut) + '</b> total</span>' +
            (m.alias ? '<span><i class="x-fa fa-tag"></i>' + U.esc(m.alias) + '</span>' : '') +
            '<span class="rd-ug-period">' + U.esc(me.periodText()) + '</span></div>');
    },

    /** Round axis steps in bytes (1, 2, 2.5 or 5 × KB / MB / GB) instead of 25.7 MB, 51.3 MB, … */
    niceAxis: function (items) {
        var axis = this.lookup('chart').getAxes()[0], max = 0, unit = 1, raw, step, steps, mult;
        items.forEach(function (i) {
            max = Math.max(max, (parseFloat(i.data_in) || 0) + (parseFloat(i.data_out) || 0));
        });
        if (!max) {
            max = 1024;             // Nothing to show (the chart is hidden), but never a null range: that throws
        }
        while (max / unit >= 1024 && unit < Math.pow(1024, 4)) {
            unit *= 1024;
        }
        raw  = max / unit / 4;
        mult = Math.pow(10, Math.floor(Math.log10(raw)));
        step = [1, 2, 2.5, 5, 10].map(function (f) { return f * mult; }).filter(function (f) { return f >= raw; })[0];
        steps = Math.ceil(max / unit / step);
        axis.setMajorTickSteps(steps);
        axis.setMaximum(steps * step * unit);
    },

    periodText: function () {
        var d = this.lookup('day').getValue() || new Date(), span = this.span(), mon;
        if (span === 'daily') {
            return Ext.Date.format(d, 'l j M Y');
        }
        if (span === 'monthly') {
            return Ext.Date.format(d, 'F Y');
        }
        mon = Ext.Date.add(d, Ext.Date.DAY, -((d.getDay() + 6) % 7));     // Week starts on Monday (as the backend)
        return 'Week of ' + Ext.Date.format(mon, 'j M Y');
    },

    // ------------------------------------------------------------ Toolbar

    onSpanChange: function () {
        if (this.skipDay) { return; }
        this.updateNav();
        this.load();
    },

    /** Back to Day / today, without loading (a new user or device was set). */
    reset: function () {
        var me = this;
        if (!me.booted) { return; }
        me.skipDay = true;
        me.lookup('span').setValue('daily');
        me.lookup('day').setValue(new Date());
        me.skipDay = false;
        me.updateNav();
    },

    onDayChange: function () {
        if (this.skipDay) { return; }
        this.updateNav();
        this.load();
    },

    onTzChange: function (f, rec) {
        if (rec) {
            this.tzId = rec.get('id');
            this.load();
        }
    },

    step: function (dir) {
        var span = this.span(), d = this.lookup('day').getValue() || new Date(), next;
        next = span === 'monthly' ? Ext.Date.add(d, Ext.Date.MONTH, dir) : Ext.Date.add(d, Ext.Date.DAY, span === 'weekly' ? 7 * dir : dir);
        if (next > new Date()) {
            next = new Date();
        }
        this.lookup('day').setValue(next);
    },

    onBack: function () {
        this.step(-1);
    },

    onForward: function () {
        this.step(1);
    },

    /** No going past today (as Classic). */
    updateNav: function () {
        var d = this.lookup('day').getValue() || new Date(), today = Ext.Date.clearTime(new Date()), span = this.span(), last;
        last = span === 'monthly' ? (d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth()) :
            span === 'weekly' ? Ext.Date.add(Ext.Date.clearTime(d, true), Ext.Date.DAY, 7) > today :
            Ext.Date.clearTime(d, true) >= today;
        this.lookup('fwd').setDisabled(last);
        this.lookup('day').setMaxDate(new Date());
    },

    // ------------------------------------------------------------ Colours (follow the theme)

    cssVar: function (name, fallback) {
        var v = getComputedStyle(document.documentElement).getPropertyValue(name);
        return (v && v.trim()) || fallback;
    },

    applyColors: function () {
        var me = this, chart = me.lookup('chart'), c, fg, grid, label;
        if (!chart || chart.destroyed) { return; }
        // A chart without data has no axis range, and restyling its grid throws: do it once data comes
        if (!me.hasData) {
            me.colorsPending = true;
            return;
        }
        me.colorsPending = false;
        c    = [me.cssVar('--chart-in', '#1d5fd6'), me.cssVar('--chart-out', '#8fb5f2')];
        fg   = me.cssVar('--fg-2', '#46536b');
        grid = me.cssVar('--line', '#dfe6f0');
        label = { fillStyle: fg, fontSize: 11, fontFamily: me.cssVar('--f-ui', 'sans-serif') };
        chart.setColors(c);
        chart.getSeries()[0].setColors(c);
        chart.getSeries()[0].setHighlight({ fillStyle: me.cssVar('--accent-ink', '#1647a3'), strokeStyle: 'none' });
        chart.getAxes().forEach(function (a) {
            a.setLabel(label);
            a.setStyle({ strokeStyle: grid });
            if (a.getPosition() === 'left') {
                a.setGrid({ strokeStyle: grid, lineWidth: 1 });
            }
        });
        chart.redraw();
    }
});
