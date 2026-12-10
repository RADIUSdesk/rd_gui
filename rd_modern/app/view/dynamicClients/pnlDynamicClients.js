/**
 * RADIUS → RADIUS clients list (layout in Rd.view.common.pnlList). Tapping a row routes to
 * #cloud/:cloudId/radius-clients/:id, which opens the pnlDynamicClient drawer.
 */
Ext.define('Rd.view.dynamicClients.pnlDynamicClients', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlDynamicClients',

    requires    : [
        'Rd.view.dynamicClients.vcDynamicClients',
        'Rd.view.dynamicClients.gridDynamicClients'
    ],

    controller          : 'vcDynamicClients',
    pageTitle           : 'RADIUS clients',
    searchPlaceholder   : 'Search client',
    gridXtype           : 'gridDynamicClients'
});
