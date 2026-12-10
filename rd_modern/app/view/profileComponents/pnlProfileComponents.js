/**
 * RADIUS → Profile components list: search, column filter chips, multi-select with a
 * selection bar, server-side paging (layout in Rd.view.common.pnlList).
 * Tapping a row routes to #cloud/:cloudId/profile-components/:id, which opens the
 * pnlProfileComponent drawer (the component and its RADIUS attributes).
 *
 * Classic shows the components as one long list of cards (a data view) with a component
 * picker above it; here the list is a grid like the other screens and the attributes are in
 * the drawer. The picker (menu-for-grid's cmbProfileComponent) is the search box.
 */
Ext.define('Rd.view.profileComponents.pnlProfileComponents', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlProfileComponents',

    requires    : [
        'Rd.view.profileComponents.vcProfileComponents',
        'Rd.view.profileComponents.gridProfileComponents'
    ],

    controller          : 'vcProfileComponents',
    pageTitle           : 'Profile components',
    searchPlaceholder   : 'Search component',
    gridXtype           : 'gridProfileComponents'
});
