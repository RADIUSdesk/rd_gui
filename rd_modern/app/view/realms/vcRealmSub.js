/**
 * Base of the list view controllers of the pages under one realm (VLANs, PMKs; see
 * Rd.controller.cRealmSub): ties the list to the realm of the route (realm_id proxy param),
 * shows the realm in the heading with a crumb back, and adds the "Realms" back button.
 * Subclasses set PART_TITLE ('VLANs') and PART_SUB (the line under the heading).
 */
Ext.define('Rd.view.realms.vcRealmSub', {
    extend  : 'Rd.view.common.vcList',

    PART_TITLE  : '',
    PART_SUB    : '',

    onStoreCreated: function (store) {
        var r = this.api().realm;
        store.getProxy().setExtraParam('realm_id', r ? r.id : 0);
    },

    /** The route picked a realm (maybe another one than last time). */
    showRealm: function (realm) {
        var me = this, px = me.store.getProxy();
        if (px.getExtraParams().realm_id !== realm.id || me.shownCloud !== Rd.util.Session.cloudId) {
            me.shownCloud = Rd.util.Session.cloudId;
            px.setExtraParam('realm_id', realm.id);
            me.onClearSelection();
            me.store.removeAll();
            me.store.currentPage = 1;
            me.onRealmChange(realm);
            me.applyFilters();
        }
        me.lookup('head').setHtml(me.headHtml(me.store.getTotalCount() || 0));
        realm.loading.then(function () {
            if (me.destroyed || me.api().realm !== realm) { return; }
            if (realm.missing) {
                Rd.util.Ui.toast('This cloud has no realm ' + realm.id);
                me.redirectTo(Rd.getApplication().getController('cRealms').listHash(), { replace: true });
                return;
            }
            me.lookup('head').setHtml(me.headHtml(me.store.getTotalCount() || 0));
        });
    },

    /** Hook: another realm is shown (before its list loads). */
    onRealmChange: function (realm) {},

    /** The cloud changed: the route that did it shows the right realm (or Realms) next. */
    onCloudChange: function () {
        this.onClearSelection();
        this.loadActions();
    },

    /** The first load (init) waits for showRealm when there is no realm yet. */
    onBeforeLoad: function () {
        if (!this.store.getProxy().getExtraParams().realm_id) {
            return false;
        }
        return this.callParent(arguments);
    },

    /** "Realms" (back) is always there. */
    renderActions: function (rights) {
        if (rights) {
            var ids = ['back'].concat(rights.ids);
            rights = Ext.apply({}, { ids: ids, has: function (id) { return ids.indexOf(id) !== -1; } }, rights);
        }
        this.callParent([rights]);
    },

    headHtml: function (total) {
        var U = Rd.util.Ui, S = Rd.util.Session, r = this.api().realm || {};
        return '<div class="rd-crumb">' + U.esc(S.cloudName || '') + ' › <a href="#cloud/' + S.cloudId + '/realms">Realms</a>' +
            (r.name ? ' › <a href="#cloud/' + S.cloudId + '/realms/' + r.id + '">' + U.esc(r.name) + '</a>' : '') + '</div>' +
            '<h1>' + U.esc(this.PART_TITLE) + (r.name ? ' of ' + U.esc(r.name) : '') + '</h1><p>' + this.countHtml(total) +
            (this.PART_SUB ? ' · ' + this.PART_SUB : '') + '</p>';
    },

    onBack: function () {
        this.redirectTo(Rd.getApplication().getController('cRealms').listHash());
    }
});
