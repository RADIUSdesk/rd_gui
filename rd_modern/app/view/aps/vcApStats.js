/**
 * Controller of the SQM, WAN and VPN screens (Rd.view.aps.pnlApStats). A subclass implements
 * fetch() (resolves to the items), cardHtml(item), chartItems(item) (rows with time_unit,
 * data_in, data_out), chartHead(item), detailHtml(item), kpis(items) and emptyHtml().
 */
Ext.define('Rd.view.aps.vcApStats', {
    extend  : 'Rd.view.aps.vcApMon',
    alias   : 'controller.vcApStats',

    requires: ['Rd.view.aps.vcApMon'],

    init: function () {
        var me = this;
        me.lookup('cards').on('painted', function (c) {
            c.el.on('click', me.onCardClick, me);
            c.el.on('keydown', function (e) { if (e.getKey() === e.ENTER || e.getKey() === e.SPACE) { e.preventDefault(); me.onCardClick(e); } });
        }, me, { single: true });
        me.callParent();
    },

    fetch: function () { return Ext.Promise.resolve([]); },
    kpis: function () { return []; },
    emptyHtml: function () { return ''; },
    cardHtml: function () { return ''; },
    chartItems: function () { return []; },
    chartHead: function () { return ''; },
    detailHtml: function () { return ''; },

    load: function () {
        var me = this, token = {};
        me.token = token;
        me.busy(true);
        me.fetch().then(function (items) {
            if (me.destroyed || me.token !== token) { return; }
            me.busy(false);
            me.loaded = true;
            me.items = items;
            if (!Ext.Array.findBy(items, function (i) { return i.id === me.pickedId; })) {
                me.pickedId = items.length ? items[0].id : null;
            }
            me.renderAll();
        }, function (err) {
            if (me.destroyed || me.token !== token) { return; }
            me.busy(false);
            me.fail(err, 'this screen', me.lookup('cards'));
        });
    },

    picked: function () {
        var me = this;
        return Ext.Array.findBy(me.items || [], function (i) { return i.id === me.pickedId; });
    },

    renderAll: function () {
        var me = this, A = Rd.view.aps.vcApMon, items = me.items || [], p = me.picked(), k = me.kpis(items);
        me.lookup('kpis').setHidden(!items.length || !k.length);
        me.lookup('kpis').setHtml(A.kpisHtml(k));
        me.lookup('pickedBox').setHidden(!p);
        if (!items.length) {
            me.lookup('cards').setHtml(me.emptyHtml());
            return;
        }
        me.lookup('cards').setHtml('<div class="rd-apstat-grid">' + items.map(function (i) {
            var on = i.id === me.pickedId;
            return '<div class="rd-apstat-card' + (on ? ' on' : '') + '" data-id="' + Rd.util.Ui.esc(i.id) + '" tabindex="0" role="button" aria-pressed="' + on + '">' + me.cardHtml(i) + '</div>';
        }).join('') + '</div>');
        if (p) {
            me.lookup('chartHead').setHtml(me.chartHead(p));
            me.lookup('detail').setHtml(me.detailHtml(p));
            Rd.view.meshes.MeshMonitor.fillChart(me.lookup('chart'), me.lookup('chartEmpty'), me.chartItems(p));
        }
    },

    onCardClick: function (e) {
        var c = e.getTarget('.rd-apstat-card'), id;
        if (!c) { return; }
        id = c.getAttribute('data-id');
        this.pickedId = Ext.Array.findBy(this.items || [], function (i) { return String(i.id) === id; }).id;
        this.renderAll();
    },

    onTheme: function () {
        Rd.view.meshes.MeshMonitor.colorChart(this.lookup('chart'));
    }
});
