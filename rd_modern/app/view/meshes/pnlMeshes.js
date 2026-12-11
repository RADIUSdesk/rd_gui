/**
 * MESHdesk → Mesh networks (layout in Rd.view.common.pnlList). Tapping a row routes to
 * #cloud/:cloudId/meshes/:id, the mesh's own page (Rd.view.meshes.pnlMesh).
 */
Ext.define('Rd.view.meshes.pnlMeshes', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlMeshes',

    requires    : [
        'Rd.view.meshes.vcMeshes',
        'Rd.view.meshes.gridMeshes'
    ],

    controller          : 'vcMeshes',
    pageTitle           : 'Mesh networks',
    searchPlaceholder   : 'Search name',
    gridXtype           : 'gridMeshes'
});
