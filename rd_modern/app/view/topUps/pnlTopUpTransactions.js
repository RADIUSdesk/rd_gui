/**
 * Permanent users → Top-ups → Transaction history (Classic's second Top-ups tab).
 * Layout in Rd.view.common.pnlList.
 */
Ext.define('Rd.view.topUps.pnlTopUpTransactions', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlTopUpTransactions',

    requires    : [
        'Rd.view.topUps.vcTopUpTransactions',
        'Rd.view.topUps.gridTopUpTransactions'
    ],

    controller          : 'vcTopUpTransactions',
    pageTitle           : 'Transaction history',
    searchPlaceholder   : 'Search username',
    gridXtype           : 'gridTopUpTransactions'
});
