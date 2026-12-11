/** Configure › Mesh settings (Rd.view.meshes.pnlMeshSettings). */
Ext.define('Rd.view.meshes.vcMeshSettings', {
    extend  : 'Rd.view.meshes.vcMeshForm',
    alias   : 'controller.vcMeshSettings',

    SAVED_TEXT: 'Saved the mesh settings',

    load: function (meshId) {
        return this.api().settings(meshId);
    },

    afterFill: function (d) {
        this.lookup('connectivity').setValue(d.connectivity === 'IBSS' ? 'IBSS' : 'mesh_point');
        this.lookup('routing_algo').setValue(d.routing_algo === 'BATMAN_IV' ? 'BATMAN_IV' : 'BATMAN_V');
    },

    /** Encryption only for 802.11s (as in Classic), the key only with encryption on. */
    sync: function () {
        var me = this, mp = me.lookup('connectivity').getValue() !== 'IBSS', enc = mp && me.lookup('encryption').getValue(),
            key = me.field('encryption_key'), v4 = me.lookup('routing_algo').getValue() === 'BATMAN_IV';
        me.lookup('encRow').setHidden(!mp);
        me.lookup('encryption').setDisabled(!mp);
        me.lookup('keyBox').setHidden(!enc);
        if (key.getDisabled() === !!enc) {
            key.setDisabled(!enc);
            key.setError(null);         // Not "required" before the key is typed
        }
        me.lookup('conHint').setHtml(mp ? '802.11s: the standard mesh mode, with optional encryption.' : 'Ad-hoc (IBSS): for older radios that do not do 802.11s. No encryption.');
        me.lookup('algoHint').setHtml(v4 ? 'BATMAN IV rates links by packet loss (TQ).' : 'BATMAN V rates links by their throughput. Every node needs the same algorithm.');
    },

    markDirty: function () {
        this.callParent();
        if (!this.filling) { this.sync(); }
    },

    values: function () {
        var v = this.callParent();
        v.connectivity = this.lookup('connectivity').getValue();
        v.routing_algo = this.lookup('routing_algo').getValue();
        if (v.connectivity === 'IBSS') { v.encryption = false; }
        if (!v.encryption) { delete v.encryption_key; }
        return v;
    },

    save: function (meshId, v) {
        return this.api().editSettings(meshId, v);
    }
});
