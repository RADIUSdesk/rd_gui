/**
 * Monitor › Clients of an AP (Classic's pnlApViewLinkClients and pnlApViewEntries): the mesh's
 * SSID ↔ Device screen (Rd.view.meshes.pnlMeshDevices) on the AP's own report, with the same
 * device drawer; its alias, limit, block and firewall go to the AP's profile (or the cloud).
 */
Ext.define('Rd.view.aps.pnlApClients', {
    extend      : 'Rd.view.meshes.pnlMeshDevices',
    xtype       : 'pnlApClients',

    requires    : ['Rd.view.meshes.pnlMeshDevices', 'Rd.view.aps.vcApClients'],

    config      : { apId: null, by: 'ssid' },

    controller  : 'vcApClients',

    initialize: function () {
        this.callParent();
        this.down('[reference=title]').setHtml('<b>Clients</b>');
    }
});
