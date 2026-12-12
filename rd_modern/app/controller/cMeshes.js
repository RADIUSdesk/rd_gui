/**
 * MESHdesk → Mesh networks: the list, and one mesh on its own page with a side menu
 * (Classic opens a mesh in a "View" tab and an "Edit" tab, each with its own menu; here both
 * menus are on one page). Routes plus every backend call the views make. Endpoints and
 * parameters are the ones the Classic GUI uses (rd/classic cMeshes, winMeshAdd,
 * pnlMeshViewNodes).
 *
 *   #meshes                                 Mesh networks of the current cloud
 *   #cloud/:cloudId/meshes                  Mesh networks of a given cloud
 *   #cloud/:cloudId/meshes/:meshId          one mesh, its Overview
 *   #cloud/:cloudId/meshes/:meshId/:part    one mesh, another screen of its menu
 *
 * How the backend keeps a mesh (MeshesController, MeshReportsController):
 *   - add takes name (and cloud_id from the extra params); the table fills in the SSID and
 *     BSSID of the mesh's backbone. The name must be unique in the cloud.
 *   - delete takes rows of { id } and also deletes the mesh's nodes, entry and exit points
 *     and settings (dependent tables).
 *   - index (filtered on id) gives one mesh with its node counts. mesh-reports/overview
 *     takes mesh_id and answers the nodes (colour: green up, orange down, blue never seen;
 *     shape square for a gateway) and their neighbour links (width from the metric, colour and alpha from how
 *     fresh the link is) in Cytoscape's element format.
 * Shared list plumbing (rights, routing helpers) is in Rd.controller.cList.
 */
Ext.define('Rd.controller.cMeshes', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mMesh',
        'Rd.store.sMeshes',
        'Rd.view.meshes.pnlMeshes',
        'Rd.view.meshes.pnlMeshAdd',
        'Rd.view.meshes.pnlMesh'
    ],

    SECTION     : 'meshes',
    PAGE_XTYPE  : 'pnlMeshes',
    DRAWER      : 'Rd.view.meshes.pnlMeshAdd',
    FALLBACK_IDS: ['reload', 'add', 'delete', 'view'],

    config  : {
        urlAdd      : '/cake4/rd_cake/meshes/add.json',
        urlDelete   : '/cake4/rd_cake/meshes/delete.json',
        urlIndex    : '/cake4/rd_cake/meshes/index.json',
        urlOverview : '/cake4/rd_cake/mesh-reports/overview.json',
        urlMenu     : '/cake4/rd_cake/meshes/menu_for_grid.json',
        urlSettingsView : '/cake4/rd_cake/meshes/mesh-settings-view.json',
        urlSettingsEdit : '/cake4/rd_cake/meshes/mesh-settings-edit.json',
        urlGeneralEdit  : '/cake4/rd_cake/meshes/mesh-general-edit.json',
        urlTree         : '/cake4/rd_cake/clouds/index.json',
        urlEntries      : '/cake4/rd_cake/meshes/mesh_entries_index.json',
        urlEntryView    : '/cake4/rd_cake/meshes/mesh-entry-view.json',
        urlEntryAdd     : '/cake4/rd_cake/meshes/mesh-entry-add.json',
        urlEntryEdit    : '/cake4/rd_cake/meshes/mesh-entry-edit.json',
        urlEntryDelete  : '/cake4/rd_cake/meshes/mesh_entry_delete.json',
        urlEncryptions  : '/cake4/rd_cake/meshes/encryption_options.json',
        urlPpskGroups   : '/cake4/rd_cake/private-psks/index-combo.json',
        urlPasspoint    : '/cake4/rd_cake/passpoint-profiles/index-combo.json',
        urlRealms       : '/cake4/rd_cake/realms/index-cloud.json',
        urlViewEntries  : '/cake4/rd_cake/mesh-reports/view_entries.json',
        urlViewNodes    : '/cake4/rd_cake/mesh-reports/view_nodes.json',
        urlViewNodeNodes: '/cake4/rd_cake/mesh-reports/view_node_nodes.json',
        urlNodeDetails  : '/cake4/rd_cake/mesh-reports/view_node_details.json',
        urlUsage        : '/cake4/rd_cake/wifi-charts/usage-for-ssid.json',
        urlMacAlias     : '/cake4/rd_cake/wifi-charts/edit-mac-alias.json',
        urlMacLimit     : '/cake4/rd_cake/wifi-charts/edit-mac-limit.json',
        urlMacBlock     : '/cake4/rd_cake/wifi-charts/edit-mac-block.json',
        urlMacFirewall  : '/cake4/rd_cake/wifi-charts/edit-mac-firewall.json',
        urlFirewall     : '/cake4/rd_cake/firewall-profiles/index-combo.json',
        urlRestart      : '/cake4/rd_cake/mesh-reports/restart_nodes.json',
        urlNodeActions  : '/cake4/rd_cake/node-actions/index.json',
        urlNodeActionAdd: '/cake4/rd_cake/node-actions/add.json',
        urlCommands     : '/cake4/rd_cake/predefined-commands/index-combo.json',
        urlNodeSetView  : '/cake4/rd_cake/meshes/node-common-settings-view.json',
        urlNodeSetEdit  : '/cake4/rd_cake/meshes/node-common-settings-edit.json',
        urlEthBridge    : '/cake4/rd_cake/meshes/mesh_exit_view_eth_br.json',
        urlCountries    : '/cake4/rd_cake/utilities/countries-index.json',
        urlSchedules    : '/cake4/rd_cake/schedules/index-combo.json',
        urlNodesIndex   : '/cake4/rd_cake/meshes/mesh-nodes-index.json',
        urlNodeView     : '/cake4/rd_cake/meshes/mesh-node-view.json',
        urlNodeAdd      : '/cake4/rd_cake/meshes/mesh-node-add.json',
        urlNodeEdit     : '/cake4/rd_cake/meshes/mesh-node-edit.json',
        urlNodeDelete   : '/cake4/rd_cake/meshes/mesh-node-delete.json',
        urlModelRadios  : '/cake4/rd_cake/meshes/advanced_settings_for_model.json',
        urlStaticEntries: '/cake4/rd_cake/meshes/static_entry_options.json',
        urlHardwares    : '/cake4/rd_cake/hardwares/meshes_list.json',
        urlMultiWan     : '/cake4/rd_cake/multi-wan-profiles/index-combo.json',
        urlMapPref      : '/cake4/rd_cake/meshes/map_pref_view.json',
        urlMapPrefEdit  : '/cake4/rd_cake/meshes/map_pref_edit.json',
        urlMapSave      : '/cake4/rd_cake/meshes/map_node_save.json',
        urlMapDelete    : '/cake4/rd_cake/meshes/map_node_delete.json',
        urlExits        : '/cake4/rd_cake/meshes/mesh_exits_index.json',
        urlExitView     : '/cake4/rd_cake/meshes/mesh_exit_view.json',
        urlExitAdd      : '/cake4/rd_cake/meshes/mesh-exit-add.json',
        urlExitEdit     : '/cake4/rd_cake/meshes/mesh-exit-edit.json',
        urlExitDelete   : '/cake4/rd_cake/meshes/mesh_exit_delete.json',
        urlExitDefaults : '/cake4/rd_cake/meshes/mesh-exit-add_defaults.json',
        urlExitEntries  : '/cake4/rd_cake/meshes/mesh_entry_points.json',
        urlExitUpstream : '/cake4/rd_cake/meshes/mesh_exit_upstream_list.json',
        urlSqm          : '/cake4/rd_cake/sqm-profiles/index-combo.json',
        urlOpenVpn      : '/cake4/rd_cake/openvpn-servers/index.json',
        urlAccel        : '/cake4/rd_cake/accel-profiles/index.json',
        urlLoginPages   : '/cake4/rd_cake/dynamic-details/index.json'
    },

    routes: {
        'meshes': {
            before  : 'beforeSecure',
            action  : 'onCurrentCloud'
        },
        'cloud/:cloudId/meshes': {
            before  : 'beforeSecure',
            action  : 'onList'
        },
        'cloud/:cloudId/meshes/:meshId': {
            before  : 'beforeSecure',
            action  : 'onMesh',
            conditions: {
                ':meshId': '([0-9]+)'
            }
        },
        'cloud/:cloudId/meshes/:meshId/:part': {
            before  : 'beforeSecure',
            action  : 'onMesh',
            conditions: {
                ':meshId': '([0-9]+)',
                ':part'  : '([a-z-]+)'
            }
        }
    },

    /** The screens of one mesh (the side menu of pnlMesh), in menu order. */
    PARTS: [
        { group: 'Monitor' },
        { id: 'overview',     text: 'Overview',          icon: 'fa-th-large', xtype: 'pnlMeshOverview' },
        { id: 'ssid-devices', text: 'SSID ↔ Device',     icon: 'fa-wifi', xtype: 'pnlMeshSsidDevices' },
        { id: 'node-devices', text: 'Node ↔ Device',     icon: 'fa-broadcast-tower', xtype: 'pnlMeshNodeDevices' },
        { id: 'node-nodes',   text: 'Node ↔ Nodes',      icon: 'fa-project-diagram', xtype: 'pnlMeshNodeNodes' },
        { id: 'node-details', text: 'Nodes',             icon: 'fa-sitemap', xtype: 'pnlMeshNodeDetails' },
        { id: 'map',          text: 'Map',               icon: 'fa-map-marked-alt', xtype: 'pnlMeshMap' },
        { group: 'Configure' },
        { id: 'general',      text: 'General',           icon: 'fa-cogs', xtype: 'pnlMeshGeneral' },
        { id: 'entries',      text: 'Entry points',      icon: 'fa-sign-in-alt', xtype: 'pnlMeshEntries' },
        { id: 'settings',     text: 'Mesh settings',     icon: 'fa-network-wired', xtype: 'pnlMeshSettings' },
        { id: 'exits',        text: 'Exit points',       icon: 'fa-sign-out-alt', xtype: 'pnlMeshExits' },
        { id: 'node-settings', text: 'Node settings',    icon: 'fa-tools', xtype: 'pnlMeshNodeSettings' },
        { id: 'nodes',        text: 'Nodes',             icon: 'fa-sitemap', xtype: 'pnlMeshNodes' }
    ],

    part: function (id) {
        return Ext.Array.findBy(this.PARTS, function (p) { return p.id === id; });
    },

    // ---------------------------------------------------------------- Routes

    /** One mesh on its own page (replaces the list in the card area). */
    onMesh: function (cloudId, meshId, part) {
        var me = this, S = Rd.util.Session, main = Rd.getApplication().getController('cMain'), page;
        if (!S.setCloud(cloudId)) {
            Rd.util.Ui.toast('That cloud is not available to you');
            me.redirectTo(me.SECTION, { replace: true });
            return;
        }
        part = part || 'overview';
        if (!me.part(part)) {
            me.redirectTo(me.meshHash(meshId), { replace: true });
            return;
        }
        Ext.ClassManager.get(me.DRAWER).hideIfOpen();
        ['pnlMeshEntry', 'pnlMeshExit', 'pnlMeshNode', 'pnlMeshDevice', 'pnlMeshNodeCmd'].forEach(function (c) {
            if (Rd.view.meshes[c]) { Rd.view.meshes[c].hideIfOpen(); }
        });
        page = main.showPage('pnlMesh', me.SECTION);
        page.getController().showMesh(parseInt(meshId, 10), part);
    },

    meshHash: function (meshId, part) {
        return this.listHash() + '/' + meshId + (part && part !== 'overview' ? '/' + part : '');
    },

    /** The list's rows open the mesh, not a drawer. */
    itemHash: function (id) {
        return this.meshHash(id);
    },

    // ---------------------------------------------------------------- API

    add: function (name) {
        return Rd.util.Session.request(this.getUrlAdd(), { name: name }, 'POST');
    },

    del: function (ids) {
        return Rd.util.Session.request(this.getUrlDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    /**
     * One mesh as the list has it (name, node counts, last contact, rights), or null when the
     * current cloud has no mesh with that id. Read through the list (filtered on the id), as
     * that is scoped to the cloud; meshes/view.json answers any mesh by id.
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

    /**
     * The mesh's settings (mesh-settings-view): the mesh_settings row, or the backend's
     * defaults when it has none yet, plus name, enable_alerts, enable_overviews, tag_path
     * (HTML: cloud, site and network of its group) and network_id.
     */
    settings: function (meshId) {
        return Rd.util.Session.request(this.getUrlSettingsView(), { mesh_id: meshId }).then(function (r) {
            return r.data || {};
        });
    },

    /**
     * General: name, enable_alerts, enable_overviews and network_id (Networks_<id>; only sent
     * when the group changes). The backend reads a check box as on unless it is left out or
     * 'null', so off is left out.
     */
    editGeneral: function (meshId, d) {
        var p = { mesh_id: meshId, name: d.name };
        if (d.enable_alerts) { p.enable_alerts = 'enable_alerts'; }
        if (d.enable_overviews) { p.enable_overviews = 'enable_overviews'; }
        if (d.network_id) { p.network_id = d.network_id; }
        return Rd.util.Session.request(this.getUrlGeneralEdit(), p, 'POST');
    },

    /** Mesh settings; the check boxes as editGeneral sends them. */
    SETTINGS_CHECKS: ['aggregated_ogms', 'ap_isolation', 'bonding', 'fragmentation', 'bridge_loop_avoidance', 'distributed_arp_table', 'encryption'],

    editSettings: function (meshId, d) {
        var p = { mesh_id: meshId };
        Ext.Object.each(d, function (k, v) {
            if (this.SETTINGS_CHECKS.indexOf(k) !== -1) {
                if (v) { p[k] = k; }
            } else if (v !== null && v !== undefined) {
                p[k] = v;
            }
        }, this);
        return Rd.util.Session.request(this.getUrlSettingsEdit(), p, 'POST');
    },

    /**
     * The networks of the current cloud, for a mesh's group: [{ id: 'Networks_<id>', name,
     * site }], read from the same tree Classic's group picker uses (sites, then their networks).
     */
    networks: function () {
        var me = this, S = Rd.util.Session;
        return S.request(me.getUrlTree(), { node: 'Clouds_' + S.cloudId }).then(function (r) {
            var sites = (r.items || []).filter(function (s) { return !s.leaf; });
            return Ext.Promise.all(sites.map(function (s) {
                return S.request(me.getUrlTree(), { node: s.id }).then(function (n) {
                    return (n.items || []).map(function (x) { return { id: x.id, name: x.name, site: s.name }; });
                });
            }));
        }).then(function (lists) {
            return [].concat.apply([], lists);
        });
    },

    /** The SSIDs (entry points) of a mesh: [{ id, name, encryption, frequency_band, hidden, ... }]. */
    entries: function (meshId) {
        return Rd.util.Session.request(this.getUrlEntries(), { mesh_id: meshId }).then(function (r) {
            return r.items || [];
        });
    },

    /** One entry point, with its schedule (when it has one) as the 30 minute slots Classic edits. */
    entry: function (id) {
        return Rd.util.Session.request(this.getUrlEntryView(), { entry_id: id }).then(function (r) {
            return r.data || {};
        });
    },

    /**
     * Add (no d.id) or edit an entry point. d holds the fields as the backend names them; the
     * check boxes are sent only when on (the backend treats any value as on).
     */
    ENTRY_CHECKS: ['hidden', 'isolate', 'apply_to_all', 'accounting', 'auto_nasid', 'chk_maxassoc', 'hotspot2_enable', 'ieee802r', 'ft_pskgenerate_local', 'chk_schedule'],

    saveEntry: function (d) {
        var me = this, out = {};
        Ext.Object.each(d, function (k, v) {
            if (me.ENTRY_CHECKS.indexOf(k) !== -1) {
                if (v) { out[k] = k; }
            } else if (v !== null && v !== undefined) {
                out[k] = v;
            }
        });
        return Rd.util.Session.request(d.id ? me.getUrlEntryEdit() : me.getUrlEntryAdd(), null, 'POST', out);
    },

    deleteEntries: function (ids) {
        return Rd.util.Session.request(this.getUrlEntryDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    /** The choices of the entry point form. Each list is loaded once per cloud. */
    entryLists: function () {
        var me = this, S = Rd.util.Session, key = S.cloudId, items = function (r) {
            return (r.items || []).filter(function (i) { return i.id !== 0 && i.id !== '0'; });
        };
        if (!me.lists || me.lists.cloud !== key) {
            me.lists = {
                cloud   : key,
                promise : Ext.Promise.all([
                    S.request(me.getUrlEncryptions()).then(items),
                    S.request(me.getUrlPpskGroups()).then(items, function () { return []; }),
                    S.request(me.getUrlPasspoint()).then(items, function () { return []; }),
                    S.request(me.getUrlRealms(), { all_option: false }).then(items, function () { return []; })
                ]).then(function (r) {
                    return { encryption: r[0], ppsk: r[1], passpoint: r[2], realms: r[3] };
                }, function (err) {
                    me.lists = null;
                    throw err;
                })
            };
        }
        return me.lists.promise;
    },

    /** Node settings of a mesh: the settings every node of it shares (Classic's pnlNodeCommonSettings). */
    nodeSettings: function (meshId) {
        return Rd.util.Session.request(this.getUrlNodeSetView(), { mesh_id: meshId }).then(function (r) {
            var d = r.data || {};
            // A mesh with no settings saved yet gets the server's defaults, numbers as strings
            Ext.Object.each(d, function (k, v) {
                if (typeof v === 'string' && /^-?\d+$/.test(v) && k.indexOf('port') === -1 && k !== 'password' && k !== 'client_key' && k !== 'vlan_list') { d[k] = parseInt(v, 10); }
            });
            return d;
        });
    },

    /** Switches the backend reads as on when present: sent as 1 when on, left out when off. */
    NODESET_CHECKS: ['eth_br_chk', 'gw_use_previous', 'gw_auto_reboot', 'enable_schedules', 'vlan_enable'],

    editNodeSettings: function (meshId, d) {
        var me = this, p = { mesh_id: meshId };
        Ext.Object.each(d, function (k, v) {
            if (me.NODESET_CHECKS.indexOf(k) !== -1) {
                if (v) { p[k] = 1; }
            } else if (v !== null && v !== undefined) {
                p[k] = v;
            }
        });
        return Rd.util.Session.request(me.getUrlNodeSetEdit(), null, 'POST', p);
    },

    /** The choices of the node settings form: countries, time zones, schedules and the exits a node can bridge its LAN to. */
    nodeSettingLists: function (meshId) {
        var S = Rd.util.Session, me = this, none = function () { return []; };
        if (!me.countries) {
            me.countries = S.request(me.getUrlCountries()).then(function (r) { return r.items || []; }, function () { me.countries = null; return []; });
        }
        return Ext.Promise.all([
            me.countries,
            S.loadTimezones(),
            S.request(me.getUrlSchedules()).then(function (r) { return r.items || []; }, none),
            S.request(me.getUrlEthBridge(), { mesh_id: meshId }).then(function (r) { return r.items || []; }, none)
        ]).then(function (r) {
            return { countries: r[0], timezones: r[1], schedules: r[2], bridges: r[3] };
        });
    },

    /** The nodes of a mesh as Configure › Nodes lists them: hardware, MAC, IP, SSIDs and the internet connection flags. */
    nodes: function (meshId) {
        return Rd.util.Session.request(this.getUrlNodesIndex(), { mesh_id: meshId, page: 1, start: 0, limit: 500 }).then(function (r) {
            return r.items || [];
        });
    },

    /** One node with its settings flattened (internet_connection, static_entries[], radioN_*, wbw_* ...). */
    node: function (id) {
        return Rd.util.Session.request(this.getUrlNodeView(), { node_id: id }).then(function (r) {
            var d = r.data || {};
            d.static_entries = (d['static_entries[]'] || []).map(Number);
            delete d['static_entries[]'];
            delete d.node_wifi_settings;
            delete d.node_connection_settings;
            return d;
        });
    },

    /** The radios of a model: radio_count and radioN_* (the node's own when nodeId is given, else the model's defaults). */
    modelRadios: function (model, nodeId) {
        var p = { model: model };
        if (nodeId) { p.node_id = nodeId; }
        return Rd.util.Session.request(this.getUrlModelRadios(), p).then(function (r) {
            return r.data || {};
        });
    },

    /** The choices of the node form: models, the SSIDs a node can add, multi-WAN profiles and schedules. */
    nodeLists: function (meshId) {
        var me = this, S = Rd.util.Session, none = function () { return []; };
        if (!me.hardwares) {
            me.hardwares = S.request(me.getUrlHardwares()).then(function (r) { return r.items || []; }, function () { me.hardwares = null; return []; });
        }
        return Ext.Promise.all([
            me.hardwares,
            S.request(me.getUrlStaticEntries(), { mesh_id: meshId }).then(function (r) { return r.items || []; }, none),
            S.request(me.getUrlMultiWan()).then(function (r) { return r.items || []; }, none),
            S.request(me.getUrlSchedules()).then(function (r) { return r.items || []; }, none)
        ]).then(function (r) {
            return { hardwares: r[0], entries: r[1], mwan: r[2], schedules: r[3] };
        });
    },

    /** Switches of a node that the backend reads as on when present. */
    NODE_CHECKS: ['enable_alerts', 'enable_overviews', 'enable_schedules', 'chk_no_controller'],

    /** Add (no d.id) or edit a node. d carries mesh_id (the backend moves the node when it differs). */
    saveNode: function (d) {
        var me = this, p = {};
        Ext.Object.each(d, function (k, v) {
            if (me.NODE_CHECKS.indexOf(k) !== -1) {
                if (v) { p[k] = 1; }
            } else if (v !== null && v !== undefined) {
                p[k] = v;
            }
        });
        return Rd.util.Session.request(d.id ? me.getUrlNodeEdit() : me.getUrlNodeAdd(), null, 'POST', p);
    },

    deleteNodes: function (ids) {
        return Rd.util.Session.request(this.getUrlNodeDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    /** The exit points of a mesh: [{ id, type, vlan, connects_with: [{ name }], firewall / SQM profile }]. */
    exits: function (meshId) {
        return Rd.util.Session.request(this.getUrlExits(), { mesh_id: meshId }).then(function (r) {
            return r.items || [];
        });
    },

    /** One exit point: its own fields, entry_points (ids; 0 is LAN), and its captive portal, NAT or PPPoE settings. */
    exit: function (id) {
        return Rd.util.Session.request(this.getUrlExitView(), { exit_id: id }).then(function (r) {
            return r.data || {};
        });
    },

    /** The captive portal defaults of the server (Classic's add window loads them). */
    exitDefaults: function () {
        return Rd.util.Session.request(this.getUrlExitDefaults()).then(function (r) {
            return r.data || {};
        }, function () { return {}; });
    },

    /**
     * What an exit point can connect with: the entry points no other exit uses yet (plus the
     * exit's own), LAN (id 0) and dynamic VLANs (negative ids). [{ id, name }]
     */
    exitEntryPoints: function (meshId, exitId) {
        var p = { mesh_id: meshId };
        if (exitId) { p.exit_id = exitId; }
        return Rd.util.Session.request(this.getUrlExitEntries(), p).then(function (r) {
            return r.items || [];
        });
    },

    /** Check boxes of an exit point: sent only when on (the backend reads any value as on). */
    EXIT_CHECKS: ['auto_detect', 'apply_firewall_profile', 'apply_sqm_profile', 'collect_network_stats', 'auto_dynamic_client', 'auto_login_page',
        'swap_octets', 'mac_auth', 'proxy_enable', 'dns_manual', 'uamanydns', 'dnsparanoia', 'softflowd_enabled', 'nat_ignore'],

    /** Add (no d.id) or edit an exit point; entry_points and realm_ids go as arrays (JSON), as Classic's form sends them. */
    saveExit: function (d) {
        var me = this, out = {};
        Ext.Object.each(d, function (k, v) {
            if (me.EXIT_CHECKS.indexOf(k) !== -1) {
                if (v) { out[k] = 1; }
            } else if (v !== null && v !== undefined) {
                out[k] = v;
            }
        });
        return Rd.util.Session.request(d.id ? me.getUrlExitEdit() : me.getUrlExitAdd(), null, 'POST', out);
    },

    deleteExits: function (ids) {
        return Rd.util.Session.request(this.getUrlExitDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    /** The choices of the exit point form (profiles, servers, login pages, realms); loaded once per cloud. */
    exitLists: function () {
        var me = this, S = Rd.util.Session, key = S.cloudId, items = function (r) {
            return (r.items || []).filter(function (i) { return i.id !== 0 && i.id !== '0'; }).map(function (i) { return { id: i.id, name: i.name }; });
        }, none = function () { return []; };
        if (!me.exitListCache || me.exitListCache.cloud !== key) {
            me.exitListCache = {
                cloud   : key,
                promise : Ext.Promise.all([
                    S.request(me.getUrlFirewall()).then(items, none),
                    S.request(me.getUrlSqm()).then(items, none),
                    S.request(me.getUrlOpenVpn()).then(items, none),
                    S.request(me.getUrlAccel()).then(items, none),
                    S.request(me.getUrlLoginPages()).then(items, none),
                    S.request(me.getUrlRealms(), { all_option: false }).then(items, none)
                ]).then(function (r) {
                    return { firewall: r[0], sqm: r[1], openvpn: r[2], accel: r[3], pages: r[4], realms: r[5] };
                })
            };
        }
        return me.exitListCache.promise;
    },

    /** Upstream interfaces for a captive portal: LAN (0) and the mesh's layer 3 VLAN exits. */
    exitUpstreams: function (meshId) {
        return Rd.util.Session.request(this.getUrlExitUpstream(), { mesh_id: meshId }).then(function (r) {
            return r.items || [];
        }, function () { return [{ id: 0, name: 'LAN (Ethernet0)' }]; });
    },

    // ------------------------------------------------------------ Monitor

    /**
     * Devices of a mesh seen in the span (hour, day, week): one row per device and SSID
     * (by 'ssid') or per device and node (by 'node'), with data, signal, latest rates and the
     * block / limit / firewall flags.
     */
    devices: function (meshId, by, span) {
        return Rd.util.Session.request(by === 'node' ? this.getUrlViewNodes() : this.getUrlViewEntries(), { mesh_id: meshId, timespan: span }).then(function (r) {
            return r.items || [];
        });
    },

    /** Links between the nodes in the span: one row per node and peer it heard. */
    nodeLinks: function (meshId, span) {
        return Rd.util.Session.request(this.getUrlViewNodeNodes(), { mesh_id: meshId, timespan: span }).then(function (r) {
            return r.items || [];
        });
    },

    /** Every node of a mesh with its system details, load, uptime history and last command. */
    nodeDetails: function (meshId) {
        return Rd.util.Session.request(this.getUrlNodeDetails(), { mesh_id: meshId }).then(function (r) {
            return (r.items || []).map(function (n) {
                delete n.node_actions;      // The whole command history of the node: the page asks for it per node
                delete n.node_systems;
                return n;
            });
        });
    },

    /**
     * Data use over the span (graph, totals, top ten; node_data by node; device_info for a MAC).
     * o: { by: 'ssid' | 'node', span, entryId, nodeId, mac }; -1 is every SSID / node.
     */
    usage: function (meshId, o) {
        var p = {
            type        : o.by === 'node' ? 'mesh_nodes' : 'mesh_entries',
            span        : o.span,
            mesh_id     : meshId,
            timezone_id : Rd.util.Session.timezoneId(),
            mac         : o.mac || false
        };
        if (o.by === 'node') {
            p.node_id = o.nodeId || -1;
        } else {
            p.mesh_entry_id = o.entryId || -1;
        }
        return Rd.util.Session.request(this.getUrlUsage(), p).then(function (r) {
            return r.data || {};
        });
    },

    /**
     * Alias, speed limit, block or firewall for one device (Classic's winMeshEditMac*).
     * what: alias | limit | block | firewall; d: the fields of that form (scope, remove_*, …).
     */
    macAction: function (meshId, what, mac, d) {
        var url = { alias: this.getUrlMacAlias(), limit: this.getUrlMacLimit(), block: this.getUrlMacBlock(), firewall: this.getUrlMacFirewall() }[what];
        return Rd.util.Session.request(url, null, 'POST', Ext.apply({ mesh_id: meshId, mac: mac, cloud_id: Rd.util.Session.cloudId }, d));
    },

    firewallProfiles: function () {
        return Rd.util.Session.request(this.getUrlFirewall()).then(function (r) {
            return (r.items || []).filter(function (i) { return i.id !== 0 && i.id !== '0'; });
        });
    },

    /**
     * Ask, then restart nodes (nodes: [{ id, name, reboot_flag, mesh_id }]); done() after.
     * restart_nodes flips the reboot flag, so a node that already waits to reboot (until its
     * next heartbeat) is left out: sending it again would call its restart off.
     */
    confirmRestart: function (nodes, done) {
        var me = this, U = Rd.util.Ui, M = Rd.view.meshes.MeshMonitor, todo = nodes.filter(function (n) { return !M.rebootPending(n); }),
            waiting = nodes.length - todo.length, names = todo.map(function (n) { return n.name; }), ids = todo.map(function (n) { return n.id; });
        if (!todo.length) {
            if (nodes.length) { U.toast(nodes.length === 1 ? nodes[0].name + ' already restarts at its next heartbeat' : 'These nodes already restart at their next heartbeat'); }
            return;
        }
        U.confirm('Restart', 'Restart ' + (todo.length <= 5 ? '<b>' + U.esc(names.join(', ')) + '</b>' : todo.length + ' nodes') + '? ' + (todo.length === 1 ? 'It goes' : 'They go') +
            ' offline for a minute or two, and so do the clients on ' + (todo.length === 1 ? 'it' : 'them') + '.' +
            (waiting ? '<br><br>' + waiting + (waiting === 1 ? ' other node already restarts' : ' other nodes already restart') + ' at the next heartbeat and ' + (waiting === 1 ? 'is' : 'are') + ' left as ' + (waiting === 1 ? 'it is' : 'they are') + '.' : ''), function (b) {
            if (b !== 'yes') { return; }
            me.restartNodes(todo[0].mesh_id, ids).then(function () {
                U.toast('Restart sent to ' + (todo.length <= 3 ? names.join(', ') : todo.length + ' nodes'));
                if (done) { done(); }
            }, function (err) {
                U.toast(U.errorText(err, 'Could not restart'));
                if (done) { done(); }
            });
        });
    },

    /** Restart nodes: sent to them straight away (MQTT) or with their next heartbeat. */
    restartNodes: function (meshId, ids) {
        return Rd.util.Session.request(this.getUrlRestart(), null, 'POST', { mesh_id: meshId, nodes: ids.map(function (id) { return { id: id }; }) });
    },

    /** The commands sent to a node, newest first. */
    nodeActions: function (nodeId, limit) {
        return Rd.util.Session.request(this.getUrlNodeActions(), {
            node_id : nodeId,
            page    : 1,
            start   : 0,
            limit   : limit || 25,
            sort    : Ext.encode([{ property: 'id', direction: 'DESC' }])
        }).then(function (r) {
            return { items: r.items || [], total: r.totalCount || 0 };
        });
    },

    /**
     * Queue a command on nodes. d: { action: execute | execute_and_reply | predefined_command,
     * command, predefined_command_id }. The backend takes the node ids as numbered keys.
     */
    runCommand: function (ids, d) {
        var body = Ext.apply({}, d);
        ids.forEach(function (id, i) { body[i] = id; });
        return Rd.util.Session.request(this.getUrlNodeActionAdd(), null, 'POST', body);
    },

    predefinedCommands: function () {
        return Rd.util.Session.request(this.getUrlCommands()).then(function (r) {
            return r.items || [];
        }, function () { return []; });
    },

    /** Nodes and neighbour links of a mesh: { nodes: [{ data }], edges: [{ data }] }. */
    /** The nodes of a mesh, light: [{ id, name, state: up | down | never }] (from the overview report). */
    meshNodes: function (meshId) {
        return this.overview(meshId).then(function (r) {
            return r.nodes.map(function (n) {
                var d = n.data || {};
                return { id: d.id, name: d.name || ('Node ' + d.id), state: d.color === 'green' ? 'up' : d.color === 'orange' ? 'down' : 'never' };
            });
        });
    },

    overview: function (meshId) {
        return Rd.util.Session.request(this.getUrlOverview(), { mesh_id: meshId }).then(function (r) {
            var it = r.items || {};
            return { nodes: it.nodes || [], edges: it.edges || [] };
        });
    }
});
