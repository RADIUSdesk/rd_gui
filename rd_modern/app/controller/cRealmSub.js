/**
 * Base of the pages that show one thing of one realm (VLANs, PMKs), under Realms:
 * #cloud/:cloudId/realms/:realmId/<PART>. Keeps the realm of the route (looked up through
 * cRealms.view, so the page can name it) and the routing helpers; the page controllers add
 * their routes and backend calls. Their list view controllers extend
 * Rd.view.realms.vcRealmSub.
 */
Ext.define('Rd.controller.cRealmSub', {
    extend  : 'Rd.controller.cList',

    SECTION     : 'realms',
    NAV_ID      : 'realms',
    PART        : null,     // 'vlans', 'pmks'

    /** The realm being shown: { id, name } (name null until known). */
    realm: null,

    setRealm: function (id) {
        var me = this, same;
        id = parseInt(id, 10);
        same = me.realm && me.realm.id === id && me.realm.cloudId === Rd.util.Session.cloudId;
        // Looked up on every visit (it may have been renamed or deleted since); the name
        // shown last time stays up meanwhile
        me.realm = { id: id, name: same ? me.realm.name : null, cloudId: Rd.util.Session.cloudId };
        me.realm.loading = Rd.getApplication().getController('cRealms').view(id).then(function (d) {
            if (me.realm && me.realm.id === id) {
                me.realm.name = d ? d.name : null;
                me.realm.missing = !d;
            }
            return d;
        }, function () { return null; });
    },

    showRealm: function (cloudId, realmId) {
        var page;
        if (!Rd.util.Session.setCloud(cloudId)) {
            Rd.util.Ui.toast('That cloud is not available to you');
            this.redirectTo('realms', { replace: true });
            return null;
        }
        this.setRealm(realmId);
        page = this.showList(cloudId);
        if (page) {
            page.getController().showRealm(this.realm);
        }
        return page;
    },

    onPart: function (cloudId, realmId) {
        if (this.showRealm(cloudId, realmId)) {
            if (this.DRAWER) { Ext.ClassManager.get(this.DRAWER).hideIfOpen(); }
        }
    },

    listHash: function (realmId) {
        return 'cloud/' + Rd.util.Session.cloudId + '/realms/' + (realmId || (this.realm && this.realm.id)) + '/' + this.PART;
    }
});
