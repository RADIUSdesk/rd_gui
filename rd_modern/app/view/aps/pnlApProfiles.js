/**
 * APdesk → AP profiles (layout in Rd.view.common.pnlList). Tapping a row routes to
 * #cloud/:cloudId/ap-profiles/:id, the profile's own page (Rd.view.aps.pnlApProfile).
 */
Ext.define('Rd.view.aps.pnlApProfiles', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlApProfiles',

    requires    : [
        'Rd.view.aps.vcApProfiles',
        'Rd.view.aps.gridApProfiles'
    ],

    controller          : 'vcApProfiles',
    pageTitle           : 'AP profiles',
    searchPlaceholder   : 'Search name',
    gridXtype           : 'gridApProfiles'
});
