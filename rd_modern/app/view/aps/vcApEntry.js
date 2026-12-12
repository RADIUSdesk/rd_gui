/** SSID drawer of an AP profile (Rd.view.aps.pnlApEntry). */
Ext.define('Rd.view.aps.vcApEntry', {
    extend  : 'Rd.view.meshes.vcMeshEntry',
    alias   : 'controller.vcApEntry',

    requires: ['Rd.view.meshes.vcMeshEntry'],

    api: function () {
        return Rd.getApplication().getController('cApProfiles');
    },

    ID_PARAM: 'ap_profile_id',
    OF_TEXT : 'SSID of this AP profile',

    start: function (profileId, entryId, onSaved) {
        this.callParent([profileId, entryId, onSaved]);
        this.renderHead(entryId ? 'SSID' : 'New SSID');
        this.lookup('saveBtn').setText(entryId ? 'Save' : 'Add SSID');
    },

    fill: function (d) {
        this.callParent([d]);
        if (!this.entryId) { this.renderHead('New SSID'); }
    }
});
