/**
 * Configure › SSIDs of an AP profile (Classic's gridAccessPointEntries): the mesh's Entry
 * points screen (Rd.view.meshes.pnlMeshEntries) on the profile's SSIDs. Tap one to edit it in
 * the SSID drawer (Rd.view.aps.pnlApEntry).
 */
Ext.define('Rd.view.aps.pnlApEntries', {
    extend      : 'Rd.view.meshes.pnlMeshEntries',
    xtype       : 'pnlApEntries',

    requires    : [
        'Rd.view.meshes.pnlMeshEntries',
        'Rd.view.aps.vcApEntries',
        'Rd.view.aps.pnlApEntry'
    ],

    config      : {
        apProfileId : null
    },

    controller  : 'vcApEntries',

    initialize: function () {
        this.callParent();
        this.down('button[text=New entry point]').setText('Add SSID');
    }
});
