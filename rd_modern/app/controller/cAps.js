/**
 * APdesk → access points: every AP of every profile (Classic's "APs" tab next to the AP
 * profiles), and one AP on its own page with a side menu. Classic shows an AP in a "View" tab
 * (Internet, Access point, Clients) with a "More info" tab beside it (Bandwidth, SQM, WAN,
 * VPN, Command execution), and edits it in a window (Basic edit) or tabs (VPN connections);
 * here they are one page with a Monitor and a Configure group, as a mesh's page.
 *
 *   #cloud/:cloudId/aps                    every AP of the cloud
 *   #cloud/:cloudId/aps/:apId              one AP, its Overview
 *   #cloud/:cloudId/aps/:apId/:part        one AP, another screen of its menu
 *
 * How the backend keeps an AP (ApsController, ApProfilesController):
 *   - aps/index (cloud-scoped, filters on id and ap_profile_id) gives each AP with its
 *     profile name, model (hw_human, hw_photo), state (up / down; 'never' only in get-info),
 *     admin_state (active / suspended / inactive), last 24 hours and SSIDs.
 *   - aps/get-info takes apId and answers the Overview card (state, LAN, public IP, SSIDs with
 *     users and data of the past hour, newest client). It answers any AP id: the page checks
 *     the AP through the cloud-scoped index first.
 *   - ap-profiles/ap-profile-ap-delete takes rows of { id }.
 * The menus use no menu-for-grid of their own: aps/index shares the toolbar rights of the
 * Classic grid (ap-profiles/menu_for_aps_grid).
 */
Ext.define('Rd.controller.cAps', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mAp',
        'Rd.store.sAps',
        'Rd.view.aps.pnlApList',
        'Rd.view.aps.pnlAp',
        'Rd.view.aps.pnlApConfigDevice'
    ],

    SECTION     : 'aps',
    NAV_ID      : 'ap-profiles',
    PAGE_XTYPE  : 'pnlApList',
    FALLBACK_IDS: ['reload', 'delete', 'view'],

    config  : {
        urlIndex    : '/cake4/rd_cake/aps/index.json',
        urlMenu     : '/cake4/rd_cake/ap-profiles/menu_for_aps_grid.json',
        urlExportCsv: '/cake4/rd_cake/aps/export-csv',
        urlCsvImport: '/cake4/rd_cake/ap-profiles/ap-profile-ap-import.json',
        urlSampleCsv: '/cake4/rd_cake/files/sample_csv/ap.csv',
        urlConfig   : '/cake4/rd_cake/nodes/get-config-for-node.json',
        urlInfo     : '/cake4/rd_cake/aps/get-info.json',
        urlDelete   : '/cake4/rd_cake/ap-profiles/ap_profile_ap_delete.json',
        urlClients  : '/cake4/rd_cake/ap-reports/view-clients.json',
        urlUsage    : '/cake4/rd_cake/wifi-charts/ap-usage-for-ssid.json',
        urlBandwidth: '/cake4/rd_cake/bandwidth-reports/index.json',
        urlBwIfaces : '/cake4/rd_cake/bandwidth-reports/index-interfaces.json',
        urlSqm      : '/cake4/rd_cake/sqm-reports/index-data-view.json',
        urlWan      : '/cake4/rd_cake/wan-reports/index-data-view.json',
        urlVpn      : '/cake4/rd_cake/vpn-reports/index-data-view.json',
        urlIperf    : '/cake4/rd_cake/iperf-tests/iperf-index.json',
        urlIperfDefaults: '/cake4/rd_cake/iperf-tests/iperf-defaults.json',
        urlIperfServers : '/cake4/rd_cake/iperf-tests/iperf-server-list.json',
        urlIperfBusy    : '/cake4/rd_cake/iperf-tests/busy-check.json',
        urlIperfStart   : '/cake4/rd_cake/iperf-tests/start-test.json',
        urlIperfDelete  : '/cake4/rd_cake/iperf-tests/delete.json',
        urlVpnIndex : '/cake4/rd_cake/vpn-connections/ap-index.json',
        urlVpnSave  : '/cake4/rd_cake/vpn-connections/ap-save.json',
        urlVpnExits : '/cake4/rd_cake/vpn-connections/ap-vpn-exits.json',
        urlActions  : '/cake4/rd_cake/ap-actions/index.json',
        urlActionAdd: '/cake4/rd_cake/ap-actions/add.json',
        urlRestart  : '/cake4/rd_cake/ap-actions/restart-aps.json',
        urlActivate : '/cake4/rd_cake/ap-actions/activate-aps.json',
        urlSuspend  : '/cake4/rd_cake/ap-actions/suspend-aps.json',
        urlDeactivate: '/cake4/rd_cake/ap-actions/deactivate-aps.json'
    },

    routes: {
        'cloud/:cloudId/aps': {
            before  : 'beforeSecure',
            action  : 'onList'
        },
        'cloud/:cloudId/aps/:apId': {
            before  : 'beforeSecure',
            action  : 'onAp',
            conditions: {
                ':apId': '([0-9]+)'
            }
        },
        'cloud/:cloudId/aps/:apId/:part': {
            before  : 'beforeSecure',
            action  : 'onAp',
            conditions: {
                ':apId': '([0-9]+)',
                ':part': '([a-z-]+)'
            }
        }
    },

    /** The screens of one AP (the side menu of pnlAp), in menu order. No xtype: still Classic only. */
    PARTS: [
        { group: 'Monitor' },
        { id: 'overview',   text: 'Overview',           icon: 'fa-th-large', xtype: 'pnlApOverview' },
        { id: 'clients',    text: 'Clients',            icon: 'fa-tv', xtype: 'pnlApClients' },
        { id: 'internet',   text: 'Internet speed',     icon: 'fa-globe', xtype: 'pnlApInternet' },
        { id: 'bandwidth',  text: 'Bandwidth',          icon: 'fa-tachometer-alt', xtype: 'pnlApBandwidth' },
        { id: 'sqm',        text: 'SQM stats',          icon: 'fa-sliders-h', xtype: 'pnlApSqm' },
        { id: 'wan',        text: 'WAN stats',          icon: 'fa-network-wired', xtype: 'pnlApWan' },
        { id: 'vpn',        text: 'VPN tunnels',        icon: 'fa-key', xtype: 'pnlApVpn' },
        { id: 'commands',   text: 'Commands',           icon: 'fa-terminal', xtype: 'pnlApCommands' },
        { group: 'Configure' },
        { id: 'device',     text: 'Device',             icon: 'fa-microchip', xtype: 'pnlApConfigDevice' },
        { id: 'vpn-setup',  text: 'VPN connections',    icon: 'fa-shield-alt', xtype: 'pnlApVpnSetup' }
    ],

    CLASSIC_PLACE: 'APdesk › APs',

    part: function (id) {
        return Ext.Array.findBy(this.PARTS, function (p) { return p.id === id; });
    },

    // ---------------------------------------------------------------- Routes

    onAp: function (cloudId, apId, part) {
        var me = this, S = Rd.util.Session, main = Rd.getApplication().getController('cMain'), page;
        if (!S.setCloud(cloudId)) {
            Rd.util.Ui.toast('That cloud is not available to you');
            me.redirectTo('ap-profiles', { replace: true });
            return;
        }
        part = part || 'overview';
        if (!me.part(part)) {
            me.redirectTo(me.pageHash(apId), { replace: true });
            return;
        }
        Rd.view.aps.pnlApDevice.hideIfOpen();
        page = main.showPage('pnlAp', me.NAV_ID);
        page.getController().showItem(parseInt(apId, 10), part);
    },

    pageHash: function (apId, part) {
        return this.listHash() + '/' + apId + (part && part !== 'overview' ? '/' + part : '');
    },

    itemHash: function (id) {
        return this.pageHash(id);
    },

    // ---------------------------------------------------------------- API

    /** One AP as the list has it (profile, model, state, admin state, rights), or null when the current cloud has no AP with that id. */
    summary: function (id) {
        return Rd.util.Session.request(this.getUrlIndex(), {
            page: 1, start: 0, limit: 1,
            filter: Ext.encode([{ operator: '==', value: id, property: 'id' }])
        }).then(function (r) {
            var d = (r.items || [])[0];
            return d && String(d.id) === String(id) ? d : null;
        });
    },

    /** The Overview card of an AP (past hour). */
    info: function (apId) {
        return Rd.util.Session.request(this.getUrlInfo(), { apId: apId }).then(function (r) {
            return r.data || {};
        });
    },

    /**
     * Set the admin state of APs: 'active', 'suspended' or 'inactive' (Classic's Activate,
     * Suspend and Deactivate). The backend also flags each AP to reboot at its next report, so
     * it fetches its settings again.
     */
    setAdminState: function (ids, state) {
        var url = { active: this.getUrlActivate(), suspended: this.getUrlSuspend(), inactive: this.getUrlDeactivate() }[state];
        return Rd.util.Session.request(url, null, 'POST', { aps: ids.map(function (id) { return { id: id }; }) });
    },

    // ------------------------------------------------------------ Monitor › Clients

    /**
     * The devices seen on an AP in the span, one row per device and SSID, in the shape of
     * cMeshes.devices (by SSID) so the mesh's SSID ↔ Device screen can show them.
     */
    devices: function (apId, by, span) {
        return Rd.util.Session.request(this.getUrlClients(), { ap_id: apId, timespan: span }).then(function (r) {
            return (r.items || []).map(function (d) {
                d.mesh_entry_id = d.ap_profile_entry_id;
                d.state = d.client_state;
                return d;
            });
        });
    },

    /** The SSIDs of the AP's profile (for the filter). */
    entries: function (apId) {
        var me = this;
        return me.summary(apId).then(function (a) {
            return a ? Rd.getApplication().getController('cApProfiles').entries(a.ap_profile_id) : [];
        });
    },

    /** Data use on an AP over the span (graph, totals, top ten; device_info for a MAC); o as cMeshes.usage. */
    usage: function (apId, o) {
        return Rd.util.Session.request(this.getUrlUsage(), {
            span        : o.span,
            ap_id       : apId,
            timezone_id : Rd.util.Session.timezoneId(),
            ap_entry_id : o.entryId || -1,
            mac         : o.mac || false
        }).then(function (r) {
            return r.data || {};
        });
    },

    /** Alias, limit, block or firewall for a device: for the AP's profile (or the cloud). */
    macAction: function (apId, what, mac, d) {
        var M = Rd.getApplication().getController('cMeshes'),
            url = { alias: M.getUrlMacAlias(), limit: M.getUrlMacLimit(), block: M.getUrlMacBlock(), firewall: M.getUrlMacFirewall() }[what];
        return Rd.util.Session.request(url, null, 'POST', Ext.apply({ ap_id: apId, mac: mac, cloud_id: Rd.util.Session.cloudId }, d));
    },

    firewallProfiles: function () {
        return Rd.getApplication().getController('cMeshes').firewallProfiles();
    },

    // ------------------------------------------------------------ Monitor › Bandwidth, SQM, WAN, VPN

    /** The exit points of the AP's profile that collect network stats (with 'All' first when there are any). */
    bandwidthInterfaces: function (apId) {
        return Rd.util.Session.request(this.getUrlBwIfaces(), { dev_mode: 'ap', dev_id: apId, all_option: true }).then(function (r) {
            var items = r.items || [];
            return items.length > 1 ? items : [];      // Only 'All' means none collects stats
        });
    },

    /**
     * Traffic per client and protocol behind the exits (nlbw). o: { span, exitId, mac, macId,
     * macProtocol, protocol, protocolMacId }; false where there is no filter.
     */
    bandwidth: function (apId, o) {
        var f = function (v) { return v === undefined || v === null || v === false ? 'false' : v; };
        return Rd.util.Session.request(this.getUrlBandwidth(), {
            span            : o.span,
            dev_mode        : 'ap',
            dev_id          : apId,
            timezone_id     : Rd.util.Session.timezoneId(),
            exit_id         : o.exitId,
            mac             : f(o.mac),
            mac_address_id  : f(o.macId),
            mac_protocol    : f(o.macProtocol),
            protocol        : f(o.protocol),
            protocol_mac_id : f(o.protocolMacId)
        }).then(function (r) {
            return r.data || {};
        });
    },

    /** The exits with an SQM profile, their totals and graph over the span. */
    sqm: function (apId, span) {
        return Rd.util.Session.request(this.getUrlSqm(), { ap_id: apId, span: span, timezone_id: Rd.util.Session.timezoneId() }).then(function (r) {
            return (r.items || []).filter(function (i) { return !!i; });
        });
    },

    /** The Multi-WAN interfaces with their mwan3 state and traffic; span: small (15 min), medium (30), large (60). */
    wan: function (apId, span) {
        return Rd.util.Session.request(this.getUrlWan(), { ap_id: apId, span: span, timezone_id: Rd.util.Session.timezoneId() }).then(function (r) {
            // An interface the AP has not reported on comes as null
            return { items: (r.items || []).filter(function (i) { return !!i; }), meta: Ext.isObject(r.metaData) ? r.metaData : {} };
        });
    },

    /** The VPN connections with their sessions, totals and graph over the span. */
    vpn: function (apId, span) {
        return Rd.util.Session.request(this.getUrlVpn(), { ap_id: apId, span: span, timezone_id: Rd.util.Session.timezoneId() }).then(function (r) {
            return (r.items || []).filter(function (i) { return !!i; });
        });
    },

    // ------------------------------------------------------------ Monitor › Internet speed (iperf)

    iperfTests: function (apId) {
        return Rd.util.Session.request(this.getUrlIperf(), { dev_mode: 'ap', dev_id: apId }).then(function (r) {
            return r.items || [];
        });
    },

    iperfDefaults: function () {
        return Rd.util.Session.request(this.getUrlIperfDefaults()).then(function (r) { return r.data || {}; });
    },

    iperfServers: function () {
        return Rd.util.Session.request(this.getUrlIperfServers()).then(function (r) { return r.items || []; });
    },

    /** Resolves to null when the AP is free, else the state of the test it has: awaiting or fetched. */
    iperfBusy: function (apId) {
        // success false with data.status is busy, not an error
        return Rd.util.Session.request(this.getUrlIperfBusy(), { dev_mode: 'ap', dev_id: apId }).then(function () {
            return null;
        }, function (err) {
            if (err && err.data && err.data.status) { return err.data.status; }
            throw err;
        });
    },

    /**
     * Queue a speed test on the AP (a command it runs at its next check-in). d: { server, port,
     * protocol, duration, streams, ping }. The backend adds the command with the token from the body.
     */
    iperfStart: function (apId, d) {
        var body = { dev_mode: 'ap', dev_id: apId, server: d.server, port: d.port, protocol: d.protocol, duration: d.duration, streams: d.streams,
            token: Rd.util.Session.getToken() };
        if (d.ping) { body.ping = 'on'; }      // The backend only looks whether it is there
        return Rd.util.Session.request(this.getUrlIperfStart(), null, 'POST', body);
    },

    iperfDelete: function (ids) {
        return Rd.util.Session.request(this.getUrlIperfDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    // ------------------------------------------------------------ APs list: CSV and config

    /** The columns of the CSV download (aps/export-csv writes these; ap_profile as its name). */
    CSV_COLUMNS: ['name', 'ap_profile', 'description', 'mac', 'hardware', 'admin_state', 'last_contact', 'last_contact_from_ip', 'lan_ip', 'config_fetched'],

    /**
     * Classic's CSV upload: csv_file and ap_profile_id as multipart. The backend adds the rows it
     * can and skips the others without saying which, so the caller counts the profile's APs.
     */
    importCsv: function (profileId, file) {
        var url = this.getUrlCsvImport(), params = Ext.Ajax.getExtraParams() || {}, data = new FormData();
        data.append('cloud_id', Rd.util.Session.cloudId);
        data.append('ap_profile_id', profileId);
        data.append('csv_file', file, file.name);
        return new Ext.Promise(function (resolve, reject) {
            var xhr = new XMLHttpRequest();
            xhr.open('POST', url + '?' + Ext.Object.toQueryString(params));
            xhr.timeout = 120000;
            xhr.onload = function () {
                var j = Ext.decode(xhr.responseText || '', true);
                if (xhr.status === 200 && j && j.success) { resolve(j); } else { reject(j || { message: xhr.status + ' ' + (xhr.statusText || 'Upload failed') }); }
            };
            xhr.onerror = xhr.ontimeout = function () { reject({ message: 'The upload did not reach the server' }); };
            xhr.send(data);
        });
    },

    /** The config an AP gets when it asks (sample: the backend does not mark it as fetched), in a new tab as Classic does. */
    openConfig: function (mac) {
        window.open(this.getUrlConfig() + '?' + Ext.Object.toQueryString({ mac: mac, version: '22.03', gateway: 'true', sample: 'true' }), '_blank');
    },

    // ------------------------------------------------------------ Configure › VPN connections

    /** The fields of a VPN connection per type (what Classic's cntApVpnEntry sends for it). */
    VPN_FIELDS: {
        wg      : ['wg_private_key', 'wg_public_key', 'wg_address', 'wg_endpoint', 'wg_port'],
        ovpn    : ['ovpn_server', 'ovpn_port', 'ovpn_ca', 'ovpn_cert', 'ovpn_key', 'ovpn_tls', 'ovpn_tls_value'],
        ipsec   : ['ipsec_server', 'ipsec_server_id', 'ipsec_if_id', 'ipsec_xfrm_ip', 'ipsec_xfrm_gw', 'ipsec_client_id', 'ipsec_ca', 'ipsec_cert', 'ipsec_key',
            'ipsec_proposals', 'ipsec_esp_proposals'],
        zt      : ['zt_network_id']
    },

    /** The VPN connections of an AP, with the exits (ap_vpn_exits) and MACs (ap_vpn_macs, one a line) they route. */
    vpnConnections: function (apId) {
        return Rd.util.Session.request(this.getUrlVpnIndex(), { ap_id: apId }).then(function (r) {
            return ((r.data || {}).connections || []).reverse();      // The backend sorts by name, descending
        });
    },

    /** The NAT exits of the AP's profile a connection can be the gateway for. */
    vpnExits: function (apId) {
        return Rd.util.Session.request(this.getUrlVpnExits(), { ap_id: apId }).then(function (r) {
            return r.items || [];
        });
    },

    /**
     * Save the whole list of an AP's VPN connections: the backend deletes those not sent. Each
     * goes as flat keys <id>_<field> (a new one as 0<n>_<field>), as Classic's form did.
     */
    saveVpnConnections: function (apId, list) {
        var me = this, body = { ap_id: apId }, n = 0;
        list.forEach(function (c) {
            var key = c.id ? String(c.id) : '0' + (++n);
            body[key + '_name'] = c.name;
            body[key + '_vpn_type'] = c.vpn_type;
            (me.VPN_FIELDS[c.vpn_type] || []).forEach(function (f) {
                body[key + '_' + f] = c[f] === null || c[f] === undefined ? '' : c[f];
            });
            body[key + '_ap_vpn_exits'] = (c.ap_vpn_exits || []).slice();
            body[key + '_ap_vpn_macs'] = c.ap_vpn_macs || '';
        });
        return Rd.util.Session.request(me.getUrlVpnSave(), null, 'POST', body);
    },

    // ------------------------------------------------------------ Commands (as cMeshes for nodes)

    /** The commands sent to an AP, newest first. */
    nodeActions: function (apId, limit) {
        return Rd.util.Session.request(this.getUrlActions(), {
            ap_id   : apId,
            page    : 1,
            start   : 0,
            limit   : limit || 25,
            sort    : Ext.encode([{ property: 'id', direction: 'DESC' }])
        }).then(function (r) {
            return { items: r.items || [], total: r.totalCount || 0 };
        });
    },

    /** Queue a command on APs; d as cMeshes.runCommand (the AP ids go as numbered keys). */
    runCommand: function (ids, d) {
        var body = Ext.apply({}, d);
        ids.forEach(function (id, i) { body[i] = id; });
        return Rd.util.Session.request(this.getUrlActionAdd(), null, 'POST', body);
    },

    predefinedCommands: function () {
        return Rd.getApplication().getController('cMeshes').predefinedCommands();
    },

    /** Restart APs: each reboots when it next reports to the server. */
    restart: function (ids) {
        return Rd.util.Session.request(this.getUrlRestart(), null, 'POST', { aps: ids.map(function (id) { return { id: id }; }) });
    },

    /** Words for the shared command drawer (Rd.view.meshes.pnlMeshNodeCmd). */
    CMD_WORDS: { one: 'access point', many: 'access points' },

    del: function (ids) {
        return Rd.util.Session.request(this.getUrlDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    }
});
