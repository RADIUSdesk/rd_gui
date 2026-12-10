/**
 * Unknown RADIUS clients: NASes that sent requests but match no RADIUS client. Classic's
 * "Unknown Clients" tab of RADIUS Clients; here its own page under RADIUS clients
 * (#cloud/:cloudId/radius-clients/unknown). Attach makes a RADIUS client from one.
 */
Ext.define('Rd.controller.cUnknownClients', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mUnknownClient',
        'Rd.store.sUnknownClients',
        'Rd.view.dynamicClients.pnlUnknownClients',
        'Rd.view.dynamicClients.pnlDynamicClient'
    ],

    SECTION     : 'radius-clients/unknown',
    NAV_ID      : 'radius-clients',
    PAGE_XTYPE  : 'pnlUnknownClients',
    DRAWER      : null,
    FALLBACK_IDS: ['reload', 'attach', 'delete'],

    config  : {
        urlDelete   : '/cake4/rd_cake/unknown-dynamic-clients/delete.json',
        urlMenu     : '/cake4/rd_cake/unknown-dynamic-clients/menu-for-grid.json'
    },

    routes: {
        'cloud/:cloudId/radius-clients/unknown': {
            before  : 'beforeSecure',
            action  : 'onList'
        }
    },

    del: function (ids) {
        return Rd.util.Session.request(this.getUrlDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    }
});
