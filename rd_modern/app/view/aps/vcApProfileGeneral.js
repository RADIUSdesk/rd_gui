/** Configure › General of an AP profile (Rd.view.aps.pnlApProfileGeneral). */
Ext.define('Rd.view.aps.vcApProfileGeneral', {
    extend  : 'Rd.view.meshes.vcMeshForm',
    alias   : 'controller.vcApProfileGeneral',

    requires: [
        'Rd.view.meshes.vcMeshForm'
    ],

    SAVED_TEXT: 'Saved the profile',

    api: function () {
        return Rd.getApplication().getController('cApProfiles');
    },

    recordId: function () {
        return this.getView().getApProfileId();
    },

    load: function (id) {
        return this.api().settings(id);
    },

    values: function () {
        var v = this.callParent();
        v.name = String(v.name || '').trim();
        return v;
    },

    save: function (id, v) {
        return this.api().editGeneral(id, v);
    },

    afterSave: function () {
        this.refreshPage();
    }
});
