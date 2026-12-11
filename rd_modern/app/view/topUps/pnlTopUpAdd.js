/**
 * "New top-up" (Classic winTopUpAdd): a right-side drawer over the Top-ups list. Not routed.
 *
 *   Rd.view.topUps.pnlTopUpAdd.open();                              // pick the user in the drawer
 *   Rd.view.topUps.pnlTopUpAdd.open({ id: 12, username: 'alice' }); // for this user
 *
 * The backend applies a top-up as soon as it is saved (see Rd.controller.cTopUps), so the
 * drawer says what it will do before it is added.
 */
Ext.define('Rd.view.topUps.pnlTopUpAdd', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlTopUpAdd',

    statics: {
        open: function (o) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.topUps.pnlTopUpAdd');
                Ext.Viewport.add(d);
            }
            d.show();
            d.start(o || {});
            return d;
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.hide();
            }
        }
    },

    side        : 'right',
    cls         : 'rd-drawer rd-topup',
    modal       : true,
    hideOnMaskTap: true,
    padding     : 0,
    width       : 520,
    maxWidth    : '100%',
    layout      : { type: 'vbox', align: 'stretch' },

    UNITS: {
        data: [{ text: 'MB', value: 'mb' }, { text: 'GB', value: 'gb' }],
        time: [{ text: 'Minutes', value: 'minutes' }, { text: 'Hours', value: 'hours' }, { text: 'Days', value: 'days' }]
    },

    items: [{
        xtype       : 'component',
        itemId      : 'head',
        cls         : 'rd-d-head',
        html        : '<div class="row"><div class="rd-avatar lg"><i class="x-fa fa-coins"></i></div>' +
                      '<div class="who"><h3>New top-up</h3><div class="s">Add data, time or days to a permanent user</div></div>' +
                      '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close"><svg class="i"><use href="#i-x"/></svg></button></div>'
    }, {
        xtype       : 'container',
        cls         : 'rd-d-body',
        flex        : 1,
        scrollable  : 'y',
        layout      : { type: 'vbox', align: 'stretch' },
        items: [{
            xtype       : 'combobox',
            itemId      : 'user',
            cls         : 'rd-field',
            label       : 'Permanent user',
            labelAlign  : 'top',
            errorTarget : 'under',
            valueField  : 'id',
            displayField: 'username',
            queryMode   : 'remote',
            queryParam  : 'query',   // the backend's combo filter (username LIKE)
            minChars    : 1,
            forceSelection: true,
            clearable   : false,
            placeholder : 'Type to search',
            store       : {
                fields  : ['id', 'username'],
                pageSize: 25,
                proxy   : {
                    type    : 'ajax',
                    url     : '/cake4/rd_cake/permanent-users/index.json',
                    reader  : { type: 'json', rootProperty: 'items', totalProperty: 'totalCount' }
                }
            }
        }, {
            xtype: 'component', cls: 'rd-section-t', html: 'Top-up'
        }, {
            xtype       : 'segmentedbutton',
            itemId      : 'type',
            cls         : 'rd-seg rd-topup-type',
            allowDepress: false,
            value       : 'days_to_use',
            items       : [
                { text: 'Days to use', value: 'days_to_use', iconCls: 'x-fa fa-calendar-plus' },
                { text: 'Data',        value: 'data',        iconCls: 'x-fa fa-database' },
                { text: 'Time',        value: 'time',        iconCls: 'x-fa fa-clock' }
            ]
        }, {
            xtype   : 'container',
            cls     : 'rd-form2',
            layout  : 'auto',
            defaults: { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false },
            items: [{
                xtype       : 'numberfield',
                itemId      : 'value',
                label       : 'Days',
                value       : 1,
                minValue    : 1,
                maxValue    : 1000,
                decimals    : 0
            }, {
                xtype       : 'selectfield',
                itemId      : 'unit',
                label       : 'Unit',
                autoSelect  : true,
                hidden      : true,
                options     : [{ text: 'MB', value: 'mb' }]
            }, {
                xtype       : 'textfield',
                itemId      : 'comment',
                cls         : 'rd-field full',
                label       : 'Comment',
                maxLength   : 255
            }]
        }, {
            xtype   : 'component',
            itemId  : 'preview',
            cls     : 'rd-note info'
        }]
    }, {
        xtype   : 'container',
        cls     : 'rd-d-foot',
        layout  : { type: 'hbox', align: 'center' },
        items: [
            { xtype: 'component', flex: 1 },
            { xtype: 'button', itemId: 'cancelBtn', cls: 'rd-btn', text: 'Cancel' },
            { xtype: 'button', itemId: 'saveBtn', cls: 'rd-btn primary', text: 'Add top-up', iconCls: 'x-fa fa-plus' }
        ]
    }],

    initialize: function () {
        var me = this;
        me.callParent();
        me.down('#type').on('change', function () { me.syncType(); });
        ['#user', '#value', '#unit'].forEach(function (s) {
            me.down(s).on('change', function (f) { if (f.setError) { f.setError(null); } me.renderPreview(); });
        });
        me.down('#value').on('action', function () { me.save(); });   // Enter
        me.down('#comment').on('action', function () { me.save(); });
        me.down('#saveBtn').setHandler(function () { me.save(); });
        me.down('#cancelBtn').setHandler(function () { me.hide(); });
        me.down('#head').on('painted', function (c) {
            c.el.on('click', function () { me.hide(); }, null, { delegate: '[data-act=close]' });
        }, null, { single: true });
    },

    api: function () {
        return Rd.getApplication().getController('cTopUps');
    },

    /** o: { id, username } to top up that user, or nothing to pick one. */
    start: function (o) {
        var me = this, user = me.down('#user');
        me.starting = true;
        user.getStore().removeAll();
        if (o.id) {
            user.getStore().loadData([{ id: o.id, username: o.username }]);
            user.setValue(o.id);
        } else {
            user.setValue(null);
        }
        me.down('#type').setValue('days_to_use');
        me.down('#value').setValue(1);
        me.down('#comment').setValue('');
        [user, me.down('#value')].forEach(function (f) { f.setError(null); });
        me.down('#saveBtn').setDisabled(false);
        me.starting = false;
        me.syncType();
        if (!o.id) {
            Ext.defer(function () { if (!me.destroyed && !me.getHidden()) { user.focus(); } }, 300);
        }
    },

    syncType: function () {
        var me = this, t = me.down('#type').getValue(), unit = me.down('#unit'), units = me.UNITS[t];
        me.down('#value').setLabel(t === 'days_to_use' ? 'Days' : 'Amount');
        unit.setHidden(!units);
        if (units) {
            unit.setOptions(units);
            unit.setValue(units[0].value);
        }
        me.renderPreview();
    },

    /** The params Classic's form sends: type, value and the unit of that type. */
    collect: function () {
        var me = this, t = me.down('#type').getValue(), p = {
            permanent_user_id   : me.down('#user').getValue(),
            type                : t,
            value               : me.down('#value').getValue(),
            comment             : (me.down('#comment').getValue() || '').trim()
        };
        if (t === 'data') { p.data_unit = me.down('#unit').getValue(); }
        if (t === 'time') { p.time_unit = me.down('#unit').getValue(); }
        return p;
    },

    /** "Adds 500 MB to alice's data" and so on, from the backend's rules (TopUpService). */
    describe: function (p) {
        var U = Rd.util.Ui, rec = this.down('#user').getSelection(),
            who = rec ? '<b class="mono">' + U.esc(rec.get('username')) + '</b>' : 'the user',
            v = p.value, unit = Ext.Array.findBy(this.UNITS[p.type] || [], function (u) { return u.value === (p.data_unit || p.time_unit); });
        if (!v) {
            return '';
        }
        if (p.type === 'days_to_use') {
            return 'Moves the end date of ' + who + ' on by <b>' + v + (v === 1 ? ' day' : ' days') + '</b>; ' +
                'when it has passed (or there is none), from today.';
        }
        unit = unit ? (v === 1 ? unit.text.replace(/s$/, '') : unit.text) : '';
        return 'Adds <b>' + v + ' ' + U.esc(p.type === 'data' ? unit : unit.toLowerCase()) + '</b> to the ' +
            (p.type === 'data' ? 'data' : 'time') + ' allowance of ' + who + ' (Rd-Total-' + (p.type === 'data' ? 'Data' : 'Time') + ').';
    },

    renderPreview: function () {
        var me = this, html = me.describe(me.collect());
        me.down('#preview').setHtml(html ? '<i class="x-fa fa-info-circle"></i> ' + html + ' It is applied as soon as it is added.' : '');
        me.down('#preview').setHidden(!html);
    },

    validate: function () {
        var me = this, ok = true, user = me.down('#user'), val = me.down('#value'), v = val.getValue();
        if (!user.getValue()) {
            user.setError('Pick the user to top up');
            ok = false;
        }
        if (!v || v < 1 || v > 1000 || Math.round(v) !== v) {
            val.setError('A whole number from 1 to 1000');
            ok = false;
        }
        return ok;
    },

    save: function () {
        var me = this, U = Rd.util.Ui, btn = me.down('#saveBtn'), p, rec, label;
        if (btn.getDisabled() || !me.validate()) {
            return;
        }
        p = me.collect();
        rec = me.down('#user').getSelection();
        label = Rd.controller.cTopUps.amount(p.type === 'data' ? { type: 'data', data: p.value * (p.data_unit === 'gb' ? 1073741824 : 1048576) } :
            p.type === 'time' ? { type: 'time', time: p.value * ({ minutes: 60, hours: 3600, days: 86400 })[p.time_unit] } :
            { type: 'days_to_use', days_to_use: p.value });
        btn.setDisabled(true);
        me.api().add(p).then(function () {
            U.toast('Added ' + label + (rec ? ' to ' + rec.get('username') : ''));
            Ext.fireEvent('rdtopupschange');
            if (!me.destroyed) { me.hide(); }
        }, function (err) {
            U.toast(U.errorText(err, 'Could not add the top-up'));
        }).then(function () {
            if (!me.destroyed) { btn.setDisabled(false); }
        });
    }
});
