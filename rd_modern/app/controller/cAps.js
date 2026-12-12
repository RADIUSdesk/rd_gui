/**
 * APdesk → access points: every AP of every profile (Classic's "APs" tab next to the AP
 * profiles), and one AP on its own page with a side menu. Classic shows an AP in a "View" tab
 * (Internet, Access point, Clients) with a "More info" tab beside it (Bandwidth, SQM, WAN,
 * VPN, Command execution), and edits it in a window (Basic edit) or tabs (VPN connections);
 * here they are one page with a Monitor and a Configure group, as a mesh's page.
 *
 *   #cloud/:cloudId/aps                    every AP of the cloud
 *   #cloud/:cloudId/aps/:apId              one AP, its Overview
 *   #cloud/:cloudId/aps/:apId/:part        one AP, another screen of its menu
 *
 * How the backend keeps an AP (ApsController, ApProfilesController):
 *   - aps/index (cloud-scoped, filters on id and ap_profile_id) gives each AP with its
 *     profile name, model (hw_human, hw_photo), state (up / down; 'never' only in get-info),
 *     admin_state (active / suspended / inactive), last 24 hours and SSIDs.
 *   - aps/get-info takes apId and answers the Overview card (state, LAN, public IP, SSIDs with
 *     users and data of the past hour, newest client). It answers any AP id: the page checks
 *     the AP through the cloud-scoped index first.
 *   - ap-profiles/ap-profile-ap-delete takes rows of { id }.
 * The menus use no menu-for-grid of their own: aps/index shares the toolbar rights of the
 * Classic grid (ap-profiles/menu_for_aps_grid).
 */
Ext.define('Rd.controller.cAps', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mAp',
        'Rd.store.sAps',
        'Rd.view.aps.pnlApList',
        'Rd.view.aps.pnlAp',
        'Rd.view.aps.pnlApConfigDevice'
    ],

    SECTION     : 'aps',
    NAV_ID      : 'ap-profiles',
    PAGE_XTYPE  : 'pnlApList',
    FALLBACK_IDS: ['reload', 'delete', 'view'],

    config  : {
        urlIndex    : '/cake4/rd_cake/aps/index.json',
        urlMenu     : '/cake4/rd_cake/ap-profiles/menu_for_aps_grid.json',
        urlInfo     : '/cake4/rd_cake/aps/get-info.json',
        urlDelete   : '/cake4/rd_cake/ap-profiles/ap_profile_ap_delete.json',
        urlActivate : '/cake4/rd_cake/ap-actions/activate-aps.json',
        urlSuspend  : '/cake4/rd_cake/ap-actions/suspend-aps.json',
        urlDeactivate: '/cake4/rd_cake/ap-actions/deactivate-aps.json'
    },

    routes: {
        'cloud/:cloudId/aps': {
            before  : 'beforeSecure',
            action  : 'onList'
        },
        'cloud/:cloudId/aps/:apId': {
            before  : 'beforeSecure',
            action  : 'onAp',
            conditions: {
                ':apId': '([0-9]+)'
            }
        },
        'cloud/:cloudId/aps/:apId/:part': {
            before  : 'beforeSecure',
            action  : 'onAp',
            conditions: {
                ':apId': '([0-9]+)',
                ':part': '([a-z-]+)'
            }
        }
    },

    /** The screens of one AP (the side menu of pnlAp), in menu order. No xtype: still Classic only. */
    PARTS: [
        { group: 'Monitor' },
        { id: 'overview',   text: 'Overview',           icon: 'fa-th-large', xtype: 'pnlApOverview' },
        { id: 'clients',    text: 'Clients',            icon: 'fa-tv' },
        { id: 'internet',   text: 'Internet speed',     icon: 'fa-globe' },
        { id: 'bandwidth',  text: 'Bandwidth',          icon: 'fa-tachometer-alt' },
        { id: 'sqm',        text: 'SQM stats',          icon: 'fa-sliders-h' },
        { id: 'wan',        text: 'WAN stats',          icon: 'fa-network-wired' },
        { id: 'vpn',        text: 'VPN tunnels',        icon: 'fa-key' },
        { id: 'commands',   text: 'Commands',           icon: 'fa-terminal' },
        { group: 'Configure' },
        { id: 'device',     text: 'Device',             icon: 'fa-microchip', xtype: 'pnlApConfigDevice' },
        { id: 'vpn-setup',  text: 'VPN connections',    icon: 'fa-shield-alt' }
    ],

    CLASSIC_PLACE: 'APdesk › APs',

    part: function (id) {
        return Ext.Array.findBy(this.PARTS, function (p) { return p.id === id; });
    },

    // ---------------------------------------------------------------- Routes

    onAp: function (cloudId, apId, part) {
        var me = this, S = Rd.util.Session, main = Rd.getApplication().getController('cMain'), page;
        if (!S.setCloud(cloudId)) {
            Rd.util.Ui.toast('That cloud is not available to you');
            me.redirectTo('ap-profiles', { replace: true });
            return;
        }
        part = part || 'overview';
        if (!me.part(part)) {
            me.redirectTo(me.pageHash(apId), { replace: true });
            return;
        }
        Rd.view.aps.pnlApDevice.hideIfOpen();
        page = main.showPage('pnlAp', me.NAV_ID);
        page.getController().showItem(parseInt(apId, 10), part);
    },

    pageHash: function (apId, part) {
        return this.listHash() + '/' + apId + (part && part !== 'overview' ? '/' + part : '');
    },

    itemHash: function (id) {
        return this.pageHash(id);
    },

    // ---------------------------------------------------------------- API

    /** One AP as the list has it (profile, model, state, admin state, rights), or null when the current cloud has no AP with that id. */
    summary: function (id) {
        return Rd.util.Session.request(this.getUrlIndex(), {
            page: 1, start: 0, limit: 1,
            filter: Ext.encode([{ operator: '==', value: id, property: 'id' }])
        }).then(function (r) {
            var d = (r.items || [])[0];
            return d && String(d.id) === String(id) ? d : null;
        });
    },

    /** The Overview card of an AP (past hour). */
    info: function (apId) {
        return Rd.util.Session.request(this.getUrlInfo(), { apId: apId }).then(function (r) {
            return r.data || {};
        });
    },

    /**
     * Set the admin state of APs: 'active', 'suspended' or 'inactive' (Classic's Activate,
     * Suspend and Deactivate). The backend also flags each AP to reboot at its next report, so
     * it fetches its settings again.
     */
    setAdminState: function (ids, state) {
        var url = { active: this.getUrlActivate(), suspended: this.getUrlSuspend(), inactive: this.getUrlDeactivate() }[state];
        return Rd.util.Session.request(url, null, 'POST', { aps: ids.map(function (id) { return { id: id }; }) });
    },

    del: function (ids) {
        return Rd.util.Session.request(this.getUrlDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    }
});
