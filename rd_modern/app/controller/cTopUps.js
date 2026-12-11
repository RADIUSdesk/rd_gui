/**
 * Top-ups (Classic cTopUps): extra data, time or days added to a permanent user. Classic opens
 * it from the Permanent users toolbar; here it is its own page under Permanent users
 * (#cloud/:cloudId/top-ups), with the Transaction history (cTopUpTransactions) beside it.
 *
 * How the backend keeps a top-up (TopUpsController, TopUpService):
 *   - add takes permanent_user_id, type (data | time | days_to_use), value, data_unit (mb | gb),
 *     time_unit (minutes | hours | days) and comment. It applies the top-up at once: data and
 *     time are added to the user's Rd-Total-Data / Rd-Total-Time, days move the user's
 *     to_date on (from today when it has passed). Each change is kept as a transaction.
 *   - edit applies the top-up again (adds it a second time), so it is not offered here; the
 *     Classic toolbar (menu-for-grid) does not offer it either.
 *   - delete removes the top-up only: what it added stays with the user.
 * Shared list plumbing (rights, routing helpers, CSV) is in Rd.controller.cList.
 */
Ext.define('Rd.controller.cTopUps', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mTopUp',
        'Rd.store.sTopUps',
        'Rd.view.topUps.pnlTopUps',
        'Rd.view.topUps.pnlTopUpAdd'
    ],

    SECTION     : 'top-ups',
    NAV_ID      : 'users',
    PAGE_XTYPE  : 'pnlTopUps',
    DRAWER      : null,
    FALLBACK_IDS: ['reload', 'add', 'delete', 'csv'],

    config  : {
        urlAdd          : '/cake4/rd_cake/top-ups/add.json',
        urlDelete       : '/cake4/rd_cake/top-ups/delete.json',
        urlExportCsv    : '/cake4/rd_cake/top-ups/export-csv',
        urlMenu         : '/cake4/rd_cake/top-ups/menu-for-grid.json'
    },

    routes: {
        'top-ups': {
            before  : 'beforeSecure',
            action  : 'onCurrentCloud'
        },
        'cloud/:cloudId/top-ups': {
            before  : 'beforeSecure',
            action  : 'onList'
        }
    },

    /** The backend writes the columns asked for, as they are in the table (no owner name). */
    CSV_COLUMNS: ['id', 'permanent_user_id', 'type', 'data', 'time', 'days_to_use', 'comment', 'created', 'modified'],

    add: function (p) {
        return Rd.util.Session.request(this.getUrlAdd(), p, 'POST');
    },

    del: function (ids) {
        return Rd.util.Session.request(this.getUrlDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    statics: {
        /** Page heading of Top-ups and its history: crumbs, title, count and the two tabs. */
        headHtml: function (title, count, sub, active) {
            var U = Rd.util.Ui, S = Rd.util.Session, base = '#cloud/' + S.cloudId + '/top-ups',
                tab = function (key, href, text) { return '<a class="' + (key === active ? 'on' : '') + '" href="' + href + '">' + text + '</a>'; };
            return '<div class="rd-crumb">' + U.esc(S.cloudName || '') + ' › <a href="#cloud/' + S.cloudId + '/users">Permanent users</a></div>' +
                '<h1>' + U.esc(title) + '</h1><p>' + count + ' · ' + sub + '</p>' +
                '<nav class="rd-subtabs">' + tab('list', base, 'Top-ups') + tab('history', base + '/history', 'Transaction history') + '</nav>';
        },

        TYPES: {
            data        : ['Data', 'fa-database'],
            time        : ['Time', 'fa-clock'],
            days_to_use : ['Days to use', 'fa-calendar-plus']
        },

        typeHtml: function (t) {
            var x = this.TYPES[t] || ['' + (t || '—'), 'fa-coins'];
            return '<span class="rd-tag"><i class="x-fa ' + x[1] + '"></i> ' + Rd.util.Ui.esc(x[0]) + '</span>';
        },

        /** What a top-up adds, as text: "500 MB", "2h 0m", "30 days". */
        amount: function (d) {
            var U = Rd.util.Ui;
            if (d.type === 'data') { return d.data ? U.bytes(d.data) : '—'; }
            if (d.type === 'time') { return d.time ? Rd.controller.cTopUps.timeText(d.time) : '—'; }
            if (d.type === 'days_to_use') { return d.days_to_use ? d.days_to_use + (d.days_to_use == 1 ? ' day' : ' days') : '—'; }
            return '—';
        },

        /** Seconds in the unit they were most likely entered in: 90 minutes, 3 hours, 2 days. */
        timeText: function (s) {
            s = parseInt(s, 10) || 0;
            var n = function (v, one, many) { return v + ' ' + (v === 1 ? one : many); };
            if (s % 86400 === 0) { return n(s / 86400, 'day', 'days'); }
            if (s % 3600 === 0) { return n(s / 3600, 'hour', 'hours'); }
            if (s % 60 === 0) { return n(s / 60, 'minute', 'minutes'); }
            return Rd.util.Ui.duration(s);
        }
    }
});
