/**
 * Vouchers: routes plus every backend call the views make.
 * Endpoints and parameters are the same ones the Classic GUI uses (rd/classic cVouchers).
 * Shared list plumbing (rights, lookups, CSV, routing helpers) is in Rd.controller.cList.
 */
Ext.define('Rd.controller.cVouchers', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mVoucher',
        'Rd.model.mRealm',
        'Rd.model.mProfile',
        'Rd.store.sVouchers',
        'Rd.view.vouchers.pnlVouchers',
        'Rd.view.vouchers.pnlVoucher'
    ],

    SECTION     : 'vouchers',
    PAGE_XTYPE  : 'pnlVouchers',
    DRAWER      : 'Rd.view.vouchers.pnlVoucher',
    FALLBACK_IDS: ['reload', 'add', 'delete', 'edit', 'pdf', 'csv', 'email', 'password'],

    config  : {
        urlAdd              : '/cake4/rd_cake/vouchers/add.json',
        urlDelete           : '/cake4/rd_cake/vouchers/delete.json',
        urlViewBasic        : '/cake4/rd_cake/vouchers/view-basic-info.json',
        urlEditBasic        : '/cake4/rd_cake/vouchers/edit-basic-info.json',
        urlExportCsv        : '/cake4/rd_cake/vouchers/export-csv',
        urlPdfDefaults      : '/cake4/rd_cake/vouchers/pdf-export-settings.json',
        urlPdfFormats       : '/cake4/rd_cake/vouchers/pdf-voucher-formats.json',
        urlLanguages        : '/cake4/rd_cake/dashboard/i18n.json',
        urlPdf              : '/cake4/rd_cake/vouchers/export-pdf',
        urlChangePassword   : '/cake4/rd_cake/vouchers/change-password.json',
        urlEmail            : '/cake4/rd_cake/vouchers/email-voucher-details.json',
        urlMenu             : '/cake4/rd_cake/vouchers/menu-for-grid.json'
    },

    routes: {
        'vouchers': {
            before  : 'beforeSecure',
            action  : 'onCurrentCloud'
        },
        'cloud/:cloudId/vouchers': {
            before  : 'beforeSecure',
            action  : 'onList'
        },
        'cloud/:cloudId/vouchers/:voucherId': {
            before  : 'beforeSecure',
            action  : 'onItem',
            conditions: {
                ':voucherId': '([0-9]+)'
            }
        }
    },

    /**
     * Columns for the CSV export (Classic offers every grid column in its picker).
     * The backend writes expire as Y-m-d and time_valid as d-hh-mm.
     */
    CSV_COLUMNS: [
        'name', 'password', 'batch', 'realm', 'profile', 'status',
        'perc_data_used', 'perc_time_used', 'last_accept_time', 'last_accept_nas',
        'last_reject_time', 'last_reject_nas', 'last_reject_message',
        'extra_name', 'extra_value', 'created', 'modified', 'expire', 'time_valid'
    ],

    // ---------------------------------------------------------------- API

    viewBasic: function (id) {
        return Rd.util.Session.request(this.getUrlViewBasic(), { voucher_id: id }).then(function (r) { return r.data || {}; });
    },

    /** Classic's winVoucherAdd form. Resolves with the reply; data holds the vouchers made. */
    add: function (params) {
        return Rd.util.Session.request(this.getUrlAdd(), params, 'POST');
    },

    editBasic: function (id, params) {
        return Rd.util.Session.request(this.getUrlEditBasic(), Ext.apply({ id: id }, params), 'POST');
    },

    del: function (ids) {
        return Rd.util.Session.request(this.getUrlDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    /**
     * The backend refuses this for single field vouchers (name = password).
     * Its save hook rebuilds time_valid from days/hours/minutes_valid in the request and clears
     * it when they are missing, so a plain password change (as Classic sends it) also drops
     * "valid after first login". Send the voucher's current time_valid back to keep it.
     */
    changePassword: function (id, password, timeValid) {
        var p = { voucher_id: id, password: password }, t = String(timeValid || '').split('-');
        if (timeValid && t.length >= 3) {
            p.days_valid    = parseInt(t[0], 10) || 0;
            p.hours_valid   = parseInt(t[1], 10) || 0;
            p.minutes_valid = parseInt(t[2], 10) || 0;
        }
        return Rd.util.Session.request(this.getUrlChangePassword(), p, 'POST');
    },

    /** Same call as Classic's winVoucherEmailDetail (needs email set up for the cloud). */
    emailDetails: function (id, email, message) {
        return Rd.util.Session.request(this.getUrlEmail(), { id: id, email: email, message: message || '' }, 'POST');
    },

    /** Defaults, page formats and languages for the PDF dialog (loaded once). */
    loadPdfOptions: function () {
        var me = this, S = Rd.util.Session;
        if (!me.pdfOptions) {
            me.pdfOptions = Ext.Promise.all([
                S.request(me.getUrlPdfDefaults()).then(function (r) { return r.data || {}; }),
                S.request(me.getUrlPdfFormats()).then(function (r) { return r.items || []; }),
                S.request(me.getUrlLanguages()).then(function (r) { return r.items || []; }, function () { return []; })
            ]).then(function (res) {
                return { defaults: res[0], formats: res[1], languages: res[2] };
            }, function (err) {
                me.pdfOptions = null;
                throw err;
            });
        }
        return me.pdfOptions;
    },

    /**
     * Opens the PDF in a new tab: the same GET as Classic's pdfExportSubmit. The include flags
     * are sent only when on (the backend treats a present key as true), then either the
     * selected ids or the list's current filters, then the token and cloud.
     */
    exportPdf: function (opts, selectedIds, store) {
        var params = {}, filters = store ? store.getFilters().getRange() : [];
        Ext.Object.each(opts, function (k, v) {
            if (v === true) {
                params[k] = 'on';
            } else if (v !== false && v !== null && v !== undefined && v !== '') {
                params[k] = v;
            }
        });
        if (selectedIds && selectedIds.length) {
            params.selected = Ext.encode(selectedIds);
        } else if (filters.length) {
            params.filter = Rd.controller.cList.filterParam(filters);
        }
        Ext.apply(params, Ext.Ajax.getExtraParams());
        window.open(this.getUrlPdf() + '?' + Ext.Object.toQueryString(params), '_blank');
    }
});
