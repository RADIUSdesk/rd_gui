/** Monitor › WAN stats (Rd.view.aps.pnlApWan). */
Ext.define('Rd.view.aps.vcApWan', {
    extend  : 'Rd.view.aps.vcApStats',
    alias   : 'controller.vcApWan',

    requires: ['Rd.view.aps.vcApStats'],

    wanSpan: 'small',

    SPAN_TEXT: { small: 'the last 15 minutes', medium: 'the last 30 minutes', large: 'the last hour' },

    ICONS: { ethernet: 'fa-network-wired', lte: 'fa-signal', wifi: 'fa-wifi' },

    TYPES: { ethernet: 'Ethernet', lte: 'LTE', wifi: 'Wi-Fi client' },

    onWanSpan: function (seg, v) {
        if (!v || v === this.wanSpan) { return; }
        this.wanSpan = v;
        this.load();
    },

    fetch: function () {
        var me = this;
        return me.api().wan(me.apId(), me.wanSpan).then(function (r) {
            me.meta = r.meta;
            return r.items;
        });
    },

    apDown: function () {
        var page = this.getView().up('pnlSidePage'), a = page && page.getController().item;
        return !!(a && a.state !== 'up');
    },

    stateHtml: function (i) {
        var s = i.status;
        if (i.enabled === false) { return '<span class="rd-pill idle"><span class="rd-dot"></span>Off</span>'; }
        // The AP is offline: this is only what it said last
        if (this.apDown()) { return '<span class="rd-pill idle" title="What the access point last reported"><span class="rd-dot"></span>Was ' + Rd.util.Ui.esc(s || 'unknown') + '</span>'; }
        if (s === 'online') { return '<span class="rd-pill ok"><span class="rd-dot"></span>Online</span>'; }
        if (s === 'offline' || i.up === false) { return '<span class="rd-pill off"><span class="rd-dot"></span>Offline</span>'; }
        return '<span class="rd-pill warn"><span class="rd-dot"></span>' + Rd.util.Ui.esc(s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Unknown') + '</span>';
    },

    useHtml: function (i) {
        var p = parseFloat(i.traffic_percent);
        return p ? '<span class="rd-tag ok">In use · ' + p + '%</span>' : '';
    },

    /** The state is what mwan3 last reported: say when, for an AP that went quiet. */
    reported: function () {
        var page = this.getView().up('pnlSidePage'), a = page && page.getController().item;
        return this.apDown() && a.last_contact_human ? ' · as reported ' + Rd.util.Ui.esc(a.last_contact_human) : '';
    },

    kpis: function (items) {
        var U = Rd.util.Ui, on = items.filter(function (i) { return i.status === 'online'; }).length, inUse = items.filter(function (i) { return parseFloat(i.traffic_percent) > 0; }),
            rx = 0, tx = 0;
        items.forEach(function (i) { rx += parseFloat((i.traffic_totals || {}).data_in) || 0; tx += parseFloat((i.traffic_totals || {}).data_out) || 0; });
        return [
            ['fa-network-wired', 'Interfaces', items.length, on + ' online' + this.reported(), this.apDown() ? '' : on < items.length ? 'warn' : 'ok'],
            ['fa-route', 'In use', inUse.length ? U.esc(inUse.map(function (i) { return i.name; }).join(', ')) : '—', inUse.length ? (this.apDown() ? 'carried the traffic' : 'carry the traffic now') : 'mwan3 sends traffic nowhere'],
            ['fa-exchange-alt', 'Data', U.bytes(rx + tx), U.bytes(rx) + ' received · ' + U.bytes(tx) + ' sent in ' + this.SPAN_TEXT[this.wanSpan].replace('the last ', '')]
        ];
    },

    emptyHtml: function () {
        return Rd.view.aps.vcApMon.placeholderHtml('fa-network-wired', 'No WAN stats',
            'This access point has no Multi-WAN profile, or it has not reported on its WAN interfaces yet.');
    },

    cardHtml: function (i) {
        var U = Rd.util.Ui, t = i.traffic_totals || {};
        return '<div class="h"><i class="x-fa ' + (this.ICONS[i.type] || 'fa-globe') + '"></i><b>' + U.esc(i.name) + '</b>' + this.stateHtml(i) + '</div>' +
            '<div class="s">' + U.esc(this.TYPES[i.type] || i.type || '') + ' · ' + U.esc(i.policy_role === 'active' ? 'Primary' : i.policy_role === 'standby' ? 'Standby' : (i.policy_role || '')) +
            (i.metric ? ' · metric ' + i.metric : '') + '</div>' +
            (i.ipv4_address ? '<div class="s mono">' + U.esc(i.ipv4_address) + '</div>' : '') +
            '<div class="n">' + U.bytes(t.data_total) + ' ' + this.useHtml(i) + '</div>';
    },

    chartItems: function (i) {
        return (i.graph_traffic_items || []).map(function (g) { return { time_unit: g.time_unit, data_in: g.delta_rx_bytes, data_out: g.delta_tx_bytes }; });
    },

    chartHead: function (i) {
        return '<b>' + Rd.util.Ui.esc(i.name) + ' over ' + this.SPAN_TEXT[this.wanSpan] + '</b>' + Rd.view.aps.vcApMon.legendHtml('Received', 'Sent');
    },

    detailHtml: function (i) {
        var U = Rd.util.Ui, A = Rd.view.aps.vcApMon, rows = [
            ['State', this.stateHtml(i) + ' ' + this.useHtml(i)],
            ['Role', U.esc(i.policy_role === 'active' ? 'Primary' : i.policy_role === 'standby' ? 'Standby (fail over)' : (i.policy_role || '—'))],
            ['Tracking', U.esc(i.tracking || '—') + (i.score !== undefined ? ' <span class="rd-muted">· score ' + U.esc(i.score) + '</span>' : '')],
            ['Online', i.online ? A.duration(i.online) : '—'],
            ['Interface up', i.uptime ? A.duration(i.uptime) : '—']
        ], lte = i.lte_first_signal, wifi = i.wifi_first_signal;
        if (i.ipv4_address) { rows.push(['IPv4', '<span class="mono">' + U.esc(i.ipv4_address) + '</span>']); }
        if (i.ipv6_address) { rows.push(['IPv6', '<span class="mono">' + U.esc(i.ipv6_address) + '</span>']); }
        (i.track_ip || []).forEach(function (t) {
            rows.push(['Ping ' + U.esc(t.ip), (t.status === 'up' ? 'Up' : U.esc(t.status || '')) + ' · ' + U.esc(t.latency) + ' ms · ' + U.esc(t.packetloss) + '% loss']);
        });
        if (i.sqm_profile) { rows.push(['SQM', U.esc(i.sqm_profile.name)]); }
        if (lte) {
            rows.push(['LTE signal', ['rssi', 'rsrp', 'rsrq', 'snr'].filter(function (k) { return lte['qmi_' + k] !== undefined && lte['qmi_' + k] !== null; }).map(function (k) {
                return k.toUpperCase() + ' ' + U.esc(Math.round(parseFloat(lte['qmi_' + k]) * 10) / 10);
            }).join(' · ') || '—']);
            if (lte.qmi_mcc) { rows.push(['Network', 'MCC ' + U.esc(lte.qmi_mcc) + ' · MNC ' + U.esc(lte.qmi_mnc) + (lte.qmi_type ? ' · ' + U.esc(lte.qmi_type) : '')]); }
        }
        if (wifi) {
            rows.push(['Wi-Fi signal', Rd.view.meshes.MeshMonitor.signalHtml(Math.round(parseFloat(wifi.signal)))]);
            if (wifi.bitrate) { rows.push(['Bit rate', U.esc(Math.round(parseFloat(wifi.bitrate))) + ' Mb/s']); }
        }
        return '<div class="rd-mon-cardh"><b>Details</b></div><div class="rd-facts">' + rows.map(function (r) {
            return '<div class="f"><span class="k">' + r[0] + '</span><span class="v">' + r[1] + '</span></div>';
        }).join('') + '</div>';
    }
});
