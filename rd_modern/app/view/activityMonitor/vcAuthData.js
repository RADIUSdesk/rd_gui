/**
 * Authentication data list. Shared list behaviour is in Rd.view.common.vcList; this adds the
 * Reply and Realm filters, the way back to the sessions, and a heading under the Activity monitor.
 */
Ext.define('Rd.view.activityMonitor.vcAuthData', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcAuthData',

    requires: [
        'Rd.store.sRadpostauths'
    ],

    STORE       : 'Rd.store.sRadpostauths',
    API         : 'cAuthData',
    COLS_KEY    : 'rd-authdata-columns-v1',
    NOUN        : ['request', 'requests'],
    TITLE       : 'Authentication data',
    LABEL_FIELD : 'username',
    SEARCH_FIELD: 'username',

    ACTIONS: {
        back        : { place: 'head', text: 'Sessions',   icon: 'fa-arrow-left', fn: 'onBack', cls: 'ghost' },
        csv         : { place: 'head', text: 'Export CSV', icon: 'fa-download',   fn: 'onExport' }
    },

    /** "Sessions" (back to the Activity monitor) is always there. */
    renderActions: function (rights) {
        if (rights) {
            var ids = ['back'].concat(rights.ids);
            rights = Ext.apply({}, { ids: ids, has: function (id) { return ids.indexOf(id) !== -1; } }, rights);
        }
        this.callParent([rights]);
    },

    headHtml: function (total) {
        var U = Rd.util.Ui, S = Rd.util.Session;
        return '<div class="rd-crumb">' + U.esc(S.cloudName || '') + ' › <a href="#cloud/' + S.cloudId + '/activity">Activity monitor</a></div>' +
            '<h1>' + U.esc(this.TITLE) + '</h1><p>' + this.countHtml(total) + '</p>';
    },

    toolbarFilters: function () {
        var me = this, f = [], realm = me.selValue('fRealm'), reply = me.selValue('fReply');
        if (realm) {
            f.push({ id: 'realm', property: 'realm', operator: 'like', value: realm });
        }
        if (reply) {
            f.push({ id: 'reply', property: 'reply', operator: 'like', value: reply });
        }
        return f;
    },

    clearToolbar: function () {
        this.lookup('fRealm').setValue('');
        this.lookup('fReply').setValue('');
    },

    fillLookups: function (lk) {
        this.fillRealmSelect(this.lookup('fRealm'), lk.realms);
    },

    onCloudReset: function () {
        this.lookup('fRealm').setValue('');
    },

    /** Nothing to open for a request. */
    onRowTap: Ext.emptyFn,

    onBack: function () {
        this.redirectTo(Rd.getApplication().getController('cActivityMonitor').listHash());
    }
});
