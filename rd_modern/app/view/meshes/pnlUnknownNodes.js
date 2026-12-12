/** Unknown nodes: devices that asked for a config but are in no mesh. A page under Mesh networks (layout in Rd.view.common.pnlList). */
Ext.define('Rd.view.meshes.pnlUnknownNodes', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlUnknownNodes',

    requires    : [
        'Rd.view.meshes.vcUnknownNodes',
        'Rd.view.meshes.gridUnknownNodes',
        'Rd.view.meshes.pnlMeshNodes',
        'Rd.view.meshes.pnlMeshNode',
        'Rd.view.aps.pnlApDevice'
    ],

    controller          : 'vcUnknownNodes',
    pageTitle           : 'Unknown nodes',
    searchPlaceholder   : 'Search MAC address',
    gridXtype           : 'gridUnknownNodes'
});
