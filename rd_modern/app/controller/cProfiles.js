/**
 * RADIUS → Profiles: routes plus every backend call the views make.
 * Endpoints and parameters are the same ones the Classic GUI uses (rd/classic cProfiles,
 * cProfileSimple, cProfileFup and winComponentManage).
 *
 * How the backend keeps a profile (ProfilesController):
 *   - A profile is a list of profile components (radusergroup rows: groupname + priority).
 *   - The simple editor keeps its limits in a component of its own, "SimpleAdd_<id>".
 *   - The FUP editor keeps its settings in "FupAdd_<id>" plus the profile_fup_components
 *     rows (the rules). Saving FUP removes the SimpleAdd_ component; switching FUP off removes
 *     FupAdd_ and the rules.
 *   - Advanced edit (manage-components) adds / removes any other component, with a priority.
 * Shared list plumbing (rights, lookups, routing helpers) is in Rd.controller.cList.
 */
Ext.define('Rd.controller.cProfiles', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mProfile',
        'Rd.store.sProfiles',
        'Rd.view.profiles.pnlProfiles',
        'Rd.view.profiles.pnlProfile'
    ],

    SECTION     : 'profiles',
    PAGE_XTYPE  : 'pnlProfiles',
    DRAWER      : 'Rd.view.profiles.pnlProfile',
    FALLBACK_IDS: ['reload', 'add', 'delete', 'edit', 'fup', 'advanced_edit'],

    /** Component names the editors own (see above). */
    SIMPLE_PREFIX   : 'SimpleAdd_',
    FUP_PREFIX      : 'FupAdd_',

    config  : {
        urlDelete           : '/cake4/rd_cake/profiles/delete.json',
        urlSimpleView       : '/cake4/rd_cake/profiles/simple_view.json',
        urlSimpleAdd        : '/cake4/rd_cake/profiles/simple_add.json',
        urlSimpleEdit       : '/cake4/rd_cake/profiles/simple_edit.json',
        urlFupView          : '/cake4/rd_cake/profiles/fup_view.json',
        urlFupEdit          : '/cake4/rd_cake/profiles/fup_edit.json',
        urlManageComponents : '/cake4/rd_cake/profiles/manage-components.json',
        urlComponents       : '/cake4/rd_cake/profile-components/index.json',
        urlSessionLimits    : '/cake4/rd_cake/utilities/session-limits.json',
        urlMenu             : '/cake4/rd_cake/profiles/menu-for-grid.json'
    },

    routes: {
        'profiles': {
            before  : 'beforeSecure',
            action  : 'onCurrentCloud'
        },
        'cloud/:cloudId/profiles': {
            before  : 'beforeSecure',
            action  : 'onList'
        },
        'cloud/:cloudId/profiles/:profileId': {
            before  : 'beforeSecure',
            action  : 'onItem',
            conditions: {
                ':profileId': '([0-9]+)'
            }
        }
    },

    /** Root may make profiles system wide (Classic: dashboard isRootUser). */
    isRoot: function () {
        var d = Rd.util.Session.data;
        return !!(d && d.isRootUser);
    },

    /** Profiles changed: the profile pickers on other pages must reload theirs. */
    changed: function () {
        Ext.fireEvent('rdlookupschange');
    },

    // ---------------------------------------------------------------- API

    /**
     * The simple editor's values (simple_view). The *_enabled flags come back as false when
     * off and are left out when on; time units come back as min / hour / day.
     */
    simpleView: function (id) {
        return Rd.util.Session.request(this.getUrlSimpleView(), { profile_id: id || 0 }).then(function (r) { return r.data || {}; });
    },

    simpleAdd: function (params) {
        return Rd.util.Session.request(this.getUrlSimpleAdd(), params, 'POST');
    },

    simpleEdit: function (params) {
        return Rd.util.Session.request(this.getUrlSimpleEdit(), params, 'POST');
    },

    /** The FUP editor's values plus profile_fup_components (the rules). fup_enabled is left out when on. */
    fupView: function (id) {
        return Rd.util.Session.request(this.getUrlFupView(), { profile_id: id }).then(function (r) { return r.data || {}; });
    },

    fupEdit: function (params) {
        return Rd.util.Session.request(this.getUrlFupEdit(), params, 'POST');
    },

    del: function (ids) {
        return Rd.util.Session.request(this.getUrlDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    /**
     * Classic's Advanced edit (winComponentManage): rb add | remove, component_id, priority,
     * for_system (root), and one "<profile id>": <profile id> param per selected profile.
     */
    manageComponents: function (ids, params) {
        var p = Ext.apply({}, params);
        ids.forEach(function (id) { p[id] = id; });
        return Rd.util.Session.request(this.getUrlManageComponents(), p, 'POST');
    },

    /** Profile components of this cloud plus the system wide ones (for Advanced edit). */
    loadComponents: function () {
        return Rd.util.Session.request(this.getUrlComponents(), {
            page: 1, start: 0, limit: 1000, sort: 'name', dir: 'ASC'
        }).then(function (r) { return r.items || []; });
    },

    /** Active devices limit choices of the FUP editor (Classic's cmbSessionLimit). */
    loadSessionLimits: function () {
        var me = this;
        if (!me.sessionLimits) {
            me.sessionLimits = Rd.util.Session.request(me.getUrlSessionLimits()).then(function (r) {
                return r.items || [];
            }, function () {
                me.sessionLimits = null;
                return [{ id: 0, name: 'No Limit' }];
            });
        }
        return me.sessionLimits;
    }
});
