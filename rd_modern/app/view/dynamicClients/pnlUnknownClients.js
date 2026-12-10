/**
 * Unknown RADIUS clients (Classic's "Unknown Clients" tab): its own page under RADIUS
 * clients. Layout in Rd.view.common.pnlList.
 */
Ext.define('Rd.view.dynamicClients.pnlUnknownClients', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlUnknownClients',

    requires    : [
        'Rd.view.dynamicClients.vcUnknownClients',
        'Rd.view.dynamicClients.gridUnknownClients',
        'Rd.view.dynamicClients.gridDynamicClients'
    ],

    controller          : 'vcUnknownClients',
    pageTitle           : 'Unknown clients',
    searchPlaceholder   : 'Search NAS-Identifier',
    gridXtype           : 'gridUnknownClients'
});
