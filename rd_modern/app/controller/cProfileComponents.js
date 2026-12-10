/**
 * RADIUS → Profile components: routes plus every backend call the views make.
 * Endpoints and parameters are the ones the Classic GUI uses (rd/classic vcProfileComponents,
 * winProfileComponentAdd / Edit, winProfileComponentEntryAdd / Edit).
 *
 * How the backend keeps a component (ProfileComponentsController):
 *   - A component is a name plus RADIUS attributes: radgroupcheck rows (check) and
 *     radgroupreply rows (reply), linked to it BY NAME (groupname). That is why the name
 *     cannot be changed once made (Classic shows it read only too).
 *   - Profiles use components through radusergroup rows, also by name.
 *   - add / edit set the name and System wide (for_system → cloud_id -1; else the cloud_id
 *     sent along, so saving moves a system wide component into the current cloud).
 *   - Attributes are added, changed and removed one at a time (add-comp, edit-comp,
 *     delete-comp). Their ids are "chk_<id>" or "rpl_<id>"; edit-comp moves an attribute
 *     between check and reply when its type changes.
 *   - delete also removes the component's attributes, but not the radusergroup rows of the
 *     profiles that use it.
 * Shared list plumbing (rights, routing helpers) is in Rd.controller.cList.
 */
Ext.define('Rd.controller.cProfileComponents', {
    extend  : 'Rd.controller.cList',

    requires: [
        'Rd.model.mProfileComponent',
        'Rd.store.sProfileComponents',
        'Rd.view.profileComponents.pnlProfileComponents',
        'Rd.view.profileComponents.pnlProfileComponent'
    ],

    SECTION     : 'profile-components',
    NAV_ID      : 'profile-components',
    PAGE_XTYPE  : 'pnlProfileComponents',
    DRAWER      : 'Rd.view.profileComponents.pnlProfileComponent',
    FALLBACK_IDS: ['reload', 'add', 'delete', 'edit'],

    config  : {
        urlAdd          : '/cake4/rd_cake/profile-components/add.json',
        urlEdit         : '/cake4/rd_cake/profile-components/edit.json',
        urlDelete       : '/cake4/rd_cake/profile-components/delete.json',
        urlView         : '/cake4/rd_cake/profile-components/index-data-view.json',
        urlList         : '/cake4/rd_cake/profile-components/index.json',
        urlAddEntry     : '/cake4/rd_cake/profile-components/add-comp.json',
        urlEditEntry    : '/cake4/rd_cake/profile-components/edit-comp.json',
        urlDeleteEntry  : '/cake4/rd_cake/profile-components/delete-comp.json',
        urlVendors      : '/cake4/rd_cake/profile-components/vendors.json',
        urlAttributes   : '/cake4/rd_cake/profile-components/attributes.json',
        urlProfileList  : '/cake4/rd_cake/profiles/index.json',
        urlMenu         : '/cake4/rd_cake/profile-components/menu-for-grid.json'
    },

    routes: {
        'profile-components': {
            before  : 'beforeSecure',
            action  : 'onCurrentCloud'
        },
        'cloud/:cloudId/profile-components': {
            before  : 'beforeSecure',
            action  : 'onList'
        },
        'cloud/:cloudId/profile-components/:componentId': {
            before  : 'beforeSecure',
            action  : 'onItem',
            conditions: {
                ':componentId': '([0-9]+)'
            }
        }
    },

    /** Components the profile editors keep for a profile: SimpleAdd_<id> and FupAdd_<id>. */
    OWNED_RE: /^(SimpleAdd|FupAdd)_(\d+)$/,

    isRoot: function () {
        var d = Rd.util.Session.data;
        return !!(d && d.isRootUser);
    },

    /** 'SimpleAdd_82' → { editor: 'simple editor', profileId: 82 }; other names → null. */
    ownedBy: function (name) {
        var m = this.OWNED_RE.exec(name || '');
        return m ? { editor: m[1] === 'FupAdd' ? 'FUP editor' : 'simple editor', profileId: parseInt(m[2], 10) } : null;
    },

    /** Components changed: the pickers on Profiles must reload theirs. */
    changed: function () {
        Ext.fireEvent('rdlookupschange');
    },

    // ---------------------------------------------------------------- API

    /**
     * One component with its attributes (index-data-view with id): resolves with
     * { id, name, for_system, entries: [{ id: 'chk_1', type, attribute, op, value, comment }] }
     * or null when this cloud has no such component.
     */
    view: function (id) {
        return Rd.util.Session.request(this.getUrlView(), { id: id, page: 1, start: 0, limit: 50 }).then(function (r) {
            var head = null, entries = [];
            (r.items || []).forEach(function (i) {
                if (String(i.profile_component_id) !== String(id)) { return; }
                if (i.type === 'profile_component') {
                    head = i;
                } else if (i.type === 'check' || i.type === 'reply') {
                    entries.push(i);
                }
            });
            return head ? { id: head.profile_component_id, name: head.name, for_system: !!head.for_system, entries: entries } : null;
        });
    },

    add: function (p) {
        return Rd.util.Session.request(this.getUrlAdd(), p, 'POST');
    },

    edit: function (p) {
        return Rd.util.Session.request(this.getUrlEdit(), p, 'POST');
    },

    del: function (ids) {
        return Rd.util.Session.request(this.getUrlDelete(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    addEntry: function (p) {
        return Rd.util.Session.request(this.getUrlAddEntry(), p, 'POST');
    },

    editEntry: function (p) {
        return Rd.util.Session.request(this.getUrlEditEntry(), p, 'POST');
    },

    delEntries: function (ids) {
        return Rd.util.Session.request(this.getUrlDeleteEntry(), null, 'POST', ids.map(function (id) { return { id: id }; }));
    },

    /** Vendors of the FreeRADIUS dictionaries (cached: they come from files on the server). */
    loadVendors: function () {
        var me = this;
        if (!me.vendors) {
            me.vendors = Rd.util.Session.request(me.getUrlVendors()).then(function (r) { return r.items || []; }, function (err) {
                me.vendors = null;
                throw err;
            });
        }
        return me.vendors;
    },

    /** Attributes of one vendor: [{ id, name, number, type, has_tag }], cached per vendor. */
    loadAttributes: function (vendor) {
        var me = this;
        me.attrCache = me.attrCache || {};
        if (!me.attrCache[vendor]) {
            me.attrCache[vendor] = Rd.util.Session.request(me.getUrlAttributes(), { vendor: vendor }).then(function (r) { return r.items || []; }, function (err) {
                delete me.attrCache[vendor];
                throw err;
            });
        }
        return me.attrCache[vendor];
    },

    /**
     * Which profiles of this cloud use each component: { groupname: [{ id, name, priority }] }.
     * (From the Profiles list; profiles of other clouds that use a system wide one are not visible.)
     */
    loadUsage: function () {
        return Rd.util.Session.request(this.getUrlProfileList(), { page: 1, start: 0, limit: 1000, sort: 'name', dir: 'ASC' }).then(function (r) {
            var map = {};
            (r.items || []).forEach(function (p) {
                (p.profile_components || []).forEach(function (c) {
                    (map[c.groupname] = map[c.groupname] || []).push({ id: p.id, name: p.name, priority: c.priority });
                });
            });
            return map;
        });
    },

    /** Open a component by name (from the Profiles screen): find its id, then route to it. */
    openByName: function (name) {
        var me = this;
        return Rd.util.Session.request(me.getUrlList(), {
            page: 1, start: 0, limit: 1000, sort: 'name', dir: 'ASC',
            filter: Ext.encode([{ operator: 'like', value: name, property: 'name', field: 'name' }])
        }).then(function (r) {
            var hit = (r.items || []).filter(function (i) { return i.name === name; })[0];
            if (hit) {
                me.redirectTo(me.itemHash(hit.id));
            } else {
                Rd.util.Ui.toast('No profile component called ' + name + ' in this cloud');
            }
        }, function (err) {
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not find ' + name));
        });
    }
});
