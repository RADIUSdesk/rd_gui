/**
 * RADIUS → NAS list (layout in Rd.view.common.pnlList). Tapping a row routes to
 * #cloud/:cloudId/nas/:id, which opens the pnlNas drawer.
 */
Ext.define('Rd.view.nas.pnlNasList', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlNasList',

    requires    : [
        'Rd.view.nas.vcNasList',
        'Rd.view.nas.gridNas'
    ],

    controller          : 'vcNasList',
    pageTitle           : 'NAS',
    searchPlaceholder   : 'Search name',
    gridXtype           : 'gridNas'
});
