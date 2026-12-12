/** Nodes (Rd.view.meshes.pnlMeshNodeDetails). */
Ext.define('Rd.view.meshes.vcMeshNodeDetails', {
    extend  : 'Rd.view.meshes.vcMeshMonitor',
    alias   : 'controller.vcMeshNodeDetails',

    requires: ['Rd.view.meshes.vcMeshMonitor', 'Rd.view.meshes.Uplink', 'Rd.view.meshes.pnlMeshNodes'],

    BANDS   : { two: '2.4 GHz', five: '5 GHz', five_lower: '5 GHz lower', five_upper: '5 GHz upper' },

    init: function () {
        var me = this;
        me.selected = {};
        me.uplinkOpen = {};     // Node id → its internet connection detail is open (kept over reloads)
        me.lookup('cards').on('painted', function (c) {
            c.el.on('click', me.onCardsClick, me);
        }, me, { single: true });
        me.callParent();
    },

    load: function () {
        var me = this, token = {};
        me.token = token;
        me.busy(true);
        me.api().nodeDetails(me.meshId()).then(function (nodes) {
            if (me.destroyed || me.token !== token) { return; }
            me.busy(false);
            me.loaded = true;
            me.nodes = nodes;
            Ext.Object.getKeys(me.selected).forEach(function (id) {     // Forget nodes that went away
                if (!me.find(parseInt(id, 10))) { delete me.selected[id]; }
            });
            me.render();
        }, function (err) {
            if (me.destroyed || me.token !== token) { return; }
            me.busy(false);
            me.fail(err, 'the nodes', me.lookup('cards'));
        });
    },

    find: function (id) {
        return Ext.Array.findBy(this.nodes || [], function (n) { return n.id === id; });
    },

    render: function () {
        var me = this, U = Rd.util.Ui, nodes = me.nodes || [], up = 0, gw = 0, avail = [], order;
        nodes.forEach(function (n) {
            var a = me.availability(n);
            up += n.state === 'up' ? 1 : 0;
            gw += n.gateway === 'yes' ? 1 : 0;
            if (a !== null) { avail.push(a); }
        });
        me.lookup('kpis').setHtml(nodes.length ? [
            ['fa-sitemap', 'Online', up + ' <small>of ' + nodes.length + '</small>', up === nodes.length ? 'All nodes report in' : (nodes.length - up) + ' not reporting', up === nodes.length ? 'ok' : 'warn'],
            ['fa-globe-africa', 'Gateways', gw, gw ? 'Nodes with a way out' : 'No node has a way out', gw ? '' : 'warn'],
            ['fa-heartbeat', 'Up in the last 24 h', avail.length ? Math.round(avail.reduce(function (a, b) { return a + b; }, 0) / avail.length) + '%' : '—', 'Average of the nodes']
        ].map(function (k) {
            return '<div class="rd-kpi' + (k[4] ? ' ' + k[4] : '') + '"><div class="k"><i class="x-fa ' + k[0] + '"></i>' + k[1] + '</div>' +
                '<div class="v">' + k[2] + '</div><div class="s">' + k[3] + '</div></div>';
        }).join('') : '');
        if (!nodes.length) {
            me.lookup('cards').setHtml('<div class="rd-placeholder small"><i class="x-fa fa-sitemap"></i><h2>No nodes yet</h2><p>Add nodes to this mesh in Configure › Nodes.</p></div>');
            me.syncSelection();
            return;
        }
        // Offline first: they need a look; then by name
        order = nodes.slice().sort(function (a, b) {
            return (a.state === 'up') - (b.state === 'up') || String(a.name).localeCompare(String(b.name));
        });
        me.lookup('cards').setHtml(order.map(function (n) { return me.cardHtml(n); }).join(''));
        me.syncSelection();
    },

    /** Share of the last 24 hours the node was up (0–100), or null without history. */
    availability: function (n) {
        if (n.state === 'never') { return null; }      // The backend paints a never seen node as down all day
        var p = n.uptimhistpct || [], up = parseFloat(p[0]) || 0, down = parseFloat(p[1]) || 0;
        return up + down ? Math.min(100, Math.round(up / (up + down) * 100)) : null;
    },

    /** The last 24 hours as a strip: 10 is up, -10 down (10 minute slots), 0 padding. */
    histHtml: function (n) {
        var h = (n.dayuptimehist || []).filter(function (v) { return v !== 0; }), a = this.availability(n);
        if (n.state === 'never') { return '<span class="rd-muted">Not seen yet</span>'; }
        if (!h.length) { return '<span class="rd-muted">No history</span>'; }
        return '<span class="rd-mon-hist" title="Last 24 hours, 10 minutes a slot' + (a !== null ? ': up ' + a + '%' : '') + '">' + h.map(function (v) {
            return '<i class="' + (v > 0 ? 'up' : 'down') + '"></i>';
        }).join('') + '</span>' + (a !== null ? '<span class="rd-mon-pct ' + (a >= 99 ? 'ok' : a >= 90 ? 'warn' : 'bad') + '">' + a + '%</span>' : '');
    },

    prop: function (list, name) {
        var p = Ext.Array.findBy(list || [], function (x) { return x.name === name; });
        return p ? p.value : '';
    },

    cardHtml: function (n) {
        var me = this, U = Rd.util.Ui, M = Rd.view.meshes.MeshMonitor, rows = [], used = (n.mem_total || 0) - (n.mem_free || 0),
            memPct = n.mem_total ? Math.round(used / n.mem_total * 100) : null, radios = [], fw = me.prop(n.release, 'DISTRIB_DESCRIPTION'),
            cpu = me.prop(n.cpu, 'system_type') || me.prop(n.cpu, 'cpu_model'), sel = !!me.selected[n.id], L = Rd.view.meshes.Uplink,
            open = !!me.uplinkOpen[n.id] && L.hasDetail(n), pending = M.rebootPending(n);
        [0, 1, 2].forEach(function (i) {
            if (n['mesh' + i] && n['mesh' + i + '_channel']) {
                radios.push((me.BANDS[n['mesh' + i + '_frequency_band']] || n['mesh' + i + '_frequency_band']) + ' · channel ' + n['mesh' + i + '_channel'] +
                    (n['mesh' + i + '_txpower'] ? ' · ' + n['mesh' + i + '_txpower'] + ' dBm' : ''));
            }
        });
        rows.push(['Internet', L.badgeHtml(n, { act: L.hasDetail(n), open: open })]);
        rows.push(['Mesh IP', '<span class="mono">' + U.esc(n.ip || '—') + '</span>']);
        if (n.gateway === 'yes') {
            rows.push(['LAN IP', n.lan_ip ? '<span class="mono">' + U.esc(n.lan_ip) + '</span>' + (n.lan_gw ? ' <span class="rd-muted">gateway</span> <span class="mono">' + U.esc(n.lan_gw) + '</span>' : '') +
                (n.lan_proto ? ' <span class="rd-muted">(' + U.esc(n.lan_proto.toUpperCase()) + ')</span>' : '') : '<span class="rd-muted">Not reported</span>']);
        }
        rows.push(['<span title="The public address the node reports in from">Reports from IP</span>', '<span class="mono">' + U.esc(n.last_contact_from_ip || '—') + '</span>']);
        rows.push(['MAC', '<span class="mono">' + U.esc(n.mac) + '</span>']);
        if (radios.length) { rows.push(['Mesh radio', U.esc(radios.join(', '))]); }
        if (fw) { rows.push(['Firmware', U.esc(fw)]); }
        if (cpu) { rows.push(['CPU', U.esc(cpu)]); }
        rows.push(['Config fetched', U.esc(n.config_fetched_human || 'Never')]);
        if (n.last_cmd) {
            rows.push(['Last command', '<span class="mono">' + U.esc(n.last_cmd) + '</span> ' + me.cmdStatus(n.last_cmd_status)]);
        }
        return '<div class="rd-mon-node' + (n.state === 'up' ? '' : ' off') + (sel ? ' sel' : '') + (pending ? ' reboot' : '') + '" data-id="' + n.id + '">' +
            '<div class="nh"><label class="rd-mon-check" title="Select"><input type="checkbox" data-act="sel"' + (sel ? ' checked' : '') + '><span></span></label>' +
            '<div class="rd-nodepic"><img src="' + Rd.view.meshes.pnlMeshNodes.photo(n.hw_photo) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"></div>' +
            '<div class="who"><div class="n">' + M.flagsHtml(n) + U.esc(n.name) + (n.gateway === 'yes' ? ' <span class="rd-tag info"><i class="x-fa fa-globe-africa"></i> Gateway</span>' : '') + '</div>' +
            '<div class="s">' + U.esc(n.hw_human || n.hardware || '') + (n.description ? ' · ' + U.esc(n.description) : '') + '</div></div>' +
            '<div class="pills">' + M.rebootHtml(n) + M.stateHtml(n.state, 'Online', 'Offline') + '</div></div>' +
            '<div class="nk">' +
            '<div><div class="k">Last seen</div><div class="v">' + U.esc(n.last_contact_human || 'Never') + '</div></div>' +
            '<div><div class="k">Uptime</div><div class="v">' + U.esc(n.uptime || '—') + '</div></div>' +
            '<div><div class="k">Load</div><div class="v">' + (n.load_1 !== undefined && n.load_1 !== null ? U.esc(n.load_1) + ' <span class="rd-muted">' + U.esc(n.load_2) + ' · ' + U.esc(n.load_3) + '</span>' : '—') + '</div></div>' +
            '<div><div class="k">Memory</div><div class="v">' + (memPct !== null ? '<span title="' + U.bytes(used) + ' used of ' + U.bytes(n.mem_total) + '">' + U.usageHtml(memPct, memPct + '%') + '</span>' : '—') + '</div></div>' +
            '</div>' +
            '<div class="nhist"><div class="k">Last 24 hours</div><div class="hrow">' + me.histHtml(n) + '</div></div>' +
            '<dl class="nd">' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>' +
            (open ? L.detailHtml(n) : '') +
            '<div class="nf">' +
            '<button class="rd-btn ghost sm" data-act="history"><i class="x-fa fa-history"></i> Commands</button>' +
            '<button class="rd-btn ghost sm" data-act="cmd"><i class="x-fa fa-terminal"></i> Run command</button>' +
            (pending ? '<button class="rd-btn ghost sm pending" disabled title="' + M.REBOOT_TIP + '"><i class="x-fa fa-power-off"></i> Restart pending</button>' :
                '<button class="rd-btn ghost sm" data-act="restart"><i class="x-fa fa-power-off"></i> Restart</button>') +
            '</div></div>';
    },

    cmdStatus: function (s) {
        var c = { awaiting: 'warn', fetched: 'info', replied: 'ok' }[s] || '';
        return s ? '<span class="rd-pill ' + c + '">' + Rd.util.Ui.esc(s.charAt(0).toUpperCase() + s.slice(1)) + '</span>' : '';
    },

    // ------------------------------------------------------------ Selection and actions

    onCardsClick: function (e) {
        var me = this, card = e.getTarget('.rd-mon-node'), act = e.getTarget('[data-act]'), id;
        if (!card) { return; }
        id = parseInt(card.getAttribute('data-id'), 10);
        if (act && act.getAttribute('data-act') === 'sel') {
            if (act.checked) { me.selected[id] = true; } else { delete me.selected[id]; }
            Ext.fly(card).toggleCls('sel', !!act.checked);
            me.syncSelection();
            return;
        }
        if (!act) { return; }
        switch (act.getAttribute('data-act')) {
            case 'uplink':
                if (me.uplinkOpen[id]) { delete me.uplinkOpen[id]; } else { me.uplinkOpen[id] = true; }
                card.outerHTML = me.cardHtml(me.find(id));
                break;
            case 'restart': me.restart([id]); break;
            case 'cmd': me.command([id], false); break;
            case 'history': me.command([id], true); break;
        }
    },

    selectedIds: function () {
        return Ext.Object.getKeys(this.selected).map(function (k) { return parseInt(k, 10); });
    },

    syncSelection: function () {
        var n = this.selectedIds().length;
        this.lookup('selInfo').setHtml(n ? n + ' selected' : 'Select nodes to act on several');
        this.lookup('restartBtn').setDisabled(!n);
        this.lookup('cmdBtn').setDisabled(!n);
    },

    onRestartSelected: function () {
        this.restart(this.selectedIds());
    },

    onCommandSelected: function () {
        this.command(this.selectedIds(), false);
    },

    names: function (ids) {
        var me = this;
        return ids.map(function (id) { var n = me.find(id); return n ? n.name : '#' + id; });
    },

    /**
     * Restart nodes. restart_nodes flips the reboot flag, so a node that already waits to reboot
     * (until its next heartbeat) is left out: sending it again would call its restart off.
     */
    restart: function (ids) {
        var me = this, U = Rd.util.Ui, M = Rd.view.meshes.MeshMonitor, all = ids.length, names, waiting;
        ids = ids.filter(function (id) { return !M.rebootPending(me.find(id)); });
        waiting = all - ids.length;
        names = me.names(ids);
        if (!ids.length) {
            if (all) { U.toast(all === 1 ? 'That node already restarts at its next heartbeat' : 'These nodes already restart at their next heartbeat'); }
            return;
        }
        U.confirm('Restart', 'Restart <b>' + U.esc(names.join(', ')) + '</b>? ' + (ids.length === 1 ? 'It goes' : 'They go') +
            ' offline for a minute or two, and so do the clients on ' + (ids.length === 1 ? 'it' : 'them') + '.' +
            (waiting ? '<br><br>' + waiting + (waiting === 1 ? ' other node already restarts' : ' other nodes already restart') + ' at the next heartbeat; it is left as it is.' : ''), function (b) {
            if (b !== 'yes') { return; }
            me.api().restartNodes(me.meshId(), ids).then(function () {
                U.toast('Restart sent to ' + names.join(', '));
                me.load();
            }, function (err) {
                U.toast(U.errorText(err, 'Could not restart'));
            });
        });
    },

    command: function (ids, history) {
        var me = this;
        if (!ids.length) { return; }
        Rd.view.meshes.pnlMeshNodeCmd.open({
            nodes   : ids.map(function (id) { var n = me.find(id); return { id: id, name: n ? n.name : '#' + id }; }),
            history : history,
            sent    : function () { me.load(); }
        });
    }
});
