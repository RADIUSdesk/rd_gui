/**
 * RADIUS → Realms: routes plus every backend call the views make.
 * Endpoints and parameters are the ones the Classic GUI uses (rd/classic cRealms,
 * winRealmAdd, pnlRealmDetail, pnlRealmGraphs).
 *
 * How the backend keeps a realm (RealmsController, RealmsTable):
 *   - A realm belongs to one cloud; its name must be unique over all clouds.
 *   - add / edit take the form fields as Classic posts them. The three "Add suffix when
 *     creating ..." boxes are on when their key is sent (any value but 'null') and off when
 *     it is left out.
 *   - delete also deletes, through dependent associations, the realm's PERMANENT USERS,
 *     VOUCHERS and BYOD DEVICES, plus its VLANs, SSIDs, PMKs, admins and Passpoint profile.
 *     The views count them first and say so.
 *   - Users are linked to a realm by id (realm_id); usage (user_stats) by its name.
 *   - upload_logo replaces icon_file_name and then deletes the old file, even when that is
 *     the shared default logo.png of every realm: so the Modern GUI leaves logos to Classic.
 * Shared list plumbing (rights, lookups, routing helpers) is in Rd.controller.cList.
 */
Ext.define('Rd.controller.cRealms', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mRealm',
        'Rd.store.sRealms',
        'Rd.view.realms.pnlRealms',
        'Rd.view.realms.pnlRealm'
    ],

    SECTION     : 'realms',
    PAGE_XTYPE  : 'pnlRealms',
    DRAWER      : 'Rd.view.realms.pnlRealm',
    FALLBACK_IDS: ['reload', 'add', 'delete', 'edit', 'csv'],

    /** The columns Classic's CSV window offers (its grid's columns), in that order. */
    CSV_COLUMNS: [
        'id', 'name', 'phone', 'fax', 'cell', 'email', 'url', 'twitter', 'facebook', 'youtube',
        'google_plus', 'linkedin', 't_c_title', 't_c_content', 'created', 'modified'
    ],

    config  : {
        urlAdd          : '/cake4/rd_cake/realms/add.json',
        urlEdit         : '/cake4/rd_cake/realms/edit.json',
        urlDelete       : '/cake4/rd_cake/realms/delete.json',
        urlView         : '/cake4/rd_cake/realms/view.json',
        urlList         : '/cake4/rd_cake/realms/index.json',
        urlExportCsv    : '/cake4/rd_cake/realms/export-csv',
        urlLogoBase     : '/cake4/rd_cake/img/realms/',
        urlMenu         : '/cake4/rd_cake/realms/menu-for-grid.json',
        urlUsers        : '/cake4/rd_cake/permanent-users/index.json',
        urlVouchers     : '/cake4/rd_cake/vouchers/index.json',
        urlDevices      : '/cake4/rd_cake/devices/index.json',
        urlVlans        : '/cake4/rd_cake/realm-vlans/index.json',
        urlPmks         : '/cake4/rd_cake/realm-ssids/index.json',
        urlPasspoint    : '/cake4/rd_cake/realm-passpoint-profiles/view.json'
    },

    routes: {
        'realms': {
            before  : 'beforeSecure',
            action  : 'onCurrentCloud'
        },
        'cloud/:cloudId/realms': {
            before  : 'beforeSecure',
            action  : 'onList'
        },
        'cloud/:cloudId/realms/:realmId': {
            before  : 'beforeSecure',
            action  : 'onItem',
            conditions: {
                ':realmId': '([0-9]+)'
            }
        }
    },

    /** Classic offers Graphs on every realm (its row menu), whatever menu-for-grid says. */
    makeRights: function (ids, fallback) {
        if (ids.indexOf('graph') === -1) {
            ids.push('graph');
        }
        return this.callParent([ids, fallback]);
    },

    /** Realms changed: the realm pickers on other pages must reload theirs. */
    changed: function () {
        Ext.fireEvent('rdlookupschange');
    },

    logoUrl: function (file) {
        return file ? this.getUrlLogoBase() + encodeURIComponent(file) : null;
    },

    // ---------------------------------------------------------------- API

    /** One realm (view.json): every column, or null when there is none. */
    view: function (id) {
        return Rd.util.Session.request(this.getUrlView(), { realm_id: id }).then(function (r) {
            return r.data && r.data.id ? r.data : null;
        });
    },

    add: function (p) {
        return Rd.util.Session.request(this.getUrlAdd(), p, 'POST');
    },

    edit: function (p) {
        return Rd.util.Session.request(this.getUrlEdit(), p, 'POST');
    },

    del: function (ids) {
        return Rd.util.Session.request(this.getUrlDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    /**
     * What deleting a realm takes with it: { users, vouchers, devices, vlans, pmks, passpoint (1 / 0) } (counts; null where
     * the count failed). Counted with the lists' own filter on realm_id.
     */
    counts: function (id) {
        var S = Rd.util.Session, q = {
            page: 1, start: 0, limit: 1,
            filter: Ext.encode([{ property: 'realm_id', field: 'realm_id', operator: 'eq', value: id }])
        }, one = function (url) {
            return S.request(url, q).then(function (r) { return r.totalCount || 0; }, function () { return null; });
        };
        return Ext.Promise.all([one(this.getUrlUsers()), one(this.getUrlVouchers()), one(this.getUrlDevices()),
            S.request(this.getUrlVlans(), { realm_id: id, page: 1, start: 0, limit: 1 }).then(function (r) { return r.totalCount || 0; }, function () { return null; }),
            S.request(this.getUrlPmks(), { realm_id: id, realm_ssid_id: 0, page: 1, start: 0, limit: 1, sort: 'ppsk', dir: 'ASC' }).then(function (r) { return r.totalCount || 0; }, function () { return null; }),
            S.request(this.getUrlPasspoint(), { realm_id: id }).then(function (r) { return r.data && r.data.id ? 1 : 0; }, function () { return null; })
        ]).then(function (c) {
            return { users: c[0], vouchers: c[1], devices: c[2], vlans: c[3], pmks: c[4], passpoint: c[5] };
        });
    },

    /** Counts for several realms: { id: counts }. */
    countsFor: function (ids) {
        var me = this;
        return Ext.Promise.all(ids.map(function (id) { return me.counts(id); })).then(function (res) {
            var map = {};
            ids.forEach(function (id, i) { map[id] = res[i]; });
            return map;
        });
    },

    /** "3 permanent users, 12 vouchers and 1 BYOD device" (only the ones there are). */
    countsText: function (c) {
        var parts = [], n = function (v, one, many) { if (v) { parts.push(Ext.util.Format.number(v, '0,000') + ' ' + (v === 1 ? one : many)); } };
        if (!c) { return ''; }
        n(c.users, 'permanent user', 'permanent users');
        n(c.vouchers, 'voucher', 'vouchers');
        n(c.devices, 'BYOD device', 'BYOD devices');
        n(c.vlans, 'VLAN', 'VLANs');
        n(c.pmks, 'PMK', 'PMKs');
        n(c.passpoint, 'Passpoint profile', 'Passpoint profiles');
        return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : (parts[0] || '');
    },

    /** Open a realm (from a realm link on another list): route to its drawer. */
    openRealm: function (id) {
        this.redirectTo(this.itemHash(id));
    }
});
