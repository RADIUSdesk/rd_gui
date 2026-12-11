/**
 * AP profiles list. Shared list behaviour is in Rd.view.common.vcList; this adds New profile,
 * Open (Classic's Edit) and Delete, and the way to every AP and to Unknown nodes (where a
 * device that asked for a config is added to a profile). A row tap opens the profile's own
 * page. Classic's Blocked devices is still Classic only.
 */
Ext.define('Rd.view.aps.vcApProfiles', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcApProfiles',

    requires: [
        'Rd.store.sApProfiles'
    ],

    STORE       : 'Rd.store.sApProfiles',
    API         : 'cApProfiles',
    COLS_KEY    : 'rd-ap-profiles-columns-v1',
    NOUN        : ['profile', 'profiles'],
    TITLE       : 'AP profiles',
    LABEL_FIELD : 'name',
    SEARCH_FIELD: 'name',

    ACTIONS: {
        aps     : { place: 'head', text: 'All APs', icon: 'fa-microchip', fn: 'onAps' },
        unknown : { place: 'head', text: 'Unknown nodes', icon: 'fa-question-circle', fn: 'onUnknown' },
        add     : { place: 'head', text: 'New profile', icon: 'fa-plus', fn: 'onAdd', cls: 'primary' },
        edit    : { place: 'bulk', text: 'Open',     icon: 'fa-search', fn: 'onOpen', single: true },
        ban     : { place: 'head', text: 'Blocked devices', icon: 'fa-ban', todo: true },
        totals  : { skip: true },
        'delete': { place: 'bulk', text: 'Delete',   icon: 'fa-trash',  fn: 'onBulkDelete', cls: 'danger' }
    },

    /** Back on the list (from a profile's or an AP's page, where names and counts may have changed): reload. */
    init: function () {
        var me = this;
        me.callParent();
        me.getView().on('activate', function () {
            if (me.store.isLoaded() && !me.store.isLoading()) { me.store.load(); }
        });
    },

    headHtml: function (total) {
        var U = Rd.util.Ui;
        return '<div class="rd-crumb">' + U.esc(Rd.util.Session.cloudName || '') + '</div><h1>' + U.esc(this.TITLE) + '</h1>' +
            '<p>' + this.countHtml(total) + ' · APdesk profiles and their access points</p>';
    },

    /** All APs and Unknown nodes are always there (pages of their own, as Classic's tabs). */
    renderActions: function (rights) {
        if (rights) {
            var ids = ['aps', 'unknown'].concat(rights.ids);
            rights = Ext.apply({}, { ids: ids, has: function (id) { return ids.indexOf(id) !== -1; } }, rights);
        }
        this.callParent([rights]);
    },

    onAps: function () {
        this.redirectTo(Rd.getApplication().getController('cAps').listHash());
    },

    onUnknown: function () {
        this.redirectTo(Rd.getApplication().getController('cUnknownNodes').listHash());
    },

    onAdd: function () {
        Rd.view.aps.pnlApProfileAdd.open(this.store);
    },

    onOpen: function () {
        var r = this.one();
        if (r) { this.redirectTo(this.api().pageHash(r.getId())); }
    },

    /** Deleting a profile also deletes its access points, SSIDs, exit points and settings (the backend's dependent tables). */
    onBulkDelete: function () {
        var me = this, U = Rd.util.Ui, sel = me.selected(), ids = me.ids(), what = me.plural(ids.length),
            aps = sel.reduce(function (n, r) { return n + (r.get('ap_count') || 0); }, 0);
        if (!ids.length) { return; }
        U.confirm('Delete ' + me.NOUN[ids.length === 1 ? 0 : 1],
            'Delete ' + (ids.length === 1 ? '<b>' + U.esc(sel[0].get('name')) + '</b>' : what) + '? This cannot be undone.<br><br>' +
            'Its SSIDs, exit points and settings go with it' +
            (aps ? ', and <b>' + aps + (aps === 1 ? ' access point' : ' access points') + '</b>: ' + (aps === 1 ? 'it' : 'they') + ' then show up under Unknown nodes when ' + (aps === 1 ? 'it next asks' : 'they next ask') + ' for a config.' : '.'),
            function (btn) {
                if (btn !== 'yes') { return; }
                me.api().del(ids).then(function () {
                    U.toast('Deleted ' + what);
                    me.onClearSelection();
                    me.store.load();
                }, function (err) {
                    U.toast(U.errorText(err, 'Could not delete'));
                    me.store.load();
                });
            });
    }
});
