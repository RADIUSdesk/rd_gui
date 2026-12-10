/**
 * VLANs of one realm. Shared list behaviour is in Rd.view.common.vcList; this ties the list
 * to the realm in the route (cRealmVlans.realm), and adds Add VLANs, Edit and the way back
 * to Realms.
 */
Ext.define('Rd.view.realms.vcRealmVlans', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcRealmVlans',

    requires: [
        'Rd.store.sRealmVlans'
    ],

    STORE       : 'Rd.store.sRealmVlans',
    API         : 'cRealmVlans',
    COLS_KEY    : 'rd-realm-vlans-columns-v1',
    NOUN        : ['VLAN', 'VLANs'],
    TITLE       : 'VLANs',
    LABEL_FIELD : 'vlan',
    SEARCH_FIELD: 'name',

    ACTIONS: {
        back        : { place: 'head', text: 'Realms',     icon: 'fa-arrow-left', fn: 'onBack', cls: 'ghost' },
        add         : { place: 'head', text: 'Add VLANs',  icon: 'fa-plus',       fn: 'onAdd', cls: 'primary' },
        edit        : { place: 'bulk', text: 'Edit',       icon: 'fa-pen',        fn: 'onEditSel', single: true },
        'delete'    : { place: 'bulk', text: 'Delete',     icon: 'fa-trash',      fn: 'onBulkDelete', cls: 'danger' }
    },

    onStoreCreated: function (store) {
        var r = this.api().realm;
        store.getProxy().setExtraParam('realm_id', r ? r.id : 0);
    },

    /** The route picked a realm (maybe another one than last time). */
    showRealm: function (realm) {
        var me = this, px = me.store.getProxy();
        if (px.getExtraParams().realm_id !== realm.id || me.shownCloud !== Rd.util.Session.cloudId) {
            me.shownCloud = Rd.util.Session.cloudId;
            px.setExtraParam('realm_id', realm.id);
            me.onClearSelection();
            me.store.removeAll();
            me.store.currentPage = 1;
            me.applyFilters();
        }
        me.lookup('head').setHtml(me.headHtml(me.store.getTotalCount() || 0));
        realm.loading.then(function () {
            if (me.destroyed || me.api().realm !== realm) { return; }
            if (realm.missing) {
                Rd.util.Ui.toast('This cloud has no realm ' + realm.id);
                me.redirectTo(Rd.getApplication().getController('cRealms').listHash(), { replace: true });
                return;
            }
            me.lookup('head').setHtml(me.headHtml(me.store.getTotalCount() || 0));
        });
    },

    /** The cloud changed: the route that did it shows the right realm (or Realms) next. */
    onCloudChange: function () {
        this.onClearSelection();
        this.loadActions();
    },

    /** The first load (init) waits for showRealm when there is no realm yet. */
    onBeforeLoad: function () {
        if (!this.store.getProxy().getExtraParams().realm_id) {
            return false;
        }
        return this.callParent(arguments);
    },

    /** "Realms" (back) is always there. */
    renderActions: function (rights) {
        if (rights) {
            var ids = ['back'].concat(rights.ids);
            rights = Ext.apply({}, { ids: ids, has: function (id) { return ids.indexOf(id) !== -1; } }, rights);
        }
        this.callParent([rights]);
    },

    headHtml: function (total) {
        var U = Rd.util.Ui, S = Rd.util.Session, r = this.api().realm || {};
        return '<div class="rd-crumb">' + U.esc(S.cloudName || '') + ' › <a href="#cloud/' + S.cloudId + '/realms">Realms</a>' +
            (r.name ? ' › <a href="#cloud/' + S.cloudId + '/realms/' + r.id + '">' + U.esc(r.name) + '</a>' : '') + '</div>' +
            '<h1>VLANs' + (r.name ? ' of ' + U.esc(r.name) : '') + '</h1><p>' + this.countHtml(total) + ' · permanent users of this realm can be given one</p>';
    },

    onBack: function () {
        this.redirectTo(Rd.getApplication().getController('cRealms').listHash());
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
