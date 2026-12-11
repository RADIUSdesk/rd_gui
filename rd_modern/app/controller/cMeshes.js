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
        urlMenu     : '/cake4/rd_cake/meshes/menu_for_grid.json'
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
        { id: 'general',      text: 'General',           icon: 'fa-cogs' },
        { id: 'entries',      text: 'Entry points',      icon: 'fa-sign-in-alt' },
        { id: 'settings',     text: 'Mesh settings',     icon: 'fa-network-wired' },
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

    /** Nodes and neighbour links of a mesh: { nodes: [{ data }], edges: [{ data }] }. */
    overview: function (meshId) {
        return Rd.util.Session.request(this.getUrlOverview(), { mesh_id: meshId }).then(function (r) {
            var it = r.items || {};
            return { nodes: it.nodes || [], edges: it.edges || [] };
        });
    }
});
