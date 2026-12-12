/**
 * Every access point (Classic's "APs" tab next to AP profiles). A row tap opens the AP's own
 * page (Rd.view.aps.pnlAp); Open profile goes to its profile. The toolbar rights are the
 * Classic grid's (ap-profiles/menu_for_aps_grid); its Add (pick a profile first), Edit, the
 * command, restart and admin state buttons and the CSV upload / download are not ported yet.
 */
Ext.define('Rd.view.aps.vcApList', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcApList',

    requires: [
        'Rd.store.sAps'
    ],

    STORE       : 'Rd.store.sAps',
    API         : 'cAps',
    COLS_KEY    : 'rd-aps-columns-v1',
    NOUN        : ['access point', 'access points'],
    TITLE       : 'Access points',
    LABEL_FIELD : 'name',
    SEARCH_FIELD: 'name',

    ACTIONS: {
        back        : { place: 'head', text: 'AP profiles', icon: 'fa-arrow-left', fn: 'onBack', cls: 'ghost' },
        unknown     : { place: 'head', text: 'Unknown nodes', icon: 'fa-question-circle', fn: 'onUnknown' },
        add         : { place: 'head', text: 'New AP', icon: 'fa-plus', todo: true },
        upload      : { place: 'head', text: 'Upload CSV list', icon: 'fa-upload', todo: true },
        csv         : { place: 'head', text: 'Download CSV list', icon: 'fa-download', todo: true },
        view        : { place: 'bulk', text: 'Open',         icon: 'fa-search',  fn: 'onOpenSel', single: true },
        profile     : { place: 'bulk', text: 'Open profile', icon: 'fa-wifi',    fn: 'onProfileSel', single: true },
        edit        : { place: 'bulk', text: 'Edit',         icon: 'fa-pen',     todo: true },
        execute     : { place: 'bulk', text: 'Run command',  icon: 'fa-terminal', fn: 'onRunSel' },
        config      : { place: 'bulk', text: 'Config call',  icon: 'fa-cog',     todo: true },
        restart     : { place: 'bulk', text: 'Restart',      icon: 'fa-power-off', fn: 'onRestartSel' },
        activate    : { place: 'bulk', text: 'Activate',     icon: 'fa-play',    fn: 'onActivateSel' },
        suspend     : { place: 'bulk', text: 'Suspend',      icon: 'fa-pause',   fn: 'onSuspendSel' },
        deactivate  : { place: 'bulk', text: 'Deactivate',   icon: 'fa-stop',    fn: 'onDeactivateSel' },
        sprkPie     : { skip: true },
        totals      : { skip: true },
        'delete'    : { place: 'bulk', text: 'Delete',       icon: 'fa-trash',   fn: 'onBulkDelete', cls: 'danger' }
    },

    /** Back on the list (from a profile's or an AP's page, where names and counts may have changed): reload. */
    init: function () {
        var me = this;
        me.callParent();
        me.getView().on('activate', function () {
            if (me.store.isLoaded() && !me.store.isLoading()) { me.store.load(); }
        });
    },

    renderActions: function (rights) {
        if (rights) {
            var ids = ['back', 'unknown'].concat(rights.ids);
            if (rights.has('view')) { ids.push('profile'); }
            rights = Ext.apply({}, { ids: ids, has: function (id) { return ids.indexOf(id) !== -1; } }, rights);
        }
        this.callParent([rights]);
    },

    headHtml: function (total) {
        var U = Rd.util.Ui, S = Rd.util.Session, m = this.store.getProxy().getReader().metaData || {}, sub = [this.countHtml(total) + ' · the access points of every AP profile in this cloud'];
        if (m.aps_total) {
            sub.push(Rd.view.aps.gridApProfiles.apsHtml({ ap_count: m.aps_total, aps_up: m.aps_up, aps_down: m.aps_down }));
        }
        return '<div class="rd-crumb">' + U.esc(S.cloudName || '') + ' › <a href="#' + Rd.getApplication().getController('cApProfiles').listHash() + '">AP profiles</a></div>' +
            '<h1>' + U.esc(this.TITLE) + '</h1><p class="rd-meshsub">' + sub.join('<span class="sep">·</span>') + '</p>';
    },

    onBack: function () {
        this.redirectTo(Rd.getApplication().getController('cApProfiles').listHash());
    },

    onUnknown: function () {
        this.redirectTo(Rd.getApplication().getController('cUnknownNodes').listHash());
    },

    onRowTap: function (grid, loc) {
        if (loc.event && Ext.fly(loc.event.target).up('a', 3)) {
            return;     // The profile link
        }
        this.callParent([grid, loc]);
    },

    onOpenSel: function () {
        var r = this.one();
        if (r) { this.redirectTo(this.api().pageHash(r.getId())); }
    },

    onProfileSel: function () {
        var r = this.one();
        if (r) { this.redirectTo(Rd.getApplication().getController('cApProfiles').pageHash(r.get('ap_profile_id'))); }
    },

    onRunSel: function () {
        var sel = this.selected(), api = Rd.getApplication().getController('cAps');
        if (!sel.length) { return; }
        Rd.view.meshes.pnlMeshNodeCmd.open({ nodes: sel.map(function (r) { return { id: r.getId(), name: r.get('name') }; }), api: api, words: api.CMD_WORDS });
    },

    onRestartSel: function () {
        var me = this, sel = me.selected();
        if (!sel.length) { return; }
        Rd.view.aps.pnlApCommands.confirmRestart(sel.map(function (r) { return { id: r.getId(), name: r.get('name'), reboot_flag: r.get('reboot_flag') }; }), function () {
            me.onClearSelection();
            me.store.load();
        });
    },

    onActivateSel: function () { this.adminSel('active'); },
    onSuspendSel: function () { this.adminSel('suspended'); },
    onDeactivateSel: function () { this.adminSel('inactive'); },

    adminSel: function (state) {
        var me = this, sel = me.selected();
        if (!sel.length) { return; }
        Rd.view.aps.gridApList.confirmAdmin(me.ids(), sel.map(function (r) { return r.get('name'); }), state, function () {
            me.onClearSelection();
            me.store.load();
        });
    },

    onBulkDelete: function () {
        var me = this, U = Rd.util.Ui, sel = me.selected(), ids = me.ids(), what = me.plural(ids.length);
        if (!ids.length) { return; }
        U.confirm('Delete ' + me.NOUN[ids.length === 1 ? 0 : 1],
            'Delete ' + (ids.length === 1 ? '<b>' + U.esc(sel[0].get('name')) + '</b> from profile <b>' + U.esc(sel[0].get('ap_profile')) + '</b>' : what) + '? This cannot be undone.<br><br>' +
            'Its settings go with it. ' + (ids.length === 1 ? 'The device then shows up' : 'The devices then show up') + ' under Unknown nodes when ' + (ids.length === 1 ? 'it next asks' : 'they next ask') + ' for a config.',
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
