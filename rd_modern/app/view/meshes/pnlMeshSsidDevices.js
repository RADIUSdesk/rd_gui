/** Monitor › SSID ↔ Device: the devices of a mesh per SSID (Rd.view.meshes.pnlMeshDevices). */
Ext.define('Rd.view.meshes.pnlMeshSsidDevices', {
    extend  : 'Rd.view.meshes.pnlMeshDevices',
    xtype   : 'pnlMeshSsidDevices',
    config  : { by: 'ssid' }
});
