/**
 * RADIUS clients list. Shared list behaviour is in Rd.view.common.vcList; this adds New
 * client, Edit, Graphs and the way to the unknown clients. Classic's Mikrotik API window
 * (active hotspot / PPPoE sessions) is still Classic only.
 */
Ext.define('Rd.view.dynamicClients.vcDynamicClients', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcDynamicClients',

    requires: [
        'Rd.store.sDynamicClients'
    ],

    STORE       : 'Rd.store.sDynamicClients',
    API         : 'cDynamicClients',
    COLS_KEY    : 'rd-radius-clients-columns-v1',
    NOUN        : ['RADIUS client', 'RADIUS clients'],
    TITLE       : 'RADIUS clients',
    LABEL_FIELD : 'name',
    SEARCH_FIELD: 'name',

    ACTIONS: {
        unknown_clients : { place: 'head', text: 'Unknown clients', icon: 'fa-question-circle', fn: 'onUnknown' },
        add             : { place: 'head', text: 'New client',      icon: 'fa-plus',      fn: 'onAdd', cls: 'primary' },
        edit            : { place: 'bulk', text: 'Edit',            icon: 'fa-pen',       fn: 'onEditSel', single: true },
        graph           : { place: 'bulk', text: 'Graphs',          icon: 'fa-chart-bar', fn: 'onGraph', single: true },
        mikrotik_api    : { place: 'bulk', text: 'Mikrotik API',    icon: 'fa-cogs',      todo: true },
        'delete'        : { place: 'bulk', text: 'Delete',          icon: 'fa-trash',     fn: 'onBulkDelete', cls: 'danger' }
    },

    init: function () {
        var me = this, G = Rd.view.dynamicClients.gridDynamicClients;
        me.callParent(arguments);
        me.api().loadNasTypes().then(function (types) {
            types.forEach(function (t) { G.types[t.id] = t.name; });
            if (!me.destroyed) { me.lookup('grid').refresh(); }
        });
    },

    onAdd: function () {
        Rd.view.dynamicClients.pnlDynamicClient.open(null, this.store);
    },

    onUnknown: function () {
        this.redirectTo(Rd.getApplication().getController('cUnknownClients').listHash());
    },

    /** Classic's Graphs: usage through the client (user_stats by NAS-Identifier). */
    onGraph: function () {
        var r = this.one();
        if (r) {
            Rd.view.common.pnlUsageSheet.open({ graphType: 'dynamic_client', item: r.getId(), title: r.get('name'), sub: 'RADIUS client · usage', icon: 'router', mono: false });
        }
    },

    onBulkDelete: function () {
        var me = this, U = Rd.util.Ui, sel = me.selected(), ids = me.ids(), what = me.plural(ids.length);
        if (!ids.length) { return; }
        U.confirm('Delete ' + me.NOUN[ids.length === 1 ? 0 : 1],
            'Delete ' + (ids.length === 1 ? '<b>' + U.esc(sel[0].get('name')) + '</b>' : what) + '? This cannot be undone.<br><br>' +
            'Requests from ' + (ids.length === 1 ? 'that NAS' : 'those NASes') + ' are then no longer matched to a client: they can show up under Unknown clients.',
            function (btn) {
                if (btn !== 'yes') { return; }
                me.api().del(ids).then(function () {
                    U.toast('Deleted ' + what);
                    me.onClearSelection();
                    me.store.load();
                }, function (err) {
                    U.toast(U.errorText(err, 'Could not delete'));
                    me.store.load();
                });
            });
    }
});
