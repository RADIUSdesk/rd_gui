/** Monitor › Overview of an AP (Rd.view.aps.pnlApOverview). */
Ext.define('Rd.view.aps.vcApOverview', {
    extend  : 'Rd.view.meshes.vcMeshMonitor',
    alias   : 'controller.vcApOverview',

    requires: ['Rd.view.meshes.vcMeshMonitor', 'Rd.view.meshes.Uplink'],

    api: function () {
        return Rd.getApplication().getController('cAps');
    },

    load: function () {
        var me = this, token = {}, id = me.getView().getApId();
        me.token = token;
        me.busy(true);
        Ext.Promise.all([me.api().info(id), me.api().summary(id)]).then(function (r) {
            if (me.destroyed || me.token !== token) { return; }
            me.busy(false);
            me.loaded = true;
            me.render(r[0], r[1] || {});
        }, function (err) {
            if (me.destroyed || me.token !== token) { return; }
            me.busy(false);
            me.fail(err, 'this access point', me.lookup('body'));
        });
    },

    /** Bytes as get-info formats them ("1.2 MB"), or 0 when there was none. */
    data: function (v) {
        return !v || v === '0kb' ? '0 B' : String(v);
    },

    render: function (i, a) {
        var me = this, U = Rd.util.Ui, M = Rd.view.meshes.MeshMonitor, A = Rd.view.aps.gridApList, P = Rd.getApplication().getController('cApProfiles'),
            ssids = i.ssids || [], users = ssids.reduce(function (n, s) { return n + (parseInt(s.users, 10) || 0); }, 0),
            p = a.uptimhistpct || [], up = parseFloat(p[0]) || 0, down = parseFloat(p[1]) || 0,
            avail = a.last_contact && up + down ? Math.min(100, Math.round(up / (up + down) * 100)) : null, rows = [], newest,
            L = Rd.view.meshes.Uplink, net = Ext.apply({}, { state: i.state }, a);

        me.lookup('kpis').setHtml([
            ['fa-wifi', 'State', M.stateHtml(i.state, 'Online', 'Offline'), i.state === 'never' ? 'Has not reported yet' : 'Last seen ' + U.esc(i.last_contact_human || '') + (i.state === 'up' ? ' ago' : ''), i.state === 'up' ? 'ok' : i.state === 'down' ? 'warn' : ''],
            ['fa-users', 'Clients', users, 'Past hour, on ' + ssids.length + (ssids.length === 1 ? ' SSID' : ' SSIDs')],
            ['fa-database', 'Data', U.esc(me.data(i.data_past_hour)), 'Past hour, every client'],
            ['fa-heartbeat', 'Up in the last 24 h', avail !== null ? avail + '%' : '—', avail !== null ? 'Share of the day it reported in' : 'No history yet']
        ].map(function (k) {
            return '<div class="rd-kpi' + (k[4] ? ' ' + k[4] : '') + '"><div class="k"><i class="x-fa ' + k[0] + '"></i>' + k[1] + '</div>' +
                '<div class="v">' + k[2] + '</div><div class="s">' + k[3] + '</div></div>';
        }).join(''));

        rows.push(['Profile', '<a class="rd-link" href="#' + P.pageHash(a.ap_profile_id) + '">' + U.esc(a.ap_profile || '') + '</a>']);
        rows.push(['Admin state', A.adminHtml(a.admin_state, true) || '—']);
        rows.push(['Internet', L.badgeHtml(net, { ap: true })]);
        rows.push(['<span title="The public address the access point reports in from">Reports from IP</span>', '<span class="mono">' + U.esc(i.last_contact_from_ip || '—') + '</span>' +
            (a.city || a.country_name ? ' <span class="rd-muted">' + U.esc([a.city, a.country_name].filter(Boolean).join(', ')) + '</span>' : '')]);
        rows.push(['LAN IP', i.lan_ip ? '<span class="mono">' + U.esc(i.lan_ip) + '</span>' + (i.lan_gw ? ' <span class="rd-muted">gateway</span> <span class="mono">' + U.esc(i.lan_gw) + '</span>' : '') +
            (i.lan_proto ? ' <span class="rd-muted">(' + U.esc(i.lan_proto.toUpperCase()) + ')</span>' : '') : '<span class="rd-muted">Not reported</span>']);
        rows.push(['MAC', '<span class="mono">' + U.esc(a.mac || '') + '</span>']);
        if (a.description) { rows.push(['Description', U.esc(a.description)]); }
        rows.push(['Config fetched', U.esc(a.config_fetched ? a.config_fetched_human : 'Never')]);
        newest = i.newest_station && i.newest_station !== 'N/A' ?
            '<span class="mono">' + U.esc(i.newest_station) + '</span> <span class="rd-muted">' + U.esc(i.newest_time) + (i.newest_vendor && i.newest_vendor !== 'N/A' ? ' · ' + U.esc(i.newest_vendor) : '') + '</span>' :
            '<span class="rd-muted">No client yet</span>';
        rows.push(['Newest client', newest]);

        me.lookup('body').setHtml(
            '<div class="rd-apov-grid">' +
            '<section class="rd-mon-node rd-apov-dev">' +
                '<div class="nh"><div class="rd-nodepic lg"><img src="' + Rd.view.meshes.pnlMeshNodes.photo(i.hw_photo || a.hw_photo) + '" alt="" onerror="this.style.visibility=\'hidden\'"></div>' +
                '<div class="who"><div class="n">' + U.esc(i.name || a.name || '') + '</div><div class="s">' + U.esc(i.hw_human || a.hw_human || '') + '</div></div></div>' +
                '<div class="nhist"><div class="k">Last 24 hours</div><div class="hrow">' + Rd.view.meshes.gridMeshNodeList.dayHtml(a.dayuptimehist, a.uptimhistpct, a.last_contact) + '</div></div>' +
                '<dl class="nd">' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>' +
            '</section>' +
            '<section class="rd-mon-node rd-apov-ssids"><div class="nh"><div class="who"><div class="n">SSIDs</div><div class="s">Users and data of the past hour</div></div></div>' +
                (ssids.length ? '<table class="rd-mon-tbl"><thead><tr><th>SSID</th><th class="num">Users</th><th class="num">Data</th></tr></thead><tbody>' + ssids.map(function (s) {
                    return '<tr><td><i class="x-fa fa-wifi rd-muted"></i> ' + U.esc(s.name) + '</td><td class="num">' + (parseInt(s.users, 10) || 0) + '</td><td class="num">' + U.esc(me.data(s.data)) + '</td></tr>';
                }).join('') + '</tbody></table>' : '<div class="rd-muted">This profile has no SSIDs yet.</div>') +
            '</section>' +
            (L.hasDetail(net) ? '<section class="rd-mon-node rd-apov-net">' + L.detailHtml(net) + '</section>' : '') +
            '</div>');
    }
});
