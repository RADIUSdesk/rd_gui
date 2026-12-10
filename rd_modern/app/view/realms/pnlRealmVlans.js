/**
 * RADIUS → Realms → VLANs of one realm (layout in Rd.view.common.pnlList). Tapping a row
 * routes to #cloud/:cloudId/realms/:realmId/vlans/:id, which opens the pnlRealmVlan drawer.
 */
Ext.define('Rd.view.realms.pnlRealmVlans', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlRealmVlans',

    requires    : [
        'Rd.view.realms.vcRealmVlans',
        'Rd.view.realms.gridRealmVlans'
    ],

    controller          : 'vcRealmVlans',
    pageTitle           : 'VLANs',
    searchPlaceholder   : 'Search name',
    gridXtype           : 'gridRealmVlans'
});
