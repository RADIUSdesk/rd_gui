/**
 * RADIUS → NAS: the classic FreeRADIUS clients (the nas table, matched on the source IP),
 * next to the RADIUS clients (dynamic clients, matched on the NAS-Identifier). Routes plus
 * every backend call the views make. Endpoints and parameters are the ones the Classic GUI
 * uses (rd/classic cNas, winNasAdd, pnlNasNas, pnlRealmsForNasCloud, gridRealmsForNas).
 *
 * How the backend keeps a NAS (NasController, RealmsController):
 *   - nasname (the IP address) must be unique over all clouds, shortname (the name) in its
 *     cloud. for_system (root only) puts it in cloud -1: every cloud then lists it, but only
 *     root may change or delete it.
 *   - add takes the basic fields, and the realms as one "<realm id>": true param each, or
 *     avail_for_all (no realm rows = any realm). It ignores the Mikrotik API settings.
 *   - edit sets the check boxes it knows (on_public_maps, session_auto_close, record_auth,
 *     ignore_acct, for_system) to 0 when left out, and keeps every mt_* param in na_settings.
 *     monitor off clears the NAS's na_states.
 *   - The realms of an existing NAS: list-realms-for-nas-cloud (this cloud's realms with a
 *     selected flag; clear_flag=true first removes this cloud's realm rows = any realm) and
 *     update-nas-realm (rows of { id, selected }).
 *   - test-mikrotik tests the saved mt_* settings.
 * Shared list plumbing (rights, lookups, routing helpers) is in Rd.controller.cList.
 */
Ext.define('Rd.controller.cNas', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mNas',
        'Rd.store.sNas',
        'Rd.view.nas.pnlNasList',
        'Rd.view.nas.pnlNas'
    ],

    SECTION     : 'nas',
    PAGE_XTYPE  : 'pnlNasList',
    DRAWER      : 'Rd.view.nas.pnlNas',
    FALLBACK_IDS: ['reload', 'add', 'delete', 'edit', 'graph'],

    /** NAS types that use the Mikrotik API settings (Classic vcNas). */
    MT_TYPES    : ['Mikrotik-API', 'Mikrotik-Rest-API'],

    config  : {
        urlAdd          : '/cake4/rd_cake/nas/add.json',
        urlEdit         : '/cake4/rd_cake/nas/edit.json',
        urlDelete       : '/cake4/rd_cake/nas/delete.json',
        urlView         : '/cake4/rd_cake/nas/view.json',
        urlTestMikrotik : '/cake4/rd_cake/nas/test-mikrotik.json',
        urlRealms       : '/cake4/rd_cake/realms/list-realms-for-nas-cloud.json',
        urlUpdateRealm  : '/cake4/rd_cake/realms/update-nas-realm.json',
        urlNasTypes     : '/cake4/rd_cake/nas/nas-types.json',
        urlMenu         : '/cake4/rd_cake/nas/menu-for-grid.json'
    },

    routes: {
        'nas': {
            before  : 'beforeSecure',
            action  : 'onCurrentCloud'
        },
        'cloud/:cloudId/nas': {
            before  : 'beforeSecure',
            action  : 'onList'
        },
        'cloud/:cloudId/nas/:nasId': {
            before  : 'beforeSecure',
            action  : 'onItem',
            conditions: {
                ':nasId': '([0-9]+)'
            }
        }
    },

    /** Root may make a NAS system wide, and change system wide ones (Classic: dashboard isRootUser). */
    isRoot: function () {
        var d = Rd.util.Session.data;
        return !!(d && d.isRootUser);
    },

    // ---------------------------------------------------------------- API

    /** One NAS with its mt_* settings (view.json), or null. */
    view: function (id) {
        return Rd.util.Session.request(this.getUrlView(), { nas_id: id }).then(function (r) {
            return r.data && r.data.id ? r.data : null;
        });
    },

    /** This cloud's realms: { realms: [{ id, name }], all, ids }. id null: a new NAS. */
    viewRealms: function (id) {
        var p = {};
        if (id) { p.na_id = id; }
        return Rd.util.Session.request(this.getUrlRealms(), p).then(function (r) {
            var items = r.items || [], ids = items.filter(function (x) { return x.selected; }).map(function (x) { return parseInt(x.id, 10); });
            return { realms: items, all: !ids.length, ids: ids };
        });
    },

    /**
     * all: true (any realm: clears this cloud's realm rows) or the realm ids to have, given
     * the ones it has now (was).
     */
    editRealms: function (id, all, ids, was) {
        var S = Rd.util.Session, rows;
        if (all) {
            return S.request(this.getUrlRealms(), { na_id: id, clear_flag: 'true' });
        }
        rows = ids.filter(function (r) { return was.indexOf(r) === -1; }).map(function (r) { return { id: r, selected: true }; })
            .concat(was.filter(function (r) { return ids.indexOf(r) === -1; }).map(function (r) { return { id: r, selected: false }; }));
        return rows.length ? S.request(this.getUrlUpdateRealm(), { na_id: id }, 'POST', rows) : Ext.Promise.resolve(null);
    },

    add: function (p) {
        return Rd.util.Session.request(this.getUrlAdd(), p, 'POST');
    },

    /** edit answers { success: false, message } for a system wide NAS when not root. */
    edit: function (p) {
        return Rd.util.Session.request(this.getUrlEdit(), p, 'POST');
    },

    del: function (ids) {
        return Rd.util.Session.request(this.getUrlDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    /** Classic's "Test API Connection": uses the saved mt_* settings of the NAS. */
    testMikrotik: function (id) {
        return Rd.util.Session.request(this.getUrlTestMikrotik(), { id: id }).then(function (r) { return r.data || {}; });
    },

    loadNasTypes: function () {
        var me = this;
        if (!me.nasTypes) {
            me.nasTypes = Rd.util.Session.request(me.getUrlNasTypes()).then(function (r) { return r.items || []; }, function () {
                me.nasTypes = null;
                return [{ id: 'other', name: 'Other' }];
            });
        }
        return me.nasTypes;
    }
});
