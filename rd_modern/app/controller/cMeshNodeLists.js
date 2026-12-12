/**
 * MESHdesk → every node of every mesh (Classic's "Nodes" tab next to the meshes):
 * #cloud/:cloudId/meshes/nodes, a page under Mesh networks. A node opens in the same drawer
 * as on its mesh's Nodes screen. node-lists has no menu-for-grid: the actions are fixed.
 */
Ext.define('Rd.controller.cMeshNodeLists', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mMeshNodeList',
        'Rd.store.sMeshNodeLists',
        'Rd.view.meshes.pnlMeshNodeList'
    ],

    SECTION     : 'meshes/nodes',
    NAV_ID      : 'meshes',
    PAGE_XTYPE  : 'pnlMeshNodeList',
    DRAWER      : 'Rd.view.meshes.pnlMeshNode',

    routes: {
        'cloud/:cloudId/meshes/nodes': {
            before  : 'beforeSecure',
            action  : 'onList'
        }
    },

    loadMenu: function () {
        return Ext.Promise.resolve(this.makeRights(['reload', 'view', 'mesh', 'restart', 'delete'], false));
    }
});
