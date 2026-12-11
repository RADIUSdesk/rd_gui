/** Every node of every mesh in the cloud: a page under Mesh networks (layout in Rd.view.common.pnlList). */
Ext.define('Rd.view.meshes.pnlMeshNodeList', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlMeshNodeList',

    requires    : [
        'Rd.view.meshes.vcMeshNodeList',
        'Rd.view.meshes.gridMeshNodeList',
        'Rd.view.meshes.gridMeshes',
        'Rd.view.meshes.pnlMeshNodes',
        'Rd.view.meshes.pnlMeshNode'
    ],

    controller          : 'vcMeshNodeList',
    pageTitle           : 'Mesh nodes',
    searchPlaceholder   : 'Search node name',
    gridXtype           : 'gridMeshNodeList'
});
