/**
 * MESHdesk → Unknown nodes: devices that asked for a config but are in no mesh (or AP
 * profile). #cloud/:cloudId/meshes/unknown, a page under Mesh networks.
 *   - Add to mesh: pick a mesh, then the node drawer with the MAC filled in. Adding the node
 *     removes it from the unknown list (mesh-node-add deletes unknown_nodes with that MAC).
 *   - Redirect: the device is sent to another server the next time it asks
 *     (nodes/redirect_unknown, new_server + new_server_protocol).
 *   - Delete: forgets it; it comes back when it asks again.
 */
Ext.define('Rd.controller.cUnknownNodes', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mUnknownNode',
        'Rd.store.sUnknownNodes',
        'Rd.view.meshes.pnlUnknownNodes'
    ],

    SECTION     : 'meshes/unknown',
    NAV_ID      : 'meshes',
    PAGE_XTYPE  : 'pnlUnknownNodes',
    DRAWER      : null,
    FALLBACK_IDS: ['reload', 'attachMesh', 'delete', 'redirect'],

    config  : {
        urlMenu     : '/cake4/rd_cake/unknown-nodes/menu-for-grid.json',
        urlDelete   : '/cake4/rd_cake/unknown-nodes/delete.json',
        urlRedirect : '/cake4/rd_cake/nodes/redirect_unknown.json',
        urlMeshes   : '/cake4/rd_cake/meshes/index.json',
        urlProfiles : '/cake4/rd_cake/ap-profiles/index.json'
    },

    routes: {
        'cloud/:cloudId/meshes/unknown': {
            before  : 'beforeSecure',
            action  : 'onList'
        }
    },

    del: function (ids) {
        return Rd.util.Session.request(this.getUrlDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    redirect: function (id, server, proto) {
        return Rd.util.Session.request(this.getUrlRedirect(), null, 'POST', { id: id, new_server: server, new_server_protocol: proto });
    },

    /** The meshes of the current cloud, for Add to mesh. */
    meshes: function () {
        return Rd.util.Session.request(this.getUrlMeshes(), { page: 1, start: 0, limit: 500, sort: 'name', dir: 'ASC' }).then(function (r) {
            return (r.items || []).map(function (m) { return { id: m.id, name: m.name, nodes: m.node_count || 0 }; });
        });
    },

    /** The cloud's AP profiles for Add to AP profile: { id, name, aps }. */
    apProfiles: function () {
        return Rd.util.Session.request(this.getUrlProfiles(), { page: 1, start: 0, limit: 500, sort: 'name', dir: 'ASC' }).then(function (r) {
            return (r.items || []).map(function (m) { return { id: m.id, name: m.name, nodes: m.ap_count || 0 }; });
        });
    }
});
