/**
 * APdesk → AP profiles: the list, and one profile on its own page with a side menu (Classic
 * opens a profile in an "Edit" tab with its own menu: General, SSIDs, Exit points, Common
 * settings, Devices; here that is the Configure group, with an Overview of the profile's
 * access points above it, as a mesh's page has). Routes plus the backend calls of the
 * profile screens. Endpoints and parameters are the ones the Classic GUI uses (rd/classic
 * cAccessPoints, cAccessPointEdits, winApProfileAdd).
 *
 *   #ap-profiles                                AP profiles of the current cloud
 *   #cloud/:cloudId/ap-profiles                 AP profiles of a given cloud
 *   #cloud/:cloudId/ap-profiles/:profileId      one profile, its Overview
 *   #cloud/:cloudId/ap-profiles/:profileId/:part  one profile, another screen of its menu
 *
 * How the backend keeps a profile (ApProfilesController):
 *   - add takes name (and cloud_id from the extra params). delete takes rows of { id } and
 *     also deletes the profile's access points, SSIDs, exit points and settings (dependent
 *     tables).
 *   - index (filtered on id) gives one profile with its AP counts (ap_count, aps_up,
 *     aps_down); its last_contact_state stays 'never'. ap-profile-settings-view gives name,
 *     enable_alerts and enable_overviews.
 *   - delete, ap-profile-settings-view and -edit take any profile id (no cloud check):
 *     the page checks the profile through the cloud-scoped index first.
 * Shared list plumbing (rights, routing helpers) is in Rd.controller.cList.
 */
Ext.define('Rd.controller.cApProfiles', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mApProfile',
        'Rd.store.sApProfiles',
        'Rd.view.aps.pnlApProfiles',
        'Rd.view.aps.pnlApProfileAdd',
        'Rd.view.aps.pnlApProfile',
        'Rd.view.aps.pnlApDevices',
        'Rd.view.aps.pnlApEntries',
        'Rd.view.aps.pnlApExits',
        'Rd.view.aps.pnlApCommonSettings'
    ],

    SECTION     : 'ap-profiles',
    PAGE_XTYPE  : 'pnlApProfiles',
    DRAWER      : 'Rd.view.aps.pnlApProfileAdd',
    FALLBACK_IDS: ['reload', 'add', 'delete', 'edit'],

    config  : {
        urlAdd          : '/cake4/rd_cake/ap-profiles/add.json',
        urlDelete       : '/cake4/rd_cake/ap-profiles/delete.json',
        urlIndex        : '/cake4/rd_cake/ap-profiles/index.json',
        urlMenu         : '/cake4/rd_cake/ap-profiles/menu_for_grid.json',
        urlSettingsView : '/cake4/rd_cake/ap-profiles/ap-profile-settings-view.json',
        urlSettingsEdit : '/cake4/rd_cake/ap-profiles/ap-profile-settings-edit.json',
        urlAps          : '/cake4/rd_cake/aps/index.json',
        urlMapApSave    : '/cake4/rd_cake/ap-profiles/map-ap-save.json',
        urlMapApDelete  : '/cake4/rd_cake/ap-profiles/map-ap-delete.json',
        urlApView       : '/cake4/rd_cake/ap-profiles/ap-profile-ap-view.json',
        urlApAdd        : '/cake4/rd_cake/ap-profiles/ap-profile-ap-add.json',
        urlApEdit       : '/cake4/rd_cake/ap-profiles/ap-profile-ap-edit.json',
        urlModelRadios  : '/cake4/rd_cake/ap-profiles/advanced-settings-for-model.json',
        urlStaticEntries: '/cake4/rd_cake/ap-profiles/static_entry_options.json',
        urlOverrides    : '/cake4/rd_cake/ap-profiles/ap-static-entry-overrides-view.json',
        urlExits        : '/cake4/rd_cake/ap-profiles/ap_profile_exits_index.json',
        urlHardwares    : '/cake4/rd_cake/hardwares/ap-profiles-list.json',
        urlMultiWan     : '/cake4/rd_cake/multi-wan-profiles/index-combo.json',
        urlSchedules    : '/cake4/rd_cake/schedules/index-combo.json',
        urlPasspoint    : '/cake4/rd_cake/passpoint-uplinks/index-combo.json',
        urlEntries      : '/cake4/rd_cake/ap-profiles/ap_profile_entries_index.json',
        urlEntryView    : '/cake4/rd_cake/ap-profiles/ap-profile-entry-view.json',
        urlEntryAdd     : '/cake4/rd_cake/ap-profiles/ap-profile-entry-add.json',
        urlEntryEdit    : '/cake4/rd_cake/ap-profiles/ap-profile-entry-edit.json',
        urlEntryDelete  : '/cake4/rd_cake/ap-profiles/ap_profile_entry_delete.json',
        urlExitView     : '/cake4/rd_cake/ap-profiles/ap_profile_exit_view.json',
        urlExitAdd      : '/cake4/rd_cake/ap-profiles/ap-profile-exit-add.json',
        urlExitEdit     : '/cake4/rd_cake/ap-profiles/ap-profile-exit-edit.json',
        urlExitDelete   : '/cake4/rd_cake/ap-profiles/ap_profile_exit_delete.json',
        urlExitDefaults : '/cake4/rd_cake/ap-profiles/ap_profile_exit_add_defaults.json',
        urlExitEntries  : '/cake4/rd_cake/ap-profiles/ap_profile_entry_points.json',
        urlExitUpstream : '/cake4/rd_cake/ap-profiles/ap_profile_exit_upstream_list.json',
        urlCommonView   : '/cake4/rd_cake/ap-profiles/ap-common-settings-view.json',
        urlCommonEdit   : '/cake4/rd_cake/ap-profiles/ap-common-settings-edit.json'
    },

    routes: {
        'ap-profiles': {
            before  : 'beforeSecure',
            action  : 'onCurrentCloud'
        },
        'cloud/:cloudId/ap-profiles': {
            before  : 'beforeSecure',
            action  : 'onList'
        },
        'cloud/:cloudId/ap-profiles/:profileId': {
            before  : 'beforeSecure',
            action  : 'onProfile',
            conditions: {
                ':profileId': '([0-9]+)'
            }
        },
        'cloud/:cloudId/ap-profiles/:profileId/:part': {
            before  : 'beforeSecure',
            action  : 'onProfile',
            conditions: {
                ':profileId': '([0-9]+)',
                ':part'     : '([a-z-]+)'
            }
        }
    },

    /** The screens of one profile (the side menu of pnlApProfile), in menu order. No xtype: still Classic only. */
    PARTS: [
        { group: 'Monitor' },
        { id: 'overview',     text: 'Overview',          icon: 'fa-th-large', xtype: 'pnlApProfileOverview' },
        { id: 'map',          text: 'Map',               icon: 'fa-map-marked-alt', xtype: 'pnlApProfileMap' },
        { group: 'Configure' },
        { id: 'general',      text: 'General',           icon: 'fa-cogs', xtype: 'pnlApProfileGeneral' },
        { id: 'ssids',        text: 'SSIDs',             icon: 'fa-wifi', xtype: 'pnlApEntries' },
        { id: 'exits',        text: 'Exit points',       icon: 'fa-sign-out-alt', xtype: 'pnlApExits' },
        { id: 'settings',     text: 'Common settings',   icon: 'fa-tools', xtype: 'pnlApCommonSettings' },
        { id: 'devices',      text: 'Devices',           icon: 'fa-microchip', xtype: 'pnlApDevices' }
    ],

    /** Classic's menu a screen sits in (for the "use the Classic GUI" pointer). */
    CLASSIC_PLACE: 'APdesk › AP Profiles › Edit',

    part: function (id) {
        return Ext.Array.findBy(this.PARTS, function (p) { return p.id === id; });
    },

    // ---------------------------------------------------------------- Routes

    /** One profile on its own page (replaces the list in the card area). */
    onProfile: function (cloudId, profileId, part) {
        var me = this, S = Rd.util.Session, main = Rd.getApplication().getController('cMain'), page;
        if (!S.setCloud(cloudId)) {
            Rd.util.Ui.toast('That cloud is not available to you');
            me.redirectTo(me.SECTION, { replace: true });
            return;
        }
        part = part || 'overview';
        if (!me.part(part)) {
            me.redirectTo(me.pageHash(profileId), { replace: true });
            return;
        }
        Ext.ClassManager.get(me.DRAWER).hideIfOpen();
        [Rd.view.aps.pnlApDevice, Rd.view.aps.pnlApEntry, Rd.view.aps.pnlApExit].forEach(function (c) { c.hideIfOpen(); });
        page = main.showPage('pnlApProfile', me.SECTION);
        page.getController().showItem(parseInt(profileId, 10), part);
    },

    pageHash: function (profileId, part) {
        return this.listHash() + '/' + profileId + (part && part !== 'overview' ? '/' + part : '');
    },

    /** The list's rows open the profile, not a drawer. */
    itemHash: function (id) {
        return this.pageHash(id);
    },

    // ---------------------------------------------------------------- API

    add: function (name) {
        return Rd.util.Session.request(this.getUrlAdd(), { name: name }, 'POST');
    },

    del: function (ids) {
        return Rd.util.Session.request(this.getUrlDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    /**
     * One profile as the list has it (name, AP counts, rights), or null when the current
     * cloud has no profile with that id. Read through the list (filtered on the id), as that
     * is scoped to the cloud.
     */
    summary: function (id) {
        return Rd.util.Session.request(this.getUrlIndex(), {
            page: 1, start: 0, limit: 1,
            filter: Ext.encode([{ operator: '==', value: id, property: 'id' }])
        }).then(function (r) {
            var d = (r.items || [])[0];
            return d && String(d.id) === String(id) ? d : null;
        });
    },

    /** General: { name, enable_alerts, enable_overviews }. */
    settings: function (profileId) {
        return Rd.util.Session.request(this.getUrlSettingsView(), { ap_profile_id: profileId }).then(function (r) {
            return r.data || {};
        });
    },

    /**
     * Save General. The backend reads a check box as on unless it is left out or 'null', so
     * off is left out (as Classic's form submit does).
     */
    editGeneral: function (profileId, d) {
        var p = { ap_profile_id: profileId, name: d.name };
        if (d.enable_alerts) { p.enable_alerts = 'enable_alerts'; }
        if (d.enable_overviews) { p.enable_overviews = 'enable_overviews'; }
        return Rd.util.Session.request(this.getUrlSettingsEdit(), p, 'POST');
    },

    /** The access points of a profile as the APs list has them (state, model, SSIDs, last 24 hours). */
    aps: function (profileId) {
        return Rd.util.Session.request(this.getUrlAps(), {
            page: 1, start: 0, limit: 500,
            sort: 'name', dir: 'ASC',
            filter: Ext.encode([{ operator: '==', value: profileId, property: 'ap_profile_id' }])
        }).then(function (r) {
            return r.items || [];
        });
    },

    // ------------------------------------------------------------ Access points (Configure › Devices)

    /**
     * One AP with its settings flattened, as ap-profile-ap-view sends it (internet_connection and
     * its wbw_ / wifi_ / qmi_ ... settings, radioN_*, static_entries[], network_id, tag_path).
     */
    ap: function (id) {
        return Rd.util.Session.request(this.getUrlApView(), { ap_id: id }).then(function (r) {
            var d = r.data || {};
            d.static_entries = (d['static_entries[]'] || []).map(Number);
            delete d['static_entries[]'];
            return d;
        });
    },

    /** The radios of a model: radio_count and radioN_* (the AP's own when apId is given, else the model's defaults). */
    modelRadios: function (model, apId) {
        var p = { model: model };
        if (apId) { p.ap_id = apId; }
        return Rd.util.Session.request(this.getUrlModelRadios(), p).then(function (r) {
            return r.data || {};
        });
    },

    /**
     * The choices of the AP form: models, the profile's SSIDs an AP can add, the exits a Wi-Fi
     * or LTE uplink can bridge its WAN port to, multi-WAN profiles, schedules and Passpoint
     * uplinks (WPA-Enterprise Wi-Fi client).
     */
    apLists: function (profileId) {
        var me = this, S = Rd.util.Session, none = function () { return []; }, items = function (r) { return r.items || []; };
        if (!me.hardwares) {
            me.hardwares = S.request(me.getUrlHardwares()).then(items, function () { me.hardwares = null; return []; });
        }
        return Ext.Promise.all([
            me.hardwares,
            S.request(me.getUrlStaticEntries(), { ap_profile_id: profileId }).then(items, none),
            S.request(me.getUrlMultiWan()).then(items, none),
            S.request(me.getUrlSchedules()).then(items, none),
            S.request(me.getUrlExits(), { ap_profile_id: profileId, add_no_exit: true }).then(items, function () { return [{ id: 0, type: 'no_bridge', connects_with: [] }]; }),
            S.request(me.getUrlPasspoint()).then(items, none)
        ]).then(function (r) {
            return { hardwares: r[0], entries: r[1], mwan: r[2], schedules: r[3], exits: r[4], passpoint: r[5] };
        });
    },

    /**
     * The override of one of the profile's SSIDs on an AP: { entry_name, check, ssid, key,
     * show_key (the SSID has a key), vlan, show_vlan (its exit is a tagged bridge) }.
     */
    apOverride: function (apId, entryId) {
        return Rd.util.Session.request(this.getUrlOverrides(), { ap_id: apId || 0, ap_profile_entry_id: entryId }).then(function (r) {
            return r.data || {};
        });
    },

    /** Switches of an AP that the backend reads as on when present. */
    AP_CHECKS: ['enable_alerts', 'enable_overviews', 'enable_schedules', 'chk_no_controller'],

    /**
     * Add (no d.id) or edit an AP. d carries ap_profile_id (edit needs it; a different one would
     * move the AP, which the backend does not do right yet, so the form keeps the AP's own).
     */
    saveAp: function (d) {
        var me = this, p = {};
        Ext.Object.each(d, function (k, v) {
            if (me.AP_CHECKS.indexOf(k) !== -1) {
                if (v) { p[k] = 1; }
            } else if (v !== null && v !== undefined) {
                p[k] = v;
            }
        });
        return Rd.util.Session.request(d.id ? me.getUrlApEdit() : me.getUrlApAdd(), null, 'POST', p);
    },

    // ------------------------------------------------------------ SSIDs (entry points), as cMeshes has them for a mesh

    mesh: function () {
        return Rd.getApplication().getController('cMeshes');
    },

    /** The SSIDs of a profile: [{ id, name, encryption, frequency_band, hidden, apply_to_all, connected_to_exit, ... }]. */
    entries: function (profileId) {
        return Rd.util.Session.request(this.getUrlEntries(), { ap_profile_id: profileId }).then(function (r) {
            return r.items || [];
        });
    },

    entry: function (id) {
        return Rd.util.Session.request(this.getUrlEntryView(), { entry_id: id }).then(function (r) {
            return r.data || {};
        });
    },

    /** Add (no d.id) or edit an SSID; the switches as cMeshes.saveEntry sends them. */
    saveEntry: function (d) {
        var checks = this.mesh().ENTRY_CHECKS, out = {};
        Ext.Object.each(d, function (k, v) {
            if (checks.indexOf(k) !== -1) {
                if (v) { out[k] = k; }
            } else if (v !== null && v !== undefined) {
                out[k] = v;
            }
        });
        return Rd.util.Session.request(d.id ? this.getUrlEntryEdit() : this.getUrlEntryAdd(), null, 'POST', out);
    },

    deleteEntries: function (ids) {
        return Rd.util.Session.request(this.getUrlEntryDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    /** Encryptions, PPSK groups, Passpoint profiles and realms: the same lists as a mesh's. */
    entryLists: function () {
        return this.mesh().entryLists();
    },

    // ------------------------------------------------------------ Exit points

    /** The exit points of a profile (APs have no auto detect: it reads as on, so the list flags nothing). */
    exits: function (profileId) {
        return Rd.util.Session.request(this.getUrlExits(), { ap_profile_id: profileId }).then(function (r) {
            return (r.items || []).filter(function (e) { return e.id !== 0 && e.id !== '0'; }).map(function (e) {
                e.auto_detect = true;
                return e;
            });
        });
    },

    /** One exit point, flattened as the mesh drawer reads it (nat_config, realm_ids as numbers). */
    exit: function (id) {
        return Rd.util.Session.request(this.getUrlExitView(), { exit_id: id }).then(function (r) {
            var d = r.data || {};
            d.nat_config = d.nat_config || (d.rb_nat_config && d.rb_nat_config.nat_config) || 'auto';
            d.realm_ids = (d.realm_ids || []).map(Number);
            ['ap_profile_exit_captive_portal', 'ap_profile_exit_ap_profile_entries', 'ap_profile_exit_pppoe_server', 'rb_nat_config', 'realm_records'].forEach(function (k) { delete d[k]; });
            return d;
        });
    },

    exitDefaults: function () {
        return Rd.util.Session.request(this.getUrlExitDefaults()).then(function (r) {
            return r.data || {};
        }, function () { return {}; });
    },

    /** adminState: for a new exit, the AP admin state it is for (an SSID goes out one exit per state). */
    exitEntryPoints: function (profileId, exitId, adminState) {
        var p = { ap_profile_id: profileId };
        if (exitId) { p.exit_id = exitId; }
        if (adminState) { p.admin_state = adminState; }
        return Rd.util.Session.request(this.getUrlExitEntries(), p).then(function (r) {
            return r.items || [];
        });
    },

    EXIT_CHECKS: ['apply_firewall_profile', 'apply_sqm_profile', 'collect_network_stats', 'auto_dynamic_client', 'auto_login_page',
        'swap_octets', 'mac_auth', 'proxy_enable', 'dns_manual', 'uamanydns', 'dnsparanoia', 'softflowd_enabled', 'nat_ignore', 'connect_and_redirect'],

    saveExit: function (d) {
        var me = this, out = {};
        Ext.Object.each(d, function (k, v) {
            if (me.EXIT_CHECKS.indexOf(k) !== -1) {
                if (v) { out[k] = 1; }
            } else if (v !== null && v !== undefined) {
                out[k] = v;
            }
        });
        out.cloud_id = Rd.util.Session.cloudId;      // The backend reads it from the body here
        return Rd.util.Session.request(d.id ? me.getUrlExitEdit() : me.getUrlExitAdd(), null, 'POST', out);
    },

    deleteExits: function (ids) {
        return Rd.util.Session.request(this.getUrlExitDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    exitLists: function () {
        return this.mesh().exitLists();
    },

    exitUpstreams: function (profileId) {
        return Rd.util.Session.request(this.getUrlExitUpstream(), { ap_profile_id: profileId }).then(function (r) {
            return r.items || [];
        }, function () { return [{ id: 0, name: 'LAN (Ethernet0)' }]; });
    },

    // ------------------------------------------------------------ Common settings

    /** What every AP of a profile shares (ap-common-settings-view); numbers as numbers. */
    commonSettings: function (profileId) {
        return Rd.util.Session.request(this.getUrlCommonView(), { ap_profile_id: profileId }).then(function (r) {
            var d = r.data || {};
            Ext.Object.each(d, function (k, v) {
                if (typeof v === 'string' && /^-?\d+$/.test(v) && k.indexOf('port') === -1 && k !== 'password' && k !== 'vlan_list') { d[k] = parseInt(v, 10); }
            });
            return d;
        });
    },

    COMMON_CHECKS: ['gw_use_previous', 'gw_auto_reboot', 'enable_schedules', 'vlan_enable'],

    editCommonSettings: function (profileId, d) {
        var me = this, p = { ap_profile_id: profileId };
        Ext.Object.each(d, function (k, v) {
            if (me.COMMON_CHECKS.indexOf(k) !== -1) {
                if (v) { p[k] = 1; }
            } else if (v !== null && v !== undefined) {
                p[k] = v;
            }
        });
        return Rd.util.Session.request(me.getUrlCommonEdit(), null, 'POST', p);
    },

    /** Countries, time zones and schedules (the mesh's lists, without its LAN bridges). */
    commonSettingLists: function () {
        var M = this.mesh(), S = Rd.util.Session, none = function () { return []; };
        if (!M.countries) {
            M.countries = S.request(M.getUrlCountries()).then(function (r) { return r.items || []; }, function () { M.countries = null; return []; });
        }
        return Ext.Promise.all([
            M.countries,
            S.loadTimezones(),
            S.request(this.getUrlSchedules()).then(function (r) { return r.items || []; }, none)
        ]).then(function (r) {
            return { countries: r[0], timezones: r[1], schedules: r[2], bridges: [] };
        });
    }
});
