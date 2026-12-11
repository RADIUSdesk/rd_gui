/**
 * Top-up transaction history: read only (no actions besides reload; the backend has no CSV
 * export for it, although its menu lists one). A row tap selects nothing.
 */
Ext.define('Rd.view.topUps.vcTopUpTransactions', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcTopUpTransactions',

    requires: [
        'Rd.store.sTopUpTransactions'
    ],

    STORE       : 'Rd.store.sTopUpTransactions',
    API         : 'cTopUpTransactions',
    COLS_KEY    : 'rd-top-up-transactions-columns-v1',
    NOUN        : ['transaction', 'transactions'],
    TITLE       : 'Transaction history',
    LABEL_FIELD : 'permanent_user',
    SEARCH_FIELD: 'permanent_user',

    ACTIONS: {
        csv     : { skip: true }
    },

    init: function () {
        this.callParent(arguments);
        Ext.on('rdtopupschange', this.onReload, this);
    },

    destroy: function () {
        Ext.un('rdtopupschange', this.onReload, this);
        this.callParent();
    },

    headHtml: function (total) {
        return Rd.controller.cTopUps.headHtml('Top-ups', this.countHtml(total), 'what each top-up changed', 'history');
    },

    onRowTap: Ext.emptyFn
});
