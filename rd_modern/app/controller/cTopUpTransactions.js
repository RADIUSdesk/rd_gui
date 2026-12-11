/**
 * Top-up transaction history (Classic's "Transaction History" tab of Top-ups): every change a
 * top-up made to a user (attribute, old and new value). Read only. Its own page beside
 * Top-ups (#cloud/:cloudId/top-ups/history). The backend has no CSV export for it.
 */
Ext.define('Rd.controller.cTopUpTransactions', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mTopUpTransaction',
        'Rd.store.sTopUpTransactions',
        'Rd.view.topUps.pnlTopUpTransactions'
    ],

    SECTION     : 'top-ups/history',
    NAV_ID      : 'users',
    PAGE_XTYPE  : 'pnlTopUpTransactions',
    DRAWER      : null,
    FALLBACK_IDS: ['reload'],

    config  : {
        urlMenu     : '/cake4/rd_cake/top-up-transactions/menu-for-grid.json'
    },

    routes: {
        'cloud/:cloudId/top-ups/history': {
            before  : 'beforeSecure',
            action  : 'onList'
        }
    }
});
