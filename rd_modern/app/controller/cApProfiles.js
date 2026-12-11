/**
 * APdesk → AP profiles: the list, and one profile on its own page with a side menu (Classic
 * opens a profile in an "Edit" tab with its own menu: General, SSIDs, Exit points, Common
 * settings, Devices; here that is the Configure group, with an Overview of the profile's
 * access points above it, as a mesh's page has). Routes plus the backend calls of the
 * profile screens. Endpoints and parameters are the ones the Classic GUI uses (rd/classic
 * cAccessPoints, cAccessPointEdits, winApProfileAdd).
 *
 *   #ap-profiles                                AP profiles of the current cloud
 *   #cloud/:cloudId/ap-profiles                 AP profiles of a given cloud
 *   #cloud/:cloudId/ap-profiles/:profileId      one profile, its Overview
 *   #cloud/:cloudId/ap-profiles/:profileId/:part  one profile, another screen of its menu
 *
 * How the backend keeps a profile (ApProfilesController):
 *   - add takes name (and cloud_id from the extra params). delete takes rows of { id } and
 *     also deletes the profile's access points, SSIDs, exit points and settings (dependent
 *     tables).
 *   - index (filtered on id) gives one profile with its AP counts (ap_count, aps_up,
 *     aps_down); its last_contact_state stays 'never'. ap-profile-settings-view gives name,
 *     enable_alerts and enable_overviews.
 *   - delete, ap-profile-settings-view and -edit take any profile id (no cloud check):
 *     the page checks the profile through the cloud-scoped index first.
 * Shared list plumbing (rights, routing helpers) is in Rd.controller.cList.
 */
Ext.define('Rd.controller.cApProfiles', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mApProfile',
        'Rd.store.sApProfiles',
        'Rd.view.aps.pnlApProfiles',
        'Rd.view.aps.pnlApProfileAdd',
        'Rd.view.aps.pnlApProfile'
    ],

    SECTION     : 'ap-profiles',
    PAGE_XTYPE  : 'pnlApProfiles',
    DRAWER      : 'Rd.view.aps.pnlApProfileAdd',
    FALLBACK_IDS: ['reload', 'add', 'delete', 'edit'],

    config  : {
        urlAdd          : '/cake4/rd_cake/ap-profiles/add.json',
        urlDelete       : '/cake4/rd_cake/ap-profiles/delete.json',
        urlIndex        : '/cake4/rd_cake/ap-profiles/index.json',
        urlMenu         : '/cake4/rd_cake/ap-profiles/menu_for_grid.json',
        urlSettingsView : '/cake4/rd_cake/ap-profiles/ap-profile-settings-view.json',
        urlSettingsEdit : '/cake4/rd_cake/ap-profiles/ap-profile-settings-edit.json',
        urlAps          : '/cake4/rd_cake/aps/index.json'
    },

    routes: {
        'ap-profiles': {
            before  : 'beforeSecure',
            action  : 'onCurrentCloud'
        },
        'cloud/:cloudId/ap-profiles': {
            before  : 'beforeSecure',
            action  : 'onList'
        },
        'cloud/:cloudId/ap-profiles/:profileId': {
            before  : 'beforeSecure',
            action  : 'onProfile',
            conditions: {
                ':profileId': '([0-9]+)'
            }
        },
        'cloud/:cloudId/ap-profiles/:profileId/:part': {
            before  : 'beforeSecure',
            action  : 'onProfile',
            conditions: {
                ':profileId': '([0-9]+)',
                ':part'     : '([a-z-]+)'
            }
        }
    },

    /** The screens of one profile (the side menu of pnlApProfile), in menu order. No xtype: still Classic only. */
    PARTS: [
        { group: 'Monitor' },
        { id: 'overview',     text: 'Overview',          icon: 'fa-th-large', xtype: 'pnlApProfileOverview' },
        { group: 'Configure' },
        { id: 'general',      text: 'General',           icon: 'fa-cogs', xtype: 'pnlApProfileGeneral' },
        { id: 'ssids',        text: 'SSIDs',             icon: 'fa-wifi' },
        { id: 'exits',        text: 'Exit points',       icon: 'fa-sign-out-alt' },
        { id: 'settings',     text: 'Common settings',   icon: 'fa-tools' },
        { id: 'devices',      text: 'Devices',           icon: 'fa-microchip' }
    ],

    /** Classic's menu a screen sits in (for the "use the Classic GUI" pointer). */
    CLASSIC_PLACE: 'APdesk › AP Profiles › Edit',

    part: function (id) {
        return Ext.Array.findBy(this.PARTS, function (p) { return p.id === id; });
    },

    // ---------------------------------------------------------------- Routes

    /** One profile on its own page (replaces the list in the card area). */
    onProfile: function (cloudId, profileId, part) {
        var me = this, S = Rd.util.Session, main = Rd.getApplication().getController('cMain'), page;
        if (!S.setCloud(cloudId)) {
            Rd.util.Ui.toast('That cloud is not available to you');
            me.redirectTo(me.SECTION, { replace: true });
            return;
        }
        part = part || 'overview';
        if (!me.part(part)) {
            me.redirectTo(me.pageHash(profileId), { replace: true });
            return;
        }
        Ext.ClassManager.get(me.DRAWER).hideIfOpen();
        page = main.showPage('pnlApProfile', me.SECTION);
        page.getController().showItem(parseInt(profileId, 10), part);
    },

    pageHash: function (profileId, part) {
        return this.listHash() + '/' + profileId + (part && part !== 'overview' ? '/' + part : '');
    },

    /** The list's rows open the profile, not a drawer. */
    itemHash: function (id) {
        return this.pageHash(id);
    },

    // ---------------------------------------------------------------- API

    add: function (name) {
        return Rd.util.Session.request(this.getUrlAdd(), { name: name }, 'POST');
    },

    del: function (ids) {
        return Rd.util.Session.request(this.getUrlDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    /**
     * One profile as the list has it (name, AP counts, rights), or null when the current
     * cloud has no profile with that id. Read through the list (filtered on the id), as that
     * is scoped to the cloud.
     */
    summary: function (id) {
        return Rd.util.Session.request(this.getUrlIndex(), {
            page: 1, start: 0, limit: 1,
            filter: Ext.encode([{ operator: '==', value: id, property: 'id' }])
        }).then(function (r) {
            var d = (r.items || [])[0];
            return d && String(d.id) === String(id) ? d : null;
        });
    },

    /** General: { name, enable_alerts, enable_overviews }. */
    settings: function (profileId) {
        return Rd.util.Session.request(this.getUrlSettingsView(), { ap_profile_id: profileId }).then(function (r) {
            return r.data || {};
        });
    },

    /**
     * Save General. The backend reads a check box as on unless it is left out or 'null', so
     * off is left out (as Classic's form submit does).
     */
    editGeneral: function (profileId, d) {
        var p = { ap_profile_id: profileId, name: d.name };
        if (d.enable_alerts) { p.enable_alerts = 'enable_alerts'; }
        if (d.enable_overviews) { p.enable_overviews = 'enable_overviews'; }
        return Rd.util.Session.request(this.getUrlSettingsEdit(), p, 'POST');
    },

    /** The access points of a profile as the APs list has them (state, model, SSIDs, last 24 hours). */
    aps: function (profileId) {
        return Rd.util.Session.request(this.getUrlAps(), {
            page: 1, start: 0, limit: 500,
            sort: 'name', dir: 'ASC',
            filter: Ext.encode([{ operator: '==', value: profileId, property: 'ap_profile_id' }])
        }).then(function (r) {
            return r.items || [];
        });
    }
});
