/** Exit point drawer of an AP profile (Rd.view.aps.pnlApExit). */
Ext.define('Rd.view.aps.vcApExit', {
    extend  : 'Rd.view.meshes.vcMeshExit',
    alias   : 'controller.vcApExit',

    requires: ['Rd.view.meshes.vcMeshExit'],

    api: function () {
        return Rd.getApplication().getController('cApProfiles');
    },

    ID_PARAM: 'ap_profile_id',
    UPSTREAM: 'ap_profile_exit_upstream_id',
    OF_TEXT : 'Exit point of this AP profile',

    /** A new exit point starts as a mesh's does, plus the AP's own fields. */
    start: function (profileId, exitId, onSaved) {
        if (!this.hasOwnProperty('DEFAULTS')) {
            this.DEFAULTS = Ext.apply({ ap_profile_exit_upstream_id: 0, connect_and_redirect: false, connect_and_redirect_url: '' }, this.superclass.DEFAULTS);
            delete this.DEFAULTS.mesh_exit_upstream_id;
            delete this.DEFAULTS.auto_detect;
        }
        this.callParent([profileId, exitId, onSaved]);
    },

    sync: function () {
        var me = this, cp = me.type === 'captive_portal', f = me.field('connect_and_redirect');
        me.callParent();
        me.box('redirectBox', cp && f && f.getValue());
        me.show(me.lookup('nasid'), false);         // APs have no NAS ID of their own here (the dynamic client makes one)
        me.show(me.field('name'), false);           // nor a name (the portal's table would check one)
    },

    renderPicks: function () {
        this.callParent();
        this.lookup('serves').setHtml(this.lookup('serves').getHtml().replace('The SSIDs (and the LAN ports of the nodes)', 'The SSIDs (and the LAN port of the access points)'));
    }
});
