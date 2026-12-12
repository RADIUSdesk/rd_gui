/**
 * Base for the controllers of list pages (Permanent users, Vouchers, ...): the parts every
 * list needs from the backend, so each page controller only adds its own routes and calls.
 *
 *   - showList(cloudId): switch cloud from the hash and show the page in the shell
 *   - listHash() / itemHash(id): #cloud/:cloudId/<section>[/:id]
 *   - loadLookups(): realms + profiles of the current cloud (cached per cloud)
 *   - loadMenu(): the rights-based toolbar (menu-for-grid.json), cached per cloud
 *   - exportCsv(store): Classic's CSV export with the current filters
 *
 * Subclasses set SECTION, PAGE_XTYPE, DRAWER (class name of the drawer), CSV_COLUMNS,
 * FALLBACK_IDS and the urlMenu / urlExportCsv config.
 */
Ext.define('Rd.controller.cList', {
    extend  : 'Ext.app.Controller',

    config  : {
        urlMenu     : null,
        urlExportCsv: null,
        urlRealms   : '/cake4/rd_cake/realms/index-cloud.json',
        urlProfiles : '/cake4/rd_cake/profiles/index-ap.json'
    },

    SECTION     : null,     // 'users', 'vouchers', 'activity/auth' (the hash after cloud/:cloudId/)
    NAV_ID      : null,     // Sidebar entry to mark current (default: SECTION)
    PAGE_XTYPE  : null,     // 'pnlPermanentUsers'
    DRAWER      : null,     // 'Rd.view.permanentUsers.pnlPermanentUser' (null: the page has no drawer)
    CSV_COLUMNS : [],
    FALLBACK_IDS: ['reload', 'add', 'delete', 'edit', 'csv'],

    /** Last rights loaded for the current cloud (null until loaded). */
    currentRights: null,

    beforeSecure: function () {
        Rd.util.Session.guard(this, arguments[arguments.length - 1]);
    },

    /** #<section> without a cloud: go to the current cloud. */
    onCurrentCloud: function () {
        var S = Rd.util.Session;
        if (S.cloudId === null || S.cloudId === undefined) {
            Rd.getApplication().getController('cMain').showShell().getController().showNoCloud();
            return;
        }
        this.redirectTo(this.listHash(), { replace: true });
    },

    /** Switch cloud if the hash names another one, then show the list. Returns the page or null. */
    showList: function (cloudId) {
        var me = this, S = Rd.util.Session, main = Rd.getApplication().getController('cMain');
        if (!S.setCloud(cloudId)) {
            Rd.util.Ui.toast('That cloud is not available to you');
            me.redirectTo(me.SECTION, { replace: true });
            return null;
        }
        // Another section's drawer may still be open (e.g. a user, then the Vouchers link)
        Ext.Array.each(Rd.controller.cList.drawers, function (cls) {
            var c = cls !== me.DRAWER && Ext.ClassManager.get(cls);
            if (c) {
                c.hideIfOpen();
            }
        });
        return main.showPage(me.PAGE_XTYPE, me.NAV_ID || me.SECTION);
    },

    /** Routes for the list and for one item, with the drawer. */
    onList: function (cloudId) {
        if (this.showList(cloudId) && this.DRAWER) {
            Ext.ClassManager.get(this.DRAWER).hideIfOpen();
        }
    },

    onItem: function (cloudId, id) {
        var page = this.showList(cloudId);
        if (page) {
            Ext.ClassManager.get(this.DRAWER).open(parseInt(id, 10), page.getController().getListStore());
        }
    },

    listHash: function () {
        return 'cloud/' + Rd.util.Session.cloudId + '/' + this.SECTION;
    },

    itemHash: function (id) {
        return this.listHash() + '/' + id;
    },

    init: function () {
        // Profiles (or realms) were added, renamed or deleted: the cached lookups are stale
        Ext.on('rdlookupschange', this.dropLookups, this);
        this.callParent(arguments);
    },

    // ---------------------------------------------------------------- Lookups

    dropLookups: function () {
        this.lookups = null;
        this.lookupsFor = null;
    },

    /** Realms and profiles for the current cloud, cached per cloud. */
    loadLookups: function () {
        var me = this, S = Rd.util.Session, key = String(S.cloudId);
        if (me.lookupsFor === key && me.lookups) {
            return me.lookups;
        }
        me.lookupsFor = key;
        me.lookups = Ext.Promise.all([
            S.request(me.getUrlRealms(), { all_option: false }).then(function (r) { return r.items || []; }, function () { return []; }),
            S.request(me.getUrlProfiles()).then(function (r) { return r.items || []; }, function () { return []; })
        ]).then(function (res) {
            return { realms: res[0], profiles: res[1] };
        });
        return me.lookups;
    },

    // ---------------------------------------------------------------- Rights (toolbar)

    /**
     * The same rights-based button list the Classic grid toolbar loads (menu-for-grid.json):
     * groups of Classic button configs. Only each button's itemId is used, in order; the
     * items of a button's own menu (e.g. Add → Single field) are not buttons and are skipped.
     * Resolves with { ids: ['reload','add',...], has: function (id) }. Cached per cloud.
     */
    loadMenu: function () {
        var me = this, S = Rd.util.Session, key = String(S.cloudId);
        if (me.menuFor === key && me.menu) {
            return me.menu;
        }
        me.menuFor = key;
        me.menu = S.request(me.getUrlMenu()).then(function (r) {
            var ids = [];
            (function walk(items) {
                Ext.Array.each(Ext.Array.from(items), function (it) {
                    if (!it) { return; }
                    if (Ext.isArray(it)) { walk(it); return; }
                    if (Ext.isArray(it.items)) { walk(it.items); return; }
                    if (it.itemId && ids.indexOf(it.itemId) === -1 && it.xtype !== 'tbseparator') {
                        ids.push(it.itemId);
                    }
                });
            })(r.items);
            return me.makeRights(ids, false);
        }, function (err) {
            me.menu = null;     // Try again next time
            throw err;
        });
        return me.menu;
    },

    /** Used when menu-for-grid fails: the basic actions only, so the page still works. */
    fallbackRights: function () {
        return this.makeRights(this.FALLBACK_IDS.slice(), true);
    },

    makeRights: function (ids, fallback) {
        return {
            ids     : ids,
            fallback: fallback,
            has     : function (id) { return ids.indexOf(id) !== -1; }
        };
    },

    // ---------------------------------------------------------------- CSV

    /**
     * Opens the CSV export in a new tab with the token, cloud, columns and current filters
     * (same params as Classic). The backend writes only the columns named in "columns"
     * (Classic lets you pick them in a window).
     */
    exportCsv: function (store) {
        var params = Ext.apply({}, Ext.Ajax.getExtraParams()),
            filters = store ? store.getFilters().getRange() : [];
        params.columns = Ext.encode(this.CSV_COLUMNS.map(function (c) { return { name: c }; }));
        if (filters.length) {
            params.filter = Rd.controller.cList.filterParam(filters);
        }
        // The store's own extra params (e.g. only_connected, timezone_id), as Classic appends them
        if (store) {
            Ext.applyIf(params, store.getProxy().getExtraParams());
        }
        window.open(this.getUrlExportCsv() + '?' + Ext.Object.toQueryString(params), '_blank');
    },

    statics: {
        /** Drawer classes of every list page (filled by the subclasses), plus the shared ones. */
        drawers: ['Rd.view.common.pnlUsageSheet', 'Rd.view.common.pnlRadiusTest', 'Rd.view.permanentUsers.pnlPermanentUsersImport',
                  'Rd.view.permanentUsers.pnlPermanentUserPassword', 'Rd.view.devices.pnlDevice', 'Rd.view.topUps.pnlTopUpAdd',
                  'Rd.view.meshes.pnlMeshEntry', 'Rd.view.meshes.pnlMeshExit', 'Rd.view.meshes.pnlMeshNode', 'Rd.view.meshes.pnlMeshDevice', 'Rd.view.meshes.pnlMeshNodeCmd',
                  'Rd.view.aps.pnlApDevice', 'Rd.view.aps.pnlApEntry', 'Rd.view.aps.pnlApExit', 'Rd.view.aps.pnlApVpnConn', 'Rd.view.aps.pnlApImport'],

        /** Store filters as the Classic grid sends them in a URL (filter=[{property, field, operator, value}]). */
        filterParam: function (filters) {
            return Ext.encode(filters.map(function (f) {
                var s = f.serialize();
                s.field = s.property;
                return s;
            }));
        }
    },

    onClassExtended: function (cls, data) {
        if (data.DRAWER) {
            Rd.controller.cList.drawers.push(data.DRAWER);
        }
    }
});
