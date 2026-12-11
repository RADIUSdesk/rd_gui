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
        urlRealms       : '/cake4/rd_cake/realms/index-cloud.json'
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
        { id: 'ssid-devices', text: 'SSID ↔ Device',     icon: 'fa-wifi' },
        { id: 'node-devices', text: 'Node ↔ Device',     icon: 'fa-broadcast-tower' },
        { id: 'node-nodes',   text: 'Node ↔ Nodes',      icon: 'fa-project-diagram' },
        { id: 'node-details', text: 'Nodes',             icon: 'fa-sitemap' },
        { id: 'map',          text: 'Map',               icon: 'fa-map-marked-alt' },
        { group: 'Configure' },
        { id: 'general',      text: 'General',           icon: 'fa-cogs', xtype: 'pnlMeshGeneral' },
        { id: 'entries',      text: 'Entry points',      icon: 'fa-sign-in-alt', xtype: 'pnlMeshEntries' },
        { id: 'settings',     text: 'Mesh settings',     icon: 'fa-network-wired', xtype: 'pnlMeshSettings' },
        { id: 'exits',        text: 'Exit points',       icon: 'fa-sign-out-alt' },
        { id: 'node-settings', text: 'Node settings',    icon: 'fa-tools' },
        { id: 'nodes',        text: 'Nodes',             icon: 'fa-sitemap' }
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
        if (Rd.view.meshes.pnlMeshEntry) { Rd.view.meshes.pnlMeshEntry.hideIfOpen(); }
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

    /** Nodes and neighbour links of a mesh: { nodes: [{ data }], edges: [{ data }] }. */
    overview: function (meshId) {
        return Rd.util.Session.request(this.getUrlOverview(), { mesh_id: meshId }).then(function (r) {
            var it = r.items || {};
            return { nodes: it.nodes || [], edges: it.edges || [] };
        });
    }
});
