/**
 * RADIUS → RADIUS clients (the backend's "dynamic clients"): routes plus every backend call
 * the views make. Endpoints and parameters are the ones the Classic GUI uses (rd/classic
 * cDynamicClients, winDynamicClientAdd, pnlDynamicClientDynamicClient, gridRealmsFor...).
 *
 * How the backend keeps a client (DynamicClientsController):
 *   - A client is matched on its NAS-Identifier (and Called-Station-Id); the name must be
 *     unique in its cloud.
 *   - add takes the basic fields, and the realms as one "<realm id>": true param each, or
 *     avail_for_all (no realm rows = any realm). It ignores the Mikrotik API / Private
 *     PSK settings, and fails (500) when daily_data_limit_active is sent, as it does not
 *     turn that check box into 1 / 0: those are only saved by edit. So a new client
 *     is made with add, then given the rest with edit (as Classic's edit tab would).
 *   - edit sets the check boxes it knows (active, on_public_maps, session_auto_close,
 *     data_limit_active, daily_data_limit_active, ppsk_record_mac) to 0 when left out, and
 *     keeps every mt_* / ppsk_* param in dynamic_client_settings. When the save fails (a
 *     name already taken) it answers with an empty page.
 *   - The realms of an existing client: view- / edit-realms-for-dynamic-client.
 *   - add with unknown_dynamic_client_id attaches an unknown client (and removes it from
 *     the unknown list), taking its NAS-Identifier and Called-Station-Id.
 * Shared list plumbing (rights, lookups, routing helpers) is in Rd.controller.cList.
 */
Ext.define('Rd.controller.cDynamicClients', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mDynamicClient',
        'Rd.store.sDynamicClients',
        'Rd.view.dynamicClients.pnlDynamicClients',
        'Rd.view.dynamicClients.pnlDynamicClient'
    ],

    SECTION     : 'radius-clients',
    PAGE_XTYPE  : 'pnlDynamicClients',
    DRAWER      : 'Rd.view.dynamicClients.pnlDynamicClient',
    FALLBACK_IDS: ['reload', 'add', 'delete', 'edit', 'graph'],

    /** NAS types that use the Mikrotik API settings (Classic vcDynamicClients). */
    MT_TYPES    : ['Mikrotik-API', 'Mikrotik-Rest-API'],

    config  : {
        urlAdd          : '/cake4/rd_cake/dynamic-clients/add.json',
        urlEdit         : '/cake4/rd_cake/dynamic-clients/edit.json',
        urlDelete       : '/cake4/rd_cake/dynamic-clients/delete.json',
        urlView         : '/cake4/rd_cake/dynamic-clients/view.json',
        urlTestMikrotik : '/cake4/rd_cake/dynamic-clients/test-mikrotik.json',
        urlViewRealms   : '/cake4/rd_cake/realms/view-realms-for-dynamic-client.json',
        urlEditRealms   : '/cake4/rd_cake/realms/edit-realms-for-dynamic-client.json',
        urlNasTypes     : '/cake4/rd_cake/nas/nas-types.json',
        urlTimezones    : '/cake4/rd_cake/utilities/timezones-index.json',
        urlMenu         : '/cake4/rd_cake/dynamic-clients/menu-for-grid.json'
    },

    routes: {
        'radius-clients': {
            before  : 'beforeSecure',
            action  : 'onCurrentCloud'
        },
        'cloud/:cloudId/radius-clients': {
            before  : 'beforeSecure',
            action  : 'onList'
        },
        'cloud/:cloudId/radius-clients/:clientId': {
            before  : 'beforeSecure',
            action  : 'onItem',
            conditions: {
                ':clientId': '([0-9]+)'
            }
        }
    },

    // ---------------------------------------------------------------- API

    /** One client with its mt_* / ppsk_* settings (view.json), or null. */
    view: function (id) {
        return Rd.util.Session.request(this.getUrlView(), { dynamic_client_id: id }).then(function (r) {
            return r.data && r.data.id ? r.data : null;
        });
    },

    /** { available_to_all, realms: [ids] } */
    viewRealms: function (id) {
        return Rd.util.Session.request(this.getUrlViewRealms(), { dynamic_client_id: id }).then(function (r) {
            var d = r.data || {};
            return { all: !!d.available_to_all, ids: (d.realms || []).map(function (x) { return parseInt(x, 10); }) };
        });
    },

    /** all: true (any realm) or the realm ids (at least one). */
    editRealms: function (id, all, ids) {
        var p = { id: id };
        if (all) {
            p.available_to_all = 'true';
        } else {
            p.realms = ids.join(',');
        }
        return Rd.util.Session.request(this.getUrlEditRealms(), p, 'POST');
    },

    add: function (p) {
        return Rd.util.Session.request(this.getUrlAdd(), p, 'POST');
    },

    /** edit answers with nothing at all when the save fails: turn that into an error. */
    edit: function (p) {
        return Rd.util.Session.request(this.getUrlEdit(), p, 'POST').then(function (r) {
            if (!r || r.success !== true) {
                throw { message: 'The server did not save it. Is the name already used by another client in this cloud?' };
            }
            return r;
        }, function (err) {
            if (err && !err.errors && /JSON|Unexpected|empty|parse/i.test(String(err.message || ''))) {
                throw { message: 'The server did not save it. Is the name already used by another client in this cloud?' };
            }
            throw err;
        });
    },

    del: function (ids) {
        return Rd.util.Session.request(this.getUrlDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    /** Classic's "Test API Connection": uses the saved mt_* settings of the client. */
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
    },

    loadTimezones: function () {
        var me = this;
        if (!me.timezones) {
            me.timezones = Rd.util.Session.request(me.getUrlTimezones()).then(function (r) { return r.items || []; }, function () {
                me.timezones = null;
                return [];
            });
        }
        return me.timezones;
    }
});
