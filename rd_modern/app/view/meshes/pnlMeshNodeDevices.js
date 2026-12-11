/** Monitor › Node ↔ Device: the devices of a mesh per node (Rd.view.meshes.pnlMeshDevices). */
Ext.define('Rd.view.meshes.pnlMeshNodeDevices', {
    extend  : 'Rd.view.meshes.pnlMeshDevices',
    xtype   : 'pnlMeshNodeDevices',
    config  : { by: 'node' }
});
