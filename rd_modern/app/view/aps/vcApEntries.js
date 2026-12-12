/** Configure › SSIDs of an AP profile (Rd.view.aps.pnlApEntries). */
Ext.define('Rd.view.aps.vcApEntries', {
    extend  : 'Rd.view.meshes.vcMeshEntries',
    alias   : 'controller.vcApEntries',

    requires: ['Rd.view.meshes.vcMeshEntries'],

    api: function () {
        return Rd.getApplication().getController('cApProfiles');
    },

    recordId: function () { return this.getView().getApProfileId(); },
    drawer: function () { return Rd.view.aps.pnlApEntry; },
    TXT: {
        title   : 'SSIDs',
        none    : 'No SSIDs yet',
        empty   : 'The SSIDs the access points of this profile broadcast. Add one, then connect it to an exit point to give its clients a way out.',
        some    : ['Some APs', 'Only on the access points that pick it in their own settings'],
        deleted : 'Access points stop broadcasting it from the next time they fetch their configuration.'
    }
});
