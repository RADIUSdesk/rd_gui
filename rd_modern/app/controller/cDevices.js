/**
 * Permanent users → BYOD (Classic cDevices): the devices (MAC addresses) of permanent users,
 * which sign in by their MAC address with their owner's realm and a profile of their own.
 * Classic opens it from the Permanent users toolbar; here it is its own page under Permanent
 * users (#cloud/:cloudId/devices, a device at #cloud/:cloudId/devices/:id).
 *
 * How the backend keeps a device (DevicesController, FreeRadiusBehavior):
 *   - add takes name (the MAC address, aa-bb-cc-dd-ee-ff; stored in lower case, with
 *     "@suffix" when the owner's realm adds its suffix to devices), description,
 *     permanent_user_id (the realm comes from the owner), profile_id, data_cap_type /
 *     time_cap_type, active, always_active or from_date / to_date (m/d/Y).
 *   - edit-basic-info takes the same, without name and active. always_active clears the dates
 *     (table and radcheck); a new owner in another realm moves the device to that realm.
 *   - enable-disable: rb (enable | disable) plus "<id>": id per device.
 * Shared list plumbing (rights, lookups, routing helpers, CSV) is in Rd.controller.cList.
 */
Ext.define('Rd.controller.cDevices', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mDevice',
        'Rd.model.mProfile',
        'Rd.store.sDevices',
        'Rd.view.devices.pnlDevices',
        'Rd.view.devices.pnlDevice'
    ],

    SECTION     : 'devices',
    NAV_ID      : 'users',
    PAGE_XTYPE  : 'pnlDevices',
    DRAWER      : 'Rd.view.devices.pnlDevice',
    FALLBACK_IDS: ['reload', 'add', 'delete', 'edit', 'csv'],

    config  : {
        urlAdd              : '/cake4/rd_cake/devices/add.json',
        urlDelete           : '/cake4/rd_cake/devices/delete.json',
        urlExportCsv        : '/cake4/rd_cake/devices/export-csv',
        urlViewBasic        : '/cake4/rd_cake/devices/view-basic-info.json',
        urlEditBasic        : '/cake4/rd_cake/devices/edit-basic-info.json',
        urlEnableDisable    : '/cake4/rd_cake/devices/enable-disable.json',
        urlMenu             : '/cake4/rd_cake/devices/menu-for-grid.json'
    },

    routes: {
        'devices': {
            before  : 'beforeSecure',
            action  : 'onCurrentCloud'
        },
        'cloud/:cloudId/devices': {
            before  : 'beforeSecure',
            action  : 'onList'
        },
        'cloud/:cloudId/devices/:deviceId': {
            before  : 'beforeSecure',
            action  : 'onItem',
            conditions: {
                ':deviceId': '([0-9]+)'
            }
        }
    },

    /** The backend writes the owner's username for permanent_user. */
    CSV_COLUMNS: [
        'name', 'description', 'permanent_user', 'realm', 'profile', 'active', 'from_date', 'to_date',
        'last_accept_time', 'last_accept_nas', 'last_reject_time', 'last_reject_nas', 'last_reject_message',
        'created', 'modified'
    ],

    /** Classic's MAC address check (aa-bb-cc-dd-ee-ff); colons or no separators are turned into dashes. */
    normalizeMac: function (v) {
        var hex = String(v || '').trim().toLowerCase().replace(/[^0-9a-f]/g, '');
        if (hex.length !== 12 || !/^[0-9a-f:.\-\s]+$/i.test(String(v || '').trim())) {
            return null;
        }
        return hex.match(/../g).join('-');
    },

    // ---------------------------------------------------------------- API

    /** { description, permanent_user_id, permanent_user_username, profile_id, caps, always_active, from_date, to_date (m/d/Y) } */
    viewBasic: function (id) {
        return Rd.util.Session.request(this.getUrlViewBasic(), { device_id: id }).then(function (r) { return r.data || {}; });
    },

    add: function (p) {
        return Rd.util.Session.request(this.getUrlAdd(), Ext.apply({ cloud_id: Rd.util.Session.cloudId }, p), 'POST');
    },

    editBasic: function (id, p) {
        return Rd.util.Session.request(this.getUrlEditBasic(), Ext.apply({ id: id }, p), 'POST');
    },

    del: function (ids) {
        return Rd.util.Session.request(this.getUrlDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    /** Classic's winEnableDisable: rb plus one "<id>": id per device. */
    enableDisable: function (ids, enable) {
        var p = { rb: enable ? 'enable' : 'disable' };
        ids.forEach(function (id) { p[id] = id; });
        return Rd.util.Session.request(this.getUrlEnableDisable(), p, 'POST');
    }
});
