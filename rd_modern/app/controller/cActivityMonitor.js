/**
 * Activity monitor: the accounting sessions (radacct) of the current cloud, with the
 * authentication log (radpostauth) one click away on its own page (Rd.controller.cAuthData).
 * Endpoints and parameters are the same ones the Classic GUI uses (rd/classic cActivityMonitor).
 */
Ext.define('Rd.controller.cActivityMonitor', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mRadacct',
        'Rd.store.sRadaccts',
        'Rd.view.activityMonitor.pnlActivityMonitor'
    ],

    SECTION     : 'activity',
    PAGE_XTYPE  : 'pnlActivityMonitor',
    DRAWER      : null,
    FALLBACK_IDS: ['reload', 'csv'],

    config  : {
        urlMenu         : '/cake4/rd_cake/radaccts/menu-for-grid.json',
        urlExportCsv    : '/cake4/rd_cake/radaccts/export-csv',
        urlKick         : '/cake4/rd_cake/radaccts/kick-active.json',
        urlClose        : '/cake4/rd_cake/radaccts/close-open.json'
    },

    routes: {
        'activity': {
            before  : 'beforeSecure',
            action  : 'onCurrentCloud'
        },
        'cloud/:cloudId/activity': {
            before  : 'beforeSecure',
            action  : 'onList'
        }
    },

    /** Columns for the CSV export (Classic offers every grid column in its picker). */
    CSV_COLUMNS: [
        'username', 'realm', 'nasidentifier', 'nasipaddress', 'acctstarttime', 'acctstoptime',
        'acctsessiontime', 'acctinputoctets', 'acctoutputoctets', 'callingstationid',
        'calledstationid', 'framedipaddress', 'acctterminatecause', 'acctsessionid'
    ],

    // ---------------------------------------------------------------- API

    /**
     * Kick (disconnect) and close take the session ids as parameter names, the way Classic
     * sends them (GET ?123=123&124=124). Kick replies with data { title, message, type }.
     */
    idParams: function (ids) {
        var p = {};
        ids.forEach(function (id) { p[id] = id; });
        return p;
    },

    kick: function (ids) {
        return Rd.util.Session.request(this.getUrlKick(), this.idParams(ids));
    },

    closeSessions: function (ids) {
        return Rd.util.Session.request(this.getUrlClose(), this.idParams(ids));
    },

    /** Timezones for the toolbar picker (shared cache in Rd.util.Session). */
    loadTimezones: function () {
        return Rd.util.Session.loadTimezones();
    }
});
