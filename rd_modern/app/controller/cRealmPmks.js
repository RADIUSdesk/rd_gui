/**
 * RADIUS → Realms → PMKs of one realm (Classic: Realms, select a realm, PMKs, which opens a
 * "PMKs For <realm>" tab). Here a page under Realms: #cloud/:cloudId/realms/:realmId/pmks.
 *
 * How the backend keeps them (RealmSsidsController, RealmSsidsTable, PpskBehavior):
 *   - A realm has SSIDs (names unique within the realm). For each SSID there is a PMK for
 *     every permanent user of the realm with a PPSK: PBKDF2(PPSK, SSID name), which
 *     FreeRADIUS (ppsk.pl) uses to tell which user a Private PSK client is. PMKs are made by
 *     the backend, never typed in.
 *   - Adding an SSID makes its PMKs; renaming one works them out again; deleting one deletes
 *     them. A user's PPSK being added, changed or removed updates them (PpskBehavior).
 *   - recalculate deletes the PMKs of one SSID (or all, realm_ssid_id 0) and makes them again.
 *   - add and edit do not check rights or the cloud; delete checks rights only.
 * The realm of the route and the routing helpers are in Rd.controller.cRealmSub.
 */
Ext.define('Rd.controller.cRealmPmks', {
    extend  : 'Rd.controller.cRealmSub',

    requires: [
        'Rd.controller.cRealmSub',
        'Rd.model.mRealmPmk',
        'Rd.store.sRealmPmks',
        'Rd.view.realms.pnlRealmPmks',
        'Rd.view.realms.pnlRealmSsid'
    ],

    PART        : 'pmks',
    PAGE_XTYPE  : 'pnlRealmPmks',
    DRAWER      : 'Rd.view.realms.pnlRealmSsid',
    FALLBACK_IDS: ['reload', 'add', 'delete', 'edit', 'recalculate'],

    config  : {
        urlSsids        : '/cake4/rd_cake/realm-ssids/cmb-index.json',
        urlList         : '/cake4/rd_cake/realm-ssids/index.json',
        urlAdd          : '/cake4/rd_cake/realm-ssids/add.json',
        urlEdit         : '/cake4/rd_cake/realm-ssids/edit.json',
        urlDelete       : '/cake4/rd_cake/realm-ssids/delete.json',
        urlRecalculate  : '/cake4/rd_cake/realm-ssids/recalculate.json',
        urlMenu         : '/cake4/rd_cake/realm-ssids/menu-for-grid.json'
    },

    routes: {
        'cloud/:cloudId/realms/:realmId/pmks': {
            before  : 'beforeSecure',
            action  : 'onPart',
            conditions: { ':realmId': '([0-9]+)' }
        }
    },

    // ---------------------------------------------------------------- API

    /** The realm's SSIDs: [{ id, name }] (without Classic's "**ALL SSIDS**" row). */
    ssids: function () {
        return Rd.util.Session.request(this.getUrlSsids(), { realm_id: this.realm.id }).then(function (r) {
            return (r.items || []).filter(function (s) { return s.id; });
        });
    },

    /** Number of PMKs of one SSID (0 = all). */
    pmkCount: function (ssidId) {
        return Rd.util.Session.request(this.getUrlList(), {
            realm_id: this.realm.id, realm_ssid_id: ssidId || 0, page: 1, start: 0, limit: 1, sort: 'ppsk', dir: 'ASC'
        }).then(function (r) { return r.totalCount || 0; });
    },

    addSsid: function (name) {
        return Rd.util.Session.request(this.getUrlAdd(), { realm_id: this.realm.id, name: name }, 'POST');
    },

    editSsid: function (id, name) {
        return Rd.util.Session.request(this.getUrlEdit(), { id: id, name: name }, 'POST');
    },

    delSsid: function (id) {
        return Rd.util.Session.request(this.getUrlDelete(), null, 'POST', [{ id: id }]);
    },

    recalculate: function (ssidId) {
        return Rd.util.Session.request(this.getUrlRecalculate(), null, 'POST', { realm_ssid_id: String(ssidId || 0), realm_id: this.realm.id });
    }
});
