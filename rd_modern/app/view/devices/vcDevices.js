/**
 * BYOD list: Owner and Status filters, Add device, Edit, Enable / disable, Test RADIUS,
 * Graphs and Delete (the buttons Classic's menu-for-grid gives). Classic's auto reload menu
 * entries are the shared reload menu here.
 */
Ext.define('Rd.view.devices.vcDevices', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcDevices',

    requires: [
        'Rd.store.sDevices'
    ],

    STORE       : 'Rd.store.sDevices',
    API         : 'cDevices',
    COLS_KEY    : 'rd-devices-columns-v1',
    NOUN        : ['device', 'devices'],
    TITLE       : 'BYOD',
    LABEL_FIELD : 'name',
    SEARCH_FIELD: 'name',

    ACTIONS: {
        csv             : { place: 'head', text: 'Export CSV',  icon: 'fa-download',    fn: 'onExport' },
        add             : { place: 'head', text: 'Add device',  icon: 'fa-plus',        fn: 'onAdd', cls: 'primary' },
        edit            : { place: 'bulk', text: 'Edit',        icon: 'fa-pen',         fn: 'onEditSel', single: true },
        enable_disable  : { place: 'bulk', text: 'Enable / disable', icon: 'fa-toggle-on', menu: 'enableMenu' },
        test_radius     : { place: 'bulk', text: 'Test RADIUS', icon: 'fa-heartbeat',   fn: 'onTestRadius', single: true },
        graph           : { place: 'bulk', text: 'Graphs',      icon: 'fa-chart-bar',   fn: 'onGraph', single: true },
        'delete'        : { place: 'bulk', text: 'Delete',      icon: 'fa-trash',       fn: 'onBulkDelete', cls: 'danger' },
        mnuRefresh30s   : { skip: true },
        mnuRefresh1m    : { skip: true },
        mnuRefresh5m    : { skip: true },
        mnuRefreshCancel: { skip: true }
    },

    headHtml: function (total) {
        var U = Rd.util.Ui, S = Rd.util.Session;
        return '<div class="rd-crumb">' + U.esc(S.cloudName || '') + ' › <a href="#cloud/' + S.cloudId + '/users">Permanent users</a></div>' +
            '<h1>' + U.esc(this.TITLE) + '</h1><p>' + this.countHtml(total) + ' · bring your own device: permanent users\' devices that sign in by their MAC address</p>';
    },

    // ------------------------------------------------------------ Toolbar filters

    toolbarFilters: function () {
        var me = this, f = [], owner = (me.lookup('fOwner').getValue() || '').trim(), active = me.selValue('fActive');
        me.lookup('fOwner').toggleCls('on', !!owner);
        if (owner) {
            f.push({ id: 'owner', property: 'permanent_user', operator: 'like', value: owner });
        }
        if (active) {
            f.push({ id: 'active', property: 'active', operator: '==', value: active === '1' });
        }
        return f;
    },

    clearToolbar: function () {
        this.lookup('fOwner').setValue('');
        this.lookup('fActive').setValue('');
    },

    onOwnerChange: function () {
        this.applyFilters();
    },

    /** The owner's name is a link to that user: let it go there instead of opening the device. */
    onRowTap: function (grid, loc) {
        var t = loc.event && loc.event.target;
        if (t && t.closest && t.closest('a.rd-owner')) {
            return;
        }
        this.callParent(arguments);
    },

    // ------------------------------------------------------------ Actions

    onAdd: function () {
        Rd.view.devices.pnlDevice.open(null, this.store);
    },

    enableMenu: function () {
        var me = this, it = function (on, text, icon) {
            return { text: text, iconCls: 'x-fa ' + icon, handler: function () { me.setActive(on); } };
        };
        return { cls: 'rd-menu', items: [it(true, 'Enable', 'fa-play'), it(false, 'Disable', 'fa-ban')] };
    },

    setActive: function (on) {
        var me = this, U = Rd.util.Ui, ids = me.ids(), what = me.plural(ids.length);
        if (!ids.length) { return; }
        me.api().enableDisable(ids, on).then(function () {
            U.toast((on ? 'Enabled ' : 'Disabled ') + what);
            me.store.load();
        }, function (err) {
            U.toast(U.errorText(err, 'Could not change the devices'));
        });
    },

    /** Classic's RADIUS client window, for the selected device (it signs in with its MAC address). */
    onTestRadius: function () {
        var r = this.one();
        if (r) {
            Rd.view.common.pnlRadiusTest.open({ userType: 'device', id: r.getId(), name: r.get('name') });
        }
    },

    /** Classic's Graphs: the device's usage (user_stats by its MAC address). */
    onGraph: function () {
        var r = this.one();
        if (r) {
            Rd.view.common.pnlUsageSheet.open({ graphType: 'device', item: r.get('name'), title: r.get('name'), sub: 'BYOD · ' + (r.get('permanent_user') || '') + ' · usage', icon: 'wifi', mono: true });
        }
    }
});
