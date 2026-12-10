/**
 * RADIUS → Profiles list: search, column filter chips,
 * multi-select with a selection bar, server-side paging (layout in Rd.view.common.pnlList).
 * Tapping a row routes to #cloud/:cloudId/profiles/:id, which opens the pnlProfile drawer.
 */
Ext.define('Rd.view.profiles.pnlProfiles', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlProfiles',

    requires    : [
        'Rd.view.profiles.vcProfiles',
        'Rd.view.profiles.gridProfiles'
    ],

    controller          : 'vcProfiles',
    pageTitle           : 'Profiles',
    searchPlaceholder   : 'Search profile',
    gridXtype           : 'gridProfiles'

    // No System wide filter: the backend's for_system filter fails on this endpoint
    // (CommonQueryFlat assigns instead of compares, see vcProfiles)
});
