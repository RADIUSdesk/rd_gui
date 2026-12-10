/**
 * RADIUS → Realms → Passpoint (Hotspot 2.0) profile of one realm (Classic: Realms, select a
 * realm, Passpoint, which opens an "HS2.0 profile for <realm>" tab). Here a page under
 * Realms: #cloud/:cloudId/realms/:realmId/passpoint.
 *
 * How the backend keeps it (RealmPasspointProfilesController, ConnectController):
 *   - A realm has at most one profile: name, domain_name (home FQDN), eap_method
 *     (ttls_pap / ttls_mschap), anonymous_realm (outer identity anonymous@<realm>),
 *     ca_cert (PEM), domain_suffix_match (comma separated), plus lists of RCOIs (name +
 *     OI) and NAI realms.
 *   - save takes the profile fields and the lists as rcoi_name_add_<n> / rcoi_id_add_<n>
 *     and nai_realm_add_<n>. It first deletes the realm's lists, then saves the profile, then
 *     adds the lists one by one (not in a transaction: a failure part way leaves them short).
 *   - view returns the profile with its lists (data {} when there is none). There is no
 *     delete. view and save check rights but not that the realm is in the current cloud.
 *   - A permanent user of the realm downloads it for Android or Apple from the Connect pages
 *     (connect/android, connect/apple). Android uses the RCOIs (not the NAI realms); Apple
 *     uses both, but does not put the CA certificate in its profile.
 * The realm of the route and the routing helpers are in Rd.controller.cRealmSub.
 */
Ext.define('Rd.controller.cRealmPasspoint', {
    extend  : 'Rd.controller.cRealmSub',

    requires: [
        'Rd.controller.cRealmSub',
        'Rd.view.realms.pnlRealmPasspoint'
    ],

    PART        : 'passpoint',
    PAGE_XTYPE  : 'pnlRealmPasspoint',
    DRAWER      : null,

    config  : {
        urlView     : '/cake4/rd_cake/realm-passpoint-profiles/view.json',
        urlSave     : '/cake4/rd_cake/realm-passpoint-profiles/save.json',
        urlUsers    : '/cake4/rd_cake/permanent-users/index.json'
    },

    routes: {
        'cloud/:cloudId/realms/:realmId/passpoint': {
            before  : 'beforeSecure',
            action  : 'onPart',
            conditions: { ':realmId': '([0-9]+)' }
        }
    },

    /** The realm's profile ({ ..., realm_passpoint_rcois, realm_passpoint_nai_realms }) or null. */
    view: function (realmId) {
        return Rd.util.Session.request(this.getUrlView(), { realm_id: realmId || this.realm.id }).then(function (r) {
            return r.data && r.data.id ? r.data : null;
        });
    },

    /** p: profile fields; rcois: [{ name, rcoi_id }]; nais: [name]. */
    save: function (p, rcois, nais) {
        var d = Ext.apply({ realm_id: this.realm.id }, p);
        rcois.forEach(function (r, i) {
            d['rcoi_name_add_' + (i + 1)] = r.name;
            d['rcoi_id_add_' + (i + 1)] = r.rcoi_id;
        });
        nais.forEach(function (n, i) {
            d['nai_realm_add_' + (i + 1)] = n;
        });
        return Rd.util.Session.request(this.getUrlSave(), d, 'POST');
    },

    /** Permanent users of the realm (who can install the profile). */
    userCount: function () {
        return Rd.util.Session.request(this.getUrlUsers(), {
            page: 1, start: 0, limit: 1,
            filter: Ext.encode([{ property: 'realm_id', field: 'realm_id', operator: 'eq', value: this.realm.id }])
        }).then(function (r) { return r.totalCount || 0; });
    }
});
