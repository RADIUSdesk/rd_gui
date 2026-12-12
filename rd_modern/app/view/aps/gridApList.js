/**
 * Every access point: Classic gridApLists' columns. Name (with the model photo), Profile,
 * Admin state, Last seen, Last 24 hours (Classic's sparkline and Avail pie as one strip and a
 * percentage), SSIDs, Internet (how it gets online; a Wi-Fi client or LTE uplink with its
 * signal) and Public IP shown; MAC, Description, LAN IP, Config fetched, Alerts, Schedules and
 * On overview hidden. Classic's Actions menu is the selection bar here.
 */
Ext.define('Rd.view.aps.gridApList', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridApList',
    requires    : ['Rd.view.meshes.Uplink'],

    emptyText   : '<div class="rd-placeholder"><h2>No access points match</h2><p>Try a different search. Access points are added to an AP profile, or from Unknown nodes.</p></div>',

    columns: [{
        text        : 'ID',
        dataIndex   : 'id',
        width       : 80,
        hidden      : true,
        rdFilter    : { type: 'number' },
        cell        : { cls: 'num' }
    }, {
        text        : 'Name',
        dataIndex   : 'name',
        flex        : 2,
        minWidth    : 230,
        hideable    : false,
        rdFilter    : { type: 'string', control: 'q' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui;
            return '<div class="rd-ucell"><div class="rd-nodepic"><img src="' + Rd.view.meshes.pnlMeshNodes.photo(r.get('hw_photo')) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"></div><div>' +
                '<div class="n">' + Rd.view.meshes.MeshMonitor.flagsHtml(r.getData(), { ap: true }) + U.esc(v) + '</div><div class="e">' + U.esc(r.get('hw_human') || r.get('hardware') || '') + '</div></div></div>';
        }
    }, {
        text        : 'Profile',
        dataIndex   : 'ap_profile',
        flex        : 1,
        minWidth    : 150,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            return '<a class="rd-link" href="#' + Rd.getApplication().getController('cApProfiles').pageHash(r.get('ap_profile_id')) + '">' + Rd.util.Ui.esc(v || '') + '</a>';
        }
    }, {
        text        : 'Admin state',
        dataIndex   : 'admin_state',
        width       : 140,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.aps.gridApList.adminHtml(v, true); }
    }, {
        text        : 'Last seen',
        dataIndex   : 'last_contact',
        width       : 170,
        rdFilter    : { type: 'date' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            return Rd.view.meshes.gridMeshes.seenHtml(!v ? 'never' : r.get('state') === 'up' ? 'online' : 'offline', r.get('last_contact_human'), v);
        }
    }, {
        text        : 'Last 24 hours',
        dataIndex   : 'dayuptimehist',
        width       : 210,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.meshes.gridMeshNodeList.dayHtml(v, r.get('uptimhistpct'), r.get('last_contact')); }
    }, {
        text        : 'Internet',
        dataIndex   : 'wbw_signal',
        width       : 170,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.meshes.Uplink.badgeHtml(r.getData(), { compact: true, ap: true }); }
    }, {
        text        : 'SSIDs',
        dataIndex   : 'ssids',
        flex        : 1,
        minWidth    : 160,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) {
            var U = Rd.util.Ui;
            return (v || []).map(function (s) {
                return '<span class="rd-tag" title="' + (s.users || 0) + ' users in the past hour">' + U.esc(s.name) + (s.users ? ' · ' + s.users : '') + '</span>';
            }).join(' ');
        }
    }, {
        text        : 'Public IP',
        dataIndex   : 'last_contact_from_ip',
        width       : 150,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return '<span class="mono">' + Rd.util.Ui.esc(v || '') + '</span>'; }
    }, {
        text        : 'MAC address',
        dataIndex   : 'mac',
        width       : 170,
        hidden      : true,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return '<span class="mono">' + Rd.util.Ui.esc(v || '') + '</span>'; }
    }, {
        text        : 'Description',
        dataIndex   : 'description',
        flex        : 1,
        minWidth    : 150,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'LAN IP',
        dataIndex   : 'lan_ip',
        width       : 140,
        hidden      : true,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return '<span class="mono">' + Rd.util.Ui.esc(v || '') + '</span>'; }
    }, {
        text        : 'Config fetched',
        dataIndex   : 'config_fetched',
        width       : 150,
        hidden      : true,
        rdFilter    : { type: 'date' },
        renderer    : function (v, r) { return v ? r.get('config_fetched_human') : 'Never'; }
    }, {
        text        : 'Alerts',
        dataIndex   : 'enable_alerts',
        width       : 110,
        hidden      : true,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.meshes.gridMeshes.flagHtml(v); }
    }, {
        text        : 'Schedules',
        dataIndex   : 'enable_schedules',
        width       : 120,
        hidden      : true,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.meshes.gridMeshes.flagHtml(v); }
    }, {
        text        : 'On overview',
        dataIndex   : 'enable_overviews',
        width       : 130,
        hidden      : true,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.meshes.gridMeshes.flagHtml(v); }
    }],

    statics: {
        ADMIN: {
            active      : ['ok', 'fa-play', 'Active', 'Active'],
            suspended   : ['warn', 'fa-pause', 'Suspended', 'Service suspended'],
            inactive    : ['off', 'fa-stop', 'Deactivated', 'Access point deactivated']
        },

        /** What each admin state does, for the confirm (as ApHelper22 builds the config). */
        ADMIN_HELP: {
            active      : ['Activate', 'Back to normal: every SSID goes out its usual (active) exit point.'],
            suspended   : ['Suspend', 'The access point keeps running, but SSIDs that have an exit point <b>for suspended</b> access points go out that one instead (for example a portal that says the service is suspended). SSIDs without one keep working as usual.'],
            inactive    : ['Deactivate', 'As with suspend, but with the exit points <b>for deactivated</b> access points.']
        },

        /**
         * Ask, then set the admin state of the APs (ids, with names for the message); done() after.
         * The APs reboot at their next report to pick up the change.
         */
        confirmAdmin: function (ids, names, state, done) {
            var U = Rd.util.Ui, h = this.ADMIN_HELP[state], who = ids.length === 1 ? '<b>' + U.esc(names[0]) + '</b>' : ids.length + ' access points';
            U.confirm(h[0] + (ids.length === 1 ? ' access point' : ' access points'), h[0] + ' ' + who + '?<br><br>' + h[1] +
                '<br><br>' + (ids.length === 1 ? 'It reboots' : 'They reboot') + ' at the next report to the server to pick up the change.', function (btn) {
                if (btn !== 'yes') { return; }
                Rd.getApplication().getController('cAps').setAdminState(ids, state).then(function () {
                    U.toast((state === 'active' ? 'Activated ' : state === 'suspended' ? 'Suspended ' : 'Deactivated ') + (ids.length === 1 ? names[0] : ids.length + ' access points'));
                    if (done) { done(); }
                }, function (err) {
                    U.toast(U.errorText(err, 'Could not change the admin state'));
                    if (done) { done(); }
                });
            });
        },

        /** Admin state as a tag; in a card only when it is not active (all: also active, for the list column). */
        adminHtml: function (v, all) {
            var a = this.ADMIN[v];
            if (!v || (!all && v === 'active')) { return ''; }
            if (!a) { return ' <span class="rd-tag">' + Rd.util.Ui.esc(v) + '</span>'; }
            return ' <span class="rd-pill ' + a[0] + '" title="' + a[3] + '"><i class="x-fa ' + a[1] + '"></i> ' + a[2] + '</span>';
        }
    }
});
