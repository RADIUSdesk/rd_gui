/** Configure › Exit points of an AP profile (Rd.view.aps.pnlApExits). */
Ext.define('Rd.view.aps.vcApExits', {
    extend  : 'Rd.view.meshes.vcMeshExits',
    alias   : 'controller.vcApExits',

    requires: ['Rd.view.meshes.vcMeshExits'],

    api: function () {
        return Rd.getApplication().getController('cApProfiles');
    },

    recordId: function () { return this.getView().getApProfileId(); },
    drawer: function () { return Rd.view.aps.pnlApExit; },
    EMPTY: 'An exit point is how the clients of the SSIDs get out: through the access point\'s LAN, NAT, a captive portal, a VLAN, OpenVPN or PPPoE.'
});
