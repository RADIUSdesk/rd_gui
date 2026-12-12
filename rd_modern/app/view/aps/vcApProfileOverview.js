/** Monitor › Overview of an AP profile (Rd.view.aps.pnlApProfileOverview). */
Ext.define('Rd.view.aps.vcApProfileOverview', {
    extend  : 'Rd.view.meshes.vcMeshMonitor',
    alias   : 'controller.vcApProfileOverview',

    requires: ['Rd.view.meshes.vcMeshMonitor'],

    init: function () {
        var me = this;
        me.lookup('cards').on('painted', function (c) {
            c.el.on('click', me.onCardsClick, me);
        }, me, { single: true });
        me.callParent();
    },

    api: function () {
        return Rd.getApplication().getController('cApProfiles');
    },

    load: function () {
        var me = this, token = {};
        me.token = token;
        me.busy(true);
        me.api().aps(me.getView().getApProfileId()).then(function (aps) {
            if (me.destroyed || me.token !== token) { return; }
            me.busy(false);
            me.loaded = true;
            me.aps = aps;
            me.render();
        }, function (err) {
            if (me.destroyed || me.token !== token) { return; }
            me.busy(false);
            me.fail(err, 'the access points', me.lookup('cards'));
        });
    },

    /** state from the list: up / down; a never seen AP has no last_contact. */
    state: function (a) {
        return !a.last_contact ? 'never' : a.state === 'up' ? 'up' : 'down';
    },

    render: function () {
        var me = this, aps = me.aps || [], up = 0, avail = [], users = 0, held = 0, order;
        aps.forEach(function (a) {
            var p = me.availability(a);
            up += me.state(a) === 'up' ? 1 : 0;
            held += a.admin_state && a.admin_state !== 'active' ? 1 : 0;
            if (p !== null) { avail.push(p); }
            (a.ssids || []).forEach(function (s) { users += parseInt(s.users, 10) || 0; });
        });
        me.lookup('kpis').setHtml(aps.length ? [
            ['fa-wifi', 'Online', up + ' <small>of ' + aps.length + '</small>', up === aps.length ? 'All access points report in' : (aps.length - up) + ' not reporting', up === aps.length ? 'ok' : 'warn'],
            ['fa-users', 'Clients', users, 'Connected in the past hour'],
            ['fa-heartbeat', 'Up in the last 24 h', avail.length ? Math.round(avail.reduce(function (a, b) { return a + b; }, 0) / avail.length) + '%' : '—', 'Average of the access points'],
            ['fa-pause-circle', 'Not active', held, held ? 'Suspended or deactivated' : 'Every access point is active', held ? 'warn' : '']
        ].map(function (k) {
            return '<div class="rd-kpi' + (k[4] ? ' ' + k[4] : '') + '"><div class="k"><i class="x-fa ' + k[0] + '"></i>' + k[1] + '</div>' +
                '<div class="v">' + k[2] + '</div><div class="s">' + k[3] + '</div></div>';
        }).join('') : '');
        if (!aps.length) {
            me.lookup('cards').setHtml('<div class="rd-placeholder small"><i class="x-fa fa-wifi"></i><h2>No access points yet</h2>' +
                '<p>Add one under Configure › Devices, or from <a href="#' + Rd.getApplication().getController('cUnknownNodes').listHash() + '">Unknown nodes</a> when it has asked for a config.</p></div>');
            return;
        }
        // Offline first: they need a look; then by name
        order = aps.slice().sort(function (a, b) {
            return (me.state(a) === 'up') - (me.state(b) === 'up') || String(a.name).localeCompare(String(b.name));
        });
        me.lookup('cards').setHtml(order.map(function (a) { return me.cardHtml(a); }).join(''));
    },

    availability: function (a) {
        if (!a.last_contact) { return null; }      // The backend paints a never seen AP as down all day
        var p = a.uptimhistpct || [], up = parseFloat(p[0]) || 0, down = parseFloat(p[1]) || 0;
        return up + down ? Math.min(100, Math.round(up / (up + down) * 100)) : null;
    },

    histHtml: function (a) {
        var h = (a.dayuptimehist || []).filter(function (v) { return v !== 0; }), p = this.availability(a);
        if (!a.last_contact) { return '<span class="rd-muted">Not seen yet</span>'; }
        if (!h.length) { return '<span class="rd-muted">No history</span>'; }
        return '<span class="rd-mon-hist" title="Last 24 hours, 10 minutes a slot' + (p !== null ? ': up ' + p + '%' : '') + '">' + h.map(function (v) {
            return '<i class="' + (v > 0 ? 'up' : 'down') + '"></i>';
        }).join('') + '</span>' + (p !== null ? '<span class="rd-mon-pct ' + (p >= 99 ? 'ok' : p >= 90 ? 'warn' : 'bad') + '">' + p + '%</span>' : '');
    },

    cardHtml: function (a) {
        var me = this, U = Rd.util.Ui, M = Rd.view.meshes.MeshMonitor, A = Rd.view.aps.gridApList, st = me.state(a), rows = [],
            users = (a.ssids || []).reduce(function (n, s) { return n + (parseInt(s.users, 10) || 0); }, 0);
        rows.push(['Public IP', '<span class="mono">' + U.esc(a.last_contact_from_ip || '—') + '</span>' +
            (a.city || a.country_name ? ' <span class="rd-muted">' + U.esc([a.city, a.country_name].filter(Boolean).join(', ')) + '</span>' : '')]);
        if (a.lan_ip) {
            rows.push(['LAN', '<span class="mono">' + U.esc(a.lan_ip) + '</span> <span class="rd-muted">' + U.esc((a.lan_proto || '').toUpperCase()) + (a.lan_gw ? ' via ' + U.esc(a.lan_gw) : '') + '</span>']);
        }
        rows.push(['MAC', '<span class="mono">' + U.esc(a.mac) + '</span>']);
        rows.push(['SSIDs', (a.ssids || []).length ? a.ssids.map(function (s) {
            return '<span class="rd-tag"><i class="x-fa fa-wifi"></i> ' + U.esc(s.name) + (s.users ? ' · ' + s.users + (s.users === 1 ? ' user' : ' users') : '') + '</span>';
        }).join(' ') : '<span class="rd-muted">None</span>']);
        rows.push(['Config fetched', U.esc(a.config_fetched_human || 'Never')]);
        return '<div class="rd-mon-node rd-apcard' + (st === 'up' ? '' : ' off') + '" data-id="' + a.id + '" title="Open ' + U.esc(a.name) + '">' +
            '<div class="nh"><div class="rd-nodepic"><img src="' + Rd.view.meshes.pnlMeshNodes.photo(a.hw_photo) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"></div>' +
            '<div class="who"><div class="n">' + U.esc(a.name) + A.adminHtml(a.admin_state) + '</div>' +
            '<div class="s">' + U.esc(a.hw_human || a.hardware || '') + (a.description ? ' · ' + U.esc(a.description) : '') + '</div></div>' +
            M.stateHtml(st, 'Online', 'Offline') + '</div>' +
            '<div class="nk">' +
            '<div><div class="k">Last seen</div><div class="v">' + U.esc(a.last_contact ? a.last_contact_human : 'Never') + '</div></div>' +
            '<div><div class="k">Clients</div><div class="v">' + users + ' <span class="rd-muted">past hour</span></div></div>' +
            '<div><div class="k">Wi-Fi overrides</div><div class="v">' + (a.override_flag ? 'Own SSID or key' : 'None') + '</div></div>' +
            '</div>' +
            '<div class="nhist"><div class="k">Last 24 hours</div><div class="hrow">' + me.histHtml(a) + '</div></div>' +
            '<dl class="nd">' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>' +
            '</div>';
    },

    onCardsClick: function (e) {
        var card = e.getTarget('.rd-mon-node'), link = e.getTarget('a');
        if (!card || link || (window.getSelection && String(window.getSelection()))) { return; }
        this.redirectTo(Rd.getApplication().getController('cAps').pageHash(card.getAttribute('data-id')));
    }
});
