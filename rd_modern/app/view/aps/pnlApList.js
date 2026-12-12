/** Every access point of every AP profile in the cloud: a page under AP profiles (layout in Rd.view.common.pnlList). */
Ext.define('Rd.view.aps.pnlApList', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlApList',

    requires    : [
        'Rd.view.aps.vcApList',
        'Rd.view.aps.gridApList',
        'Rd.view.meshes.gridMeshes',
        'Rd.view.meshes.gridMeshNodeList',
        'Rd.view.meshes.pnlMeshNodes',
        'Rd.view.meshes.pnlMeshNodeCmd',
        'Rd.view.aps.pnlApCommands',
        'Rd.view.aps.pnlApImport',
        'Rd.view.aps.pnlApDevice'
    ],

    controller          : 'vcApList',
    pageTitle           : 'Access points',
    searchPlaceholder   : 'Search AP name',
    gridXtype           : 'gridApList'
});
