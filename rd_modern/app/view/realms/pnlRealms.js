/**
 * RADIUS → Realms list: search, column filter chips, multi-select with a selection bar,
 * server-side paging (layout in Rd.view.common.pnlList).
 * Tapping a row routes to #cloud/:cloudId/realms/:id, which opens the pnlRealm drawer.
 */
Ext.define('Rd.view.realms.pnlRealms', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlRealms',

    requires    : [
        'Rd.view.realms.vcRealms',
        'Rd.view.realms.gridRealms'
    ],

    controller          : 'vcRealms',
    pageTitle           : 'Realms',
    searchPlaceholder   : 'Search realm',
    gridXtype           : 'gridRealms'
});
