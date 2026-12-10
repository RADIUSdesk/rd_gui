/**
 * VLANs of one realm. The realm of the route and the way back are in
 * Rd.view.realms.vcRealmSub; this adds Add VLANs, Edit, Delete and the user links.
 */
Ext.define('Rd.view.realms.vcRealmVlans', {
    extend  : 'Rd.view.realms.vcRealmSub',
    alias   : 'controller.vcRealmVlans',

    requires: [
        'Rd.view.realms.vcRealmSub',
        'Rd.store.sRealmVlans'
    ],

    STORE       : 'Rd.store.sRealmVlans',
    API         : 'cRealmVlans',
    COLS_KEY    : 'rd-realm-vlans-columns-v1',
    NOUN        : ['VLAN', 'VLANs'],
    TITLE       : 'VLANs',
    LABEL_FIELD : 'vlan',
    SEARCH_FIELD: 'name',
    PART_TITLE  : 'VLANs',
    PART_SUB    : 'permanent users of this realm can be given one',

    ACTIONS: {
        back        : { place: 'head', text: 'Realms',     icon: 'fa-arrow-left', fn: 'onBack', cls: 'ghost' },
        add         : { place: 'head', text: 'Add VLANs',  icon: 'fa-plus',       fn: 'onAdd', cls: 'primary' },
        edit        : { place: 'bulk', text: 'Edit',       icon: 'fa-pen',        fn: 'onEditSel', single: true },
        'delete'    : { place: 'bulk', text: 'Delete',     icon: 'fa-trash',      fn: 'onBulkDelete', cls: 'danger' }
    },

    onAdd: function () {
        Rd.view.realms.pnlRealmVlan.open(null, this.store);
    },

    onRowTap: function (grid, loc) {
        var a = loc.event && loc.event.target && loc.event.target.closest && loc.event.target.closest('[data-username]');
        if (a) {
            var me = this;
            me.afterRowTap(function () { me.api().openUser(a.getAttribute('data-username')); });
            return;
        }
        this.callParent(arguments);
    },

    onBulkDelete: function () {
        var me = this, U = Rd.util.Ui, sel = me.selected(), ids = me.ids(), what = me.plural(ids.length),
            used = sel.filter(function (r) { return (r.get('permanent_users') || []).length; }),
            nUsers = used.reduce(function (n, r) { return n + r.get('permanent_users').length; }, 0);
        if (!ids.length) { return; }
        U.confirm('Delete ' + me.NOUN[ids.length === 1 ? 0 : 1],
            'Delete ' + (ids.length === 1 ? 'VLAN <b>' + U.esc(sel[0].get('vlan')) + '</b>' : what) + '? This cannot be undone.' +
            (nUsers ? '<br><br><b>' + nUsers + ' permanent user' + (nUsers === 1 ? '' : 's') + '</b> ' + (nUsers === 1 ? 'has' : 'have') +
                ' ' + (ids.length === 1 ? 'it' : 'one of them') + ': they then get no VLAN.' : ''),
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
