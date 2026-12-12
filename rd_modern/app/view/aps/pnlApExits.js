/**
 * Configure › Exit points of an AP profile (Classic's gridAccessPointExits): the mesh's Exit
 * points screen (Rd.view.meshes.pnlMeshExits) on the profile's exits. Tap one to edit it in
 * the exit drawer (Rd.view.aps.pnlApExit).
 */
Ext.define('Rd.view.aps.pnlApExits', {
    extend      : 'Rd.view.meshes.pnlMeshExits',
    xtype       : 'pnlApExits',

    requires    : [
        'Rd.view.meshes.pnlMeshExits',
        'Rd.view.aps.vcApExits',
        'Rd.view.aps.pnlApExit'
    ],

    config      : {
        apProfileId : null
    },

    controller  : 'vcApExits'
});
