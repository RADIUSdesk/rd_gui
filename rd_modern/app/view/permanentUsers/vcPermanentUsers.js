/**
 * Permanent users list. The shared list behaviour (filters, chips, columns, paging,
 * rights-based actions) is in Rd.view.common.vcList; this adds the users' own toolbar
 * filters (Realm, Status) and actions (admin state, password, email details).
 */
Ext.define('Rd.view.permanentUsers.vcPermanentUsers', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcPermanentUsers',

    requires: [
        'Rd.store.sPermanentUsers',
        'Rd.view.permanentUsers.pnlPermanentUsersImport',
        'Rd.view.permanentUsers.pnlPermanentUserPassword'
    ],

    STORE       : 'Rd.store.sPermanentUsers',
    API         : 'cPermanentUsers',
    COLS_KEY    : 'rd-pu-columns-v2',   // v2: defaults match Classic
    NOUN        : ['user', 'users'],
    TITLE       : 'Permanent users',
    LABEL_FIELD : 'username',
    SEARCH_FIELD: 'username',

    ACTIONS: {
        upload      : { place: 'head', text: 'Import CSV',    icon: 'fa-upload',     fn: 'onImport' },
        csv         : { place: 'head', text: 'Export CSV',    icon: 'fa-download',   fn: 'onExport' },
        // BYOD and Top-ups open their own screens (Classic launchers): no selection needed
        byod        : { place: 'head', text: 'BYOD',          icon: 'fa-tablet-alt', fn: 'onByod' },
        topup       : { place: 'head', text: 'Top-ups',       icon: 'fa-coins',      fn: 'onTopUps' },
        add         : { place: 'head', text: 'Add user',      icon: 'fa-plus',       fn: 'onAdd', cls: 'primary' },
        edit        : { place: 'bulk', text: 'Edit',          icon: 'fa-pen',        fn: 'onEditSel', single: true },
        password    : { place: 'bulk', text: 'Password',      icon: 'fa-lock',       fn: 'onPasswordSel', single: true },
        email       : { place: 'bulk', text: 'Email details', icon: 'fa-envelope',   fn: 'onEmailSel', single: true },
        admin_state : { place: 'bulk', text: 'Admin state',   icon: 'fa-user-shield', menu: 'adminStateMenu' },
        test_radius : { place: 'bulk', text: 'Test RADIUS',   icon: 'fa-heartbeat',  fn: 'onTestRadius', single: true },
        graph       : { place: 'bulk', text: 'Graphs',        icon: 'fa-chart-bar',  fn: 'onGraph', single: true },
        'delete'    : { place: 'bulk', text: 'Delete',        icon: 'fa-trash',      fn: 'onBulkDelete', cls: 'danger' }
    },

    /** Kept for callers from before the shared base (tests, the drawer). */
    getUsersStore: function () {
        return this.store;
    },

    pu: function () {
        return this.api();
    },

    // ------------------------------------------------------------ Toolbar filters

    toolbarFilters: function () {
        var me = this, f = [], realm = me.selValue('fRealm'), status = me.selValue('fStatus');
        if (realm) {
            f.push({ id: 'realm', property: 'realm', operator: 'like', value: realm });
        }
        if (status) {
            f.push({ id: 'state', property: 'admin_state', operator: 'in', value: [status] });
        }
        return f;
    },

    clearToolbar: function () {
        this.lookup('fRealm').setValue('');
        this.lookup('fStatus').setValue('');
    },

    fillLookups: function (lk) {
        this.fillRealmSelect(this.lookup('fRealm'), lk.realms);
    },

    onCloudReset: function () {
        // Realm filter values are per cloud
        this.lookup('fRealm').setValue('');
    },

    // ------------------------------------------------------------ Actions

    onAdd: function () {
        Rd.view.permanentUsers.pnlPermanentUser.open(null, this.store);
    },

    /** Classic's BYOD and Top-ups launchers: their own pages under Permanent users. */
    onByod: function () {
        this.redirectTo(Rd.getApplication().getController('cDevices').listHash());
    },

    onTopUps: function () {
        this.redirectTo(Rd.getApplication().getController('cTopUps').listHash());
    },

    /** Classic's Import CSV window: a drawer over the list. */
    onImport: function () {
        Rd.view.permanentUsers.pnlPermanentUsersImport.open(this.getListStore());
    },

    /** Classic's Password manager (for the front desk): the current password, and set a new one. */
    onPasswordSel: function () {
        var r = this.one();
        if (r) {
            Rd.view.permanentUsers.pnlPermanentUserPassword.open({ id: r.getId(), username: r.get('username') });
        }
    },

    adminStateMenu: function () {
        var me = this, st = function (state, text, icon) {
            return { text: text, iconCls: 'x-fa ' + icon, handler: function () { me.setAdminState(state); } };
        };
        return {
            cls     : 'rd-menu',
            items   : [
                st('active',     'Active',     'fa-play'),
                st('suspended',  'Suspended',  'fa-pause'),
                st('terminated', 'Terminated', 'fa-stop')
            ]
        };
    },

    setAdminState: function (state) {
        var me = this, ids = me.ids(), label = Rd.util.Ui.STATES[state][1];
        if (!ids.length) { return; }
        me.api().changeAdminState(ids, state).then(function () {
            Rd.util.Ui.toast(label + ': ' + me.plural(ids.length));
            me.onClearSelection();
            me.store.load();
        }, function (err) {
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not change the admin state'));
        });
    },

    /** Classic's Graphs: usage of the selected one, in a drawer over the list. */
    onGraph: function () {
        var r = this.one();
        if (r) {
            Rd.view.common.pnlUsageSheet.open({ graphType: 'permanent', item: r.get('username'), title: r.get('username'), sub: 'Permanent user · usage', icon: 'users', mono: false });
        }
    },

    /** Classic's RADIUS client window, for the selected user. */
    onTestRadius: function () {
        var r = this.one();
        if (r) {
            Rd.view.common.pnlRadiusTest.open({ userType: 'permanent', id: r.getId(), name: r.get('username') });
        }
    },

    onEmailSel: function () {
        var me = this, r = me.one();
        if (!r) { return; }
        me.emailDialog('Email user details',
            'Sends the username and password of <b class="mono">' + Rd.util.Ui.esc(r.get('username')) + '</b> by email.',
            r.get('email'),
            function (email, message) { return me.api().emailDetails(r.getId(), email, message); });
    }
});
