/**
 * Permanent users CSV import failures (Classic's "CSV Import Failure Report" tab), its own page
 * under Permanent users (#cloud/:cloudId/users/import-failures), opened from the import drawer.
 * Also the import lock: the backend imports in the background and keeps a lock file meanwhile.
 */
Ext.define('Rd.controller.cImportFailures', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mImportFailure',
        'Rd.store.sImportFailures',
        'Rd.view.permanentUsers.pnlImportFailures'
    ],

    SECTION     : 'users/import-failures',
    NAV_ID      : 'users',
    PAGE_XTYPE  : 'pnlImportFailures',
    DRAWER      : null,
    FALLBACK_IDS: ['reload', 'delete'],
    MODEL       : 'PermanentUsers',

    config  : {
        urlMenu         : '/cake4/rd_cake/import-failures/menu-for-grid.json',
        urlIndex        : '/cake4/rd_cake/import-failures/index.json',
        urlClear        : '/cake4/rd_cake/import-failures/delete.json',
        urlClearLock    : '/cake4/rd_cake/import-failures/clear-lock.json'
    },

    routes: {
        'cloud/:cloudId/users/import-failures': {
            before  : 'beforeSecure',
            action  : 'onList'
        }
    },

    /** Number of failure rows kept for this cloud. */
    count: function () {
        return Rd.util.Session.request(this.getUrlIndex(), { model: this.MODEL, limit: 1, page: 1, start: 0 })
            .then(function (r) { return r.totalCount || 0; });
    },

    /** True while an import runs (the backend greys out Clear lock when there is no lock file). */
    locked: function () {
        return Rd.util.Session.request(this.getUrlMenu()).then(function (r) {
            var locked = false;
            (r.items || []).forEach(function (g) {
                (g.items || []).forEach(function (b) {
                    if (b.itemId === 'clear_lock') { locked = !b.disabled; }
                });
            });
            return locked;
        });
    },

    /** Classic's Clear report: every Permanent users failure row of the cloud. */
    clear: function () {
        return Rd.util.Session.request(this.getUrlClear(), null, 'POST', { model: this.MODEL });
    },

    clearLock: function () {
        return Rd.util.Session.request(this.getUrlClearLock(), null, 'POST', { model: this.MODEL });
    }
});
