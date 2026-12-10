/**
 * NAS list. Shared list behaviour is in Rd.view.common.vcList; this adds New NAS, Edit,
 * Graphs and Delete (a system wide NAS only for root, as the backend refuses the rest).
 * Classic's Mikrotik API window (the action column cog) is still Classic only.
 */
Ext.define('Rd.view.nas.vcNasList', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcNasList',

    requires: [
        'Rd.store.sNas'
    ],

    STORE       : 'Rd.store.sNas',
    API         : 'cNas',
    COLS_KEY    : 'rd-nas-columns-v1',
    NOUN        : ['NAS', 'NAS devices'],
    TITLE       : 'NAS',
    LABEL_FIELD : 'shortname',
    SEARCH_FIELD: 'shortname',

    ACTIONS: {
        add     : { place: 'head', text: 'New NAS',  icon: 'fa-plus',      fn: 'onAdd', cls: 'primary' },
        edit    : { place: 'bulk', text: 'Edit',     icon: 'fa-pen',       fn: 'onEditSel', single: true },
        graph   : { place: 'bulk', text: 'Graphs',   icon: 'fa-chart-bar', fn: 'onGraph', single: true },
        'delete': { place: 'bulk', text: 'Delete',   icon: 'fa-trash',     fn: 'onBulkDelete', cls: 'danger' }
    },

    init: function () {
        var me = this, G = Rd.view.nas.gridNas;
        me.callParent(arguments);
        me.api().loadNasTypes().then(function (types) {
            types.forEach(function (t) { G.types[t.id] = t.name; });
            if (!me.destroyed) { me.lookup('grid').refresh(); }
        });
    },

    /** NAS devices are matched on their IP address; RADIUS clients on their NAS-Identifier. */
    headHtml: function (total) {
        var U = Rd.util.Ui;
        return '<div class="rd-crumb">' + U.esc(Rd.util.Session.cloudName || '') + '</div><h1>' + U.esc(this.TITLE) + '</h1>' +
            '<p>' + this.countHtml(total) + ' · known by their IP address (for clients known by their NAS-Identifier, see <a class="rd-link" href="#radius-clients">RADIUS clients</a>)</p>';
    },

    onAdd: function () {
        Rd.view.nas.pnlNas.open(null, this.store);
    },

    /** Classic's Graphs: usage through the NAS (user_stats by its NAS-Identifier). */
    onGraph: function () {
        var r = this.one();
        if (r) {
            Rd.view.common.pnlUsageSheet.open({ graphType: 'nas', item: r.getId(), title: r.get('shortname'), sub: 'NAS · ' + r.get('nasname') + ' · usage', icon: 'server', mono: false });
        }
    },

    onBulkDelete: function () {
        var me = this, U = Rd.util.Ui, sel = me.selected(), ids = me.ids(), what = me.plural(ids.length),
            sys = sel.filter(function (r) { return r.get('for_system'); });
        if (!ids.length) { return; }
        if (sys.length && !me.api().isRoot()) {
            U.toast('Only root may delete a system wide NAS: ' + sys.map(function (r) { return r.get('shortname'); }).join(', '));
            return;
        }
        U.confirm('Delete ' + me.NOUN[ids.length === 1 ? 0 : 1],
            'Delete ' + (ids.length === 1 ? '<b>' + U.esc(sel[0].get('shortname')) + '</b>' : what) + '? This cannot be undone.<br><br>' +
            'FreeRADIUS then no longer answers requests from ' + (ids.length === 1 ? 'that address' : 'those addresses') +
            (sys.length ? '.<br><br><b>' + (sys.length === 1 ? 'One is' : sys.length + ' are') + ' system wide</b>: every cloud loses ' + (sys.length === 1 ? 'it' : 'them') + '.' : '.'),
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
