/**
 * Permanent users → Top-ups (Classic cTopUps, opened from the Permanent users toolbar).
 * Layout in Rd.view.common.pnlList; the Transaction history is the page next to it.
 */
Ext.define('Rd.view.topUps.pnlTopUps', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlTopUps',

    requires    : [
        'Rd.view.topUps.vcTopUps',
        'Rd.view.topUps.gridTopUps'
    ],

    controller          : 'vcTopUps',
    pageTitle           : 'Top-ups',
    searchPlaceholder   : 'Search username',
    gridXtype           : 'gridTopUps'
});
