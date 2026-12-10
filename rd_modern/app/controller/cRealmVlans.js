/**
 * RADIUS → Realms → VLANs of one realm (Classic: Realms, select a realm, VLANs, which opens
 * a "VLANs For <realm>" tab). Here a page under Realms:
 *   #cloud/:cloudId/realms/:realmId/vlans          the realm's VLANs
 *   #cloud/:cloudId/realms/:realmId/vlans/:vlanId  ... with that VLAN's drawer open
 *
 * How the backend keeps them (RealmVlansController, RealmVlansTable):
 *   - A VLAN number is unique within its realm. Permanent users of the realm can be given
 *     one (realm_vlan_id); RADIUS then hands that user the VLAN's number.
 *   - add with action 'range' adds vlan_start..vlan_end one by one, skipping numbers the
 *     realm has, and says nothing about how many it added. action 'single' adds one with a
 *     name and comment.
 *   - edit changes number, name and comment: users that have the VLAN get the new number.
 *   - delete leaves the users' realm_vlan_id pointing at nothing: they then get no VLAN.
 *   - Only index checks that the realm is in the current cloud; add, edit and delete take
 *     the ids as given.
 * Shared list plumbing (rights, routing helpers) is in Rd.controller.cList.
 */
Ext.define('Rd.controller.cRealmVlans', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mRealmVlan',
        'Rd.store.sRealmVlans',
        'Rd.view.realms.pnlRealmVlans',
        'Rd.view.realms.pnlRealmVlan'
    ],

    SECTION     : 'realms',
    NAV_ID      : 'realms',
    PAGE_XTYPE  : 'pnlRealmVlans',
    DRAWER      : 'Rd.view.realms.pnlRealmVlan',
    FALLBACK_IDS: ['reload', 'add', 'delete', 'edit'],

    /** VLAN numbers 802.1Q allows (Classic lets 4095 and 4096 through). */
    MIN: 1,
    MAX: 4094,

    config  : {
        urlAdd      : '/cake4/rd_cake/realm-vlans/add.json',
        urlEdit     : '/cake4/rd_cake/realm-vlans/edit.json',
        urlDelete   : '/cake4/rd_cake/realm-vlans/delete.json',
        urlList     : '/cake4/rd_cake/realm-vlans/index.json',
        urlMenu     : '/cake4/rd_cake/realm-vlans/menu-for-grid.json'
    },

    routes: {
        'cloud/:cloudId/realms/:realmId/vlans': {
            before  : 'beforeSecure',
            action  : 'onVlans',
            conditions: { ':realmId': '([0-9]+)' }
        },
        'cloud/:cloudId/realms/:realmId/vlans/:vlanId': {
            before  : 'beforeSecure',
            action  : 'onVlan',
            conditions: { ':realmId': '([0-9]+)', ':vlanId': '([0-9]+)' }
        }
    },

    /** The realm being shown: { id, name } (name null until known). */
    realm: null,

    setRealm: function (id) {
        var me = this, same;
        id = parseInt(id, 10);
        same = me.realm && me.realm.id === id && me.realm.cloudId === Rd.util.Session.cloudId;
        // Looked up on every visit (it may have been renamed or deleted since); the name
        // shown last time stays up meanwhile
        me.realm = { id: id, name: same ? me.realm.name : null, cloudId: Rd.util.Session.cloudId };
        me.realm.loading = Rd.getApplication().getController('cRealms').view(id).then(function (d) {
            if (me.realm && me.realm.id === id) {
                me.realm.name = d ? d.name : null;
                me.realm.missing = !d;
            }
            return d;
        }, function () { return null; });
    },

    showRealm: function (cloudId, realmId) {
        var page;
        if (!Rd.util.Session.setCloud(cloudId)) {
            Rd.util.Ui.toast('That cloud is not available to you');
            this.redirectTo('realms', { replace: true });
            return null;
        }
        this.setRealm(realmId);
        page = this.showList(cloudId);
        if (page) {
            page.getController().showRealm(this.realm);
        }
        return page;
    },

    onVlans: function (cloudId, realmId) {
        if (this.showRealm(cloudId, realmId)) {
            Rd.view.realms.pnlRealmVlan.hideIfOpen();
        }
    },

    onVlan: function (cloudId, realmId, vlanId) {
        var page = this.showRealm(cloudId, realmId);
        if (page) {
            Rd.view.realms.pnlRealmVlan.open(parseInt(vlanId, 10), page.getController().getListStore());
        }
    },

    listHash: function (realmId) {
        return 'cloud/' + Rd.util.Session.cloudId + '/realms/' + (realmId || (this.realm && this.realm.id)) + '/vlans';
    },

    /** A username in "Assigned to": open that permanent user. */
    openUser: function (username) {
        var users = Rd.getApplication().getController('cPermanentUsers'), me = this;
        Rd.util.Session.request(users.getUrlIndex(), {
            page: 1, start: 0, limit: 50,
            filter: Ext.encode([{ property: 'username', field: 'username', operator: 'like', value: username }])
        }).then(function (r) {
            var u = (r.items || []).filter(function (i) { return i.username === username; })[0];
            if (u) {
                me.redirectTo(users.userHash(u.id));
            } else {
                Rd.util.Ui.toast('No permanent user ' + username + ' in this cloud');
            }
        }, function (err) {
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not find ' + username));
        });
    },

    // ---------------------------------------------------------------- API

    /** One VLAN by id, from the list (the backend has no view call): record data or null. */
    view: function (id) {
        var me = this;
        return Rd.util.Session.request(me.getUrlList(), {
            realm_id: me.realm.id, page: 1, start: 0, limit: 1,
            filter: Ext.encode([{ property: 'id', field: 'id', operator: 'eq', value: id }])
        }).then(function (r) {
            var it = (r.items || []).filter(function (i) { return i.id === id; })[0];
            return it || null;
        });
    },

    /** How many VLANs the realm has. */
    count: function () {
        return Rd.util.Session.request(this.getUrlList(), { realm_id: this.realm.id, page: 1, start: 0, limit: 1 }).then(function (r) {
            return r.totalCount || 0;
        });
    },

    /** Numbers the realm has between a and b. */
    numbersIn: function (a, b) {
        return Rd.util.Session.request(this.getUrlList(), {
            realm_id: this.realm.id, page: 1, start: 0, limit: 5000,
            filter: Ext.encode([
                { property: 'vlan', field: 'vlan', operator: 'gt', value: a - 1 },
                { property: 'vlan', field: 'vlan', operator: 'lt', value: b + 1 }
            ])
        }).then(function (r) {
            return (r.items || []).map(function (i) { return i.vlan; });
        });
    },

    addRange: function (start, end) {
        return Rd.util.Session.request(this.getUrlAdd(), { realm_id: this.realm.id, action: 'range', vlan_start: start, vlan_end: end }, 'POST');
    },

    addOne: function (p) {
        return Rd.util.Session.request(this.getUrlAdd(), Ext.apply({ realm_id: this.realm.id, action: 'single' }, p), 'POST');
    },

    edit: function (p) {
        return Rd.util.Session.request(this.getUrlEdit(), p, 'POST');
    },

    del: function (ids) {
        return Rd.util.Session.request(this.getUrlDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    }
});
