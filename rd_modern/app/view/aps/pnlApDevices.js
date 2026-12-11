/**
 * Configure › Devices of an AP profile (Classic's gridAccessPointAps): the profile's access
 * points with their model, MAC, SSIDs and how they get online. Tap one to edit it in the AP
 * drawer (Rd.view.aps.pnlApDevice); add or delete access points here. Its page in Monitor is
 * one tap further, on the AP page.
 */
Ext.define('Rd.view.aps.pnlApDevices', {
    extend      : 'Rd.view.meshes.pnlMeshNodes',
    xtype       : 'pnlApDevices',

    requires    : [
        'Rd.view.meshes.pnlMeshNodes',
        'Rd.view.aps.vcApDevices',
        'Rd.view.aps.pnlApDevice'
    ],

    config      : {
        apProfileId : null
    },

    controller  : 'vcApDevices',

    initialize: function () {
        this.callParent();
        this.down('[reference=title]').setHtml('<b>Access points</b>');
        this.down('button[text=Add node]').setText('Add access point');
    }
});
