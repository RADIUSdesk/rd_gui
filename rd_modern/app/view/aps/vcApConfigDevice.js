/** Configure › Device of one access point (Rd.view.aps.pnlApConfigDevice). */
Ext.define('Rd.view.aps.vcApConfigDevice', {
    extend  : 'Rd.view.aps.vcApDevices',
    alias   : 'controller.vcApConfigDevice',

    requires: ['Rd.view.aps.vcApDevices'],

    profileId: function () {
        return this.profile;
    },

    /** The AP's profile first (aps/index is cloud-scoped), then the profile's list down to this AP. */
    reload: function () {
        var me = this, U = Rd.util.Ui, apId = me.getView().getApId(), first = me.profile === undefined;
        Rd.getApplication().getController('cAps').summary(apId).then(function (a) {
            if (me.destroyed) { return; }
            if (!a) { throw new Error('This access point is not in this cloud'); }
            me.profile = a.ap_profile_id;
            me.only = apId;
            me.callParentReload();
            if (first) { me.onEdit(apId); }
        }).then(null, function (err) {
            if (me.destroyed) { return; }
            me.lookup('list').setHtml('<div class="rd-placeholder"><p class="rd-err">' + U.esc(U.errorText(err, 'Could not load the access point')) + '</p></div>');
        });
    },

    callParentReload: function () {
        Rd.view.aps.vcApDevices.prototype.reload.call(this);
    },

    /** One access point: no boxes, its admin state bar always shows. */
    PICKS: false,

    render: function () {
        var me = this;
        if (me.items) { me.items = me.items.filter(function (n) { return n.id === me.only; }); }
        me.picks = [me.only];
        me.lookup('adminClear').hide();
        me.callParent();
        me.lookup('title').setHtml('<b>Device</b> <span class="rd-muted">Tap it to change its settings</span>');
    },

    saved: function () {
        this.reload();
        this.refreshPage();
    },

    /** Deleted: back to its profile's page. */
    onDelete: function (id) {
        var me = this, U = Rd.util.Ui, n = me.find(id), profile = me.profile;
        if (!n) { return; }
        U.confirm('Delete access point', 'Delete <b>' + U.esc(n.name) + '</b> (' + U.esc(n.mac) + ')? Its settings and history go too. ' +
            'If it is still running, it shows up as an unknown node the next time it contacts the server.', function (btn) {
            if (btn !== 'yes') { return; }
            Rd.getApplication().getController('cAps').del([id]).then(function () {
                U.toast('Deleted ' + n.name);
                me.redirectTo(Rd.getApplication().getController('cApProfiles').pageHash(profile, 'devices'));
            }, function (err) {
                U.toast(U.errorText(err, 'Could not delete the access point'));
            });
        });
    }
});
