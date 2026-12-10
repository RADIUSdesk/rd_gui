/**
 * Authentication data (radpostauth): Classic's second Activity monitor tab, here its own page
 * under the Activity monitor (#cloud/:cloudId/activity/auth), opened from the sessions page.
 */
Ext.define('Rd.controller.cAuthData', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mRadpostauth',
        'Rd.store.sRadpostauths',
        'Rd.view.activityMonitor.pnlAuthData'
    ],

    SECTION     : 'activity/auth',
    NAV_ID      : 'activity',
    PAGE_XTYPE  : 'pnlAuthData',
    DRAWER      : null,
    FALLBACK_IDS: ['reload', 'csv'],

    config  : {
        urlMenu         : '/cake4/rd_cake/radpostauths/menu-for-grid.json',
        urlExportCsv    : '/cake4/rd_cake/radpostauths/export-csv'
    },

    routes: {
        'cloud/:cloudId/activity/auth': {
            before  : 'beforeSecure',
            action  : 'onList'
        }
    },

    CSV_COLUMNS: ['username', 'pass', 'realm', 'reply', 'nasname', 'authdate']
});
