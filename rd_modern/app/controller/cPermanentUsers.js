/**
 * Permanent users: routes plus every backend call the views make.
 * Endpoints and parameters are the same ones the Classic GUI uses.
 * Shared list plumbing (rights, lookups, CSV, routing helpers) is in Rd.controller.cList.
 */
Ext.define('Rd.controller.cPermanentUsers', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mPermanentUser',
        'Rd.model.mRealm',
        'Rd.model.mProfile',
        'Rd.store.sPermanentUsers',
        'Rd.view.permanentUsers.pnlPermanentUsers',
        'Rd.view.permanentUsers.pnlPermanentUser'
    ],

    SECTION     : 'users',
    PAGE_XTYPE  : 'pnlPermanentUsers',
    DRAWER      : 'Rd.view.permanentUsers.pnlPermanentUser',
    FALLBACK_IDS: ['reload', 'add', 'delete', 'edit', 'csv', 'password', 'admin_state'],

    config  : {
        urlAdd              : '/cake4/rd_cake/permanent-users/add.json',
        urlDelete           : '/cake4/rd_cake/permanent-users/delete.json',
        urlExportCsv        : '/cake4/rd_cake/permanent-users/export-csv',
        urlViewBasic        : '/cake4/rd_cake/permanent-users/view-basic-info.json',
        urlRealmVlans       : '/cake4/rd_cake/realm-vlans/cmb-index.json',
        urlSessionLimits    : '/cake4/rd_cake/utilities/session-limits.json',
        urlEditBasic        : '/cake4/rd_cake/permanent-users/edit-basic-info.json',
        urlViewPersonal     : '/cake4/rd_cake/permanent-users/view-personal-info.json',
        urlEditPersonal     : '/cake4/rd_cake/permanent-users/edit-personal-info.json',
        urlChangePassword   : '/cake4/rd_cake/permanent-users/change-password.json',
        urlViewPassword     : '/cake4/rd_cake/permanent-users/view-password.json',
        urlChangeAdminState : '/cake4/rd_cake/permanent-users/change-admin-state.json',
        urlEmail            : '/cake4/rd_cake/permanent-users/email-user-details.json',
        urlMenu             : '/cake4/rd_cake/permanent-users/menu-for-grid.json',
        urlIndex            : '/cake4/rd_cake/permanent-users/index.json',
        urlImport           : '/cake4/rd_cake/permanent-users/import.json',
        urlSampleCsv        : '/cake4/rd_cake/files/sample_csv/permanent_user.csv'
    },

    routes: {
        'cloud/:cloudId/users': {
            before  : 'beforeSecure',
            action  : 'onList'
        },
        'cloud/:cloudId/users/:userId': {
            before  : 'beforeSecure',
            action  : 'onItem',
            conditions: {
                ':userId': '([0-9]+)'
            }
        }
    },

    userHash: function (id) {
        return this.itemHash(id);
    },

    // ---------------------------------------------------------------- API

    /** The VLANs of a realm as Classic's cmbRealmVlans has them: [{ id, vlan }], first { id: 0, vlan: 'Default VLAN' }. */
    realmVlans: function (realmId) {
        var none = [{ id: 0, vlan: 'Default VLAN' }];
        if (!realmId) { return Ext.Promise.resolve(none); }
        return Rd.util.Session.request(this.getUrlRealmVlans(), { realm_id: realmId }).then(function (r) {
            return (r.items || []).map(function (v) { return { id: v.id, vlan: String(v.vlan) + (v.name ? ' · ' + v.name : '') }; });
        }, function () { return none; });
    },

    /** Active devices limit choices (Classic's cmbSessionLimit): [{ id, name }], 0 is No Limit. Asked once. */
    sessionLimits: function () {
        var me = this;
        if (!me.limits) {
            me.limits = Rd.util.Session.request(me.getUrlSessionLimits()).then(function (r) { return r.items || []; }, function () {
                me.limits = null;
                return [{ id: 0, name: 'No Limit' }];
            });
        }
        return me.limits;
    },

    viewBasic: function (id) {
        return Rd.util.Session.request(this.getUrlViewBasic(), { user_id: id }).then(function (r) { return r.data || {}; });
    },

    viewPersonal: function (id) {
        return Rd.util.Session.request(this.getUrlViewPersonal(), { user_id: id }).then(function (r) { return r.data || {}; });
    },

    /** Number of Permanent users in the current cloud (no filters). */
    count: function () {
        return Rd.util.Session.request(this.getUrlIndex(), { limit: 1, page: 1, start: 0 })
            .then(function (r) { return r.totalCount || 0; });
    },

    /**
     * Classic's CSV import: a multipart upload of csv_file (+ cloud_id, token in the query as
     * Ext.Ajax adds it). The backend only starts the import in the background and replies
     * { success, message }; it is done when the import lock is gone (cImportFailures.locked).
     */
    importCsv: function (file) {
        var url = this.getUrlImport(), params = Ext.Ajax.getExtraParams() || {}, data = new FormData();
        data.append('cloud_id', Rd.util.Session.cloudId);
        data.append('csv_file', file, file.name);
        return new Ext.Promise(function (resolve, reject) {
            var xhr = new XMLHttpRequest();
            xhr.open('POST', url + '?' + Ext.Object.toQueryString(params));
            xhr.timeout = 60000;
            xhr.onload = function () {
                var j = Ext.decode(xhr.responseText || '', true);
                if (xhr.status === 200 && j && j.success) {
                    resolve(j);
                } else {
                    reject(j || { message: xhr.status + ' ' + (xhr.statusText || 'Upload failed') });
                }
            };
            xhr.onerror = xhr.ontimeout = function () { reject({ message: 'The upload did not reach the server' }); };
            xhr.send(data);
        });
    },

    add: function (params) {
        return Rd.util.Session.request(this.getUrlAdd(), params, 'POST');
    },

    editBasic: function (id, params) {
        return Rd.util.Session.request(this.getUrlEditBasic(), Ext.apply({ id: id }, params), 'POST');
    },

    editPersonal: function (id, params) {
        return Rd.util.Session.request(this.getUrlEditPersonal(), Ext.apply({ id: id }, params), 'POST');
    },


    del: function (ids) {
        return Rd.util.Session.request(this.getUrlDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    /** Same call as Classic's winChangeAdminState: admin_state plus {id: id} per user. state: active|suspended|terminated */
    changeAdminState: function (ids, state) {
        var params = { admin_state: state };
        Ext.Array.each(ids, function (id) { params[id] = id; });
        return Rd.util.Session.request(this.getUrlChangeAdminState(), params, 'POST');
    },

    /** Same call as Classic's winUserEmailDetail: mails the user's username and password. */
    emailDetails: function (id, email, message) {
        return Rd.util.Session.request(this.getUrlEmail(), { id: id, email: email, message: message || '' }, 'POST');
    },

    /** Classic's Password manager: { value (false when none is stored), activate, expire (m/d/Y or false) }. */
    viewPassword: function (id) {
        return Rd.util.Session.request(this.getUrlViewPassword(), { user_id: id });
    },

    changePassword: function (id, password) {
        return Rd.util.Session.request(this.getUrlChangePassword(), { user_id: id, password: password }, 'POST');
    },

    /**
     * Columns for the CSV export. The backend writes only the columns named in the
     * "columns" param (Classic lets you pick them in a window); without it the file is empty.
     * cleartext_password is left out on purpose.
     */
    CSV_COLUMNS: [
        'username', 'name', 'surname', 'email', 'phone', 'address',
        'realm', 'profile', 'active', 'admin_state', 'from_date', 'to_date',
        'static_ip', 'mac_address', 'site', 'ppsk', 'extra_name', 'extra_value',
        'framedipaddress', 'last_seen', 'created', 'modified'
    ]
});
