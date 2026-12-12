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

    fill: function (d) {
        var seg = this.lookup('adminState');
        this.filling = true;
        seg.setValue(d.admin_state === 'suspended' || d.admin_state === 'inactive' ? d.admin_state : 'active');
        seg.setDisabled(!!this.exitId);
        this.callParent([d]);
        this.renderAdminHint();
    },

    renderAdminHint: function () {
        var v = this.lookup('adminState').getValue();
        this.lookup('adminHint').setHtml((v === 'active' ? 'The usual way out.' : 'Used instead of the active exit by access points that are ' +
            (v === 'suspended' ? 'suspended' : 'deactivated') + ' (for example a portal that says the service is suspended).') +
            (this.exitId ? ' Fixed once the exit point is added.' : ' An SSID can go out one exit point per state.'));
    },

    /** A new exit for another admin state: the SSIDs it can serve are those without an exit for that state. */
    onAdminState: function (seg, v) {
        var me = this;
        if (me.filling || me.exitId || !me.loaded) { return; }
        me.renderAdminHint();
        me.api().exitEntryPoints(me.meshId, null, v).then(function (list) {
            if (me.destroyed) { return; }
            me.entries = list;
            me.picked.serves = me.picked.serves.filter(function (id) { return list.some(function (e) { return e.id === id; }); });
            me.renderPicks();
            me.onFieldChange();
        });
    },

    values: function () {
        var out = this.callParent();
        out.admin_state = this.lookup('adminState').getValue() || 'active';
        return out;
    },

    renderPicks: function () {
        this.callParent();
        this.lookup('serves').setHtml(this.lookup('serves').getHtml().replace('The SSIDs (and the LAN ports of the nodes)', 'The SSIDs (and the LAN port of the access points)'));
    }
});
