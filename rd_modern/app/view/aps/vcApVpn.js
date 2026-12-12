/** Monitor › VPN tunnels (Rd.view.aps.pnlApVpn). */
Ext.define('Rd.view.aps.vcApVpn', {
    extend  : 'Rd.view.aps.vcApStats',
    alias   : 'controller.vcApVpn',

    requires: ['Rd.view.aps.vcApStats'],

    TYPES: { wg: 'WireGuard', ovpn: 'OpenVPN', ipsec: 'IPsec', zt: 'ZeroTier', gre: 'GRE' },

    fetch: function () {
        return this.api().vpn(this.apId(), this.span);
    },

    /** The newest session, and whether it is up: open and not stale. */
    session: function (i) {
        var s = (i.sessions || [])[0] || null;
        return { s: s, up: !!(s && s.open_session && !s.stale_session) };
    },

    stateHtml: function (i) {
        var x = this.session(i);
        if (!x.s) { return '<span class="rd-pill idle"><span class="rd-dot"></span>Never up</span>'; }
        if (x.up) { return '<span class="rd-pill ok"><span class="rd-dot"></span>Up</span>'; }
        return '<span class="rd-pill off"><span class="rd-dot"></span>Down</span>';
    },

    kpis: function (items) {
        var me = this, U = Rd.util.Ui, up = items.filter(function (i) { return me.session(i).up; }).length, rx = 0, tx = 0;
        items.forEach(function (i) { rx += parseFloat((i.totals || {}).rx_bytes) || 0; tx += parseFloat((i.totals || {}).tx_bytes) || 0; });
        return [
            ['fa-key', 'Tunnels', items.length, up + ' up now', up < items.length ? 'warn' : 'ok'],
            ['fa-exchange-alt', 'Data', U.bytes(rx + tx), U.bytes(rx) + ' received · ' + U.bytes(tx) + ' sent']
        ];
    },

    emptyHtml: function () {
        return Rd.view.aps.vcApMon.placeholderHtml('fa-key', 'No VPN connections',
            'This access point has no VPN connections. Add them under Configure › VPN connections.');
    },

    cardHtml: function (i) {
        var U = Rd.util.Ui, x = this.session(i), t = i.totals || {};
        return '<div class="h"><i class="x-fa fa-key"></i><b>' + U.esc(i.name) + '</b>' + this.stateHtml(i) + '</div>' +
            '<div class="s">' + U.esc(this.TYPES[i.vpn_type] || i.vpn_type || '') + '</div>' +
            '<div class="s rd-muted">' + (x.s ? 'Last contact ' + U.esc(x.s.last_contact_in_words || '') : 'No session yet') + '</div>' +
            '<div class="n">' + U.bytes(t.total_bytes) + '</div>';
    },

    chartItems: function (i) {
        return (i.graph_items || []).map(function (g) { return { time_unit: g.time_unit, data_in: g.rx_bytes, data_out: g.tx_bytes }; });
    },

    chartHead: function (i) {
        var A = Rd.view.aps.vcApMon;
        return '<b>' + Rd.util.Ui.esc(i.name) + ' over ' + Rd.view.meshes.MeshMonitor.spanText(this.span) + '</b>' + A.legendHtml('Received', 'Sent');
    },

    detailHtml: function (i) {
        var U = Rd.util.Ui, A = Rd.view.aps.vcApMon, x = this.session(i), s = x.s, t = i.totals || {}, rows = [
            ['Type', U.esc(this.TYPES[i.vpn_type] || i.vpn_type || '')],
            ['State', this.stateHtml(i) + (s && s.stale_session && s.open_session ? ' <span class="rd-muted">last report ' + U.esc(s.last_contact_in_words || '') + '</span>' : '')],
            ['In the span', '↓ ' + U.bytes(t.rx_bytes) + ' &nbsp; ↑ ' + U.bytes(t.tx_bytes)]
        ];
        if (s) {
            rows.push(['Session started', U.esc(s.starttime || '')]);
            rows.push(['Session time', A.duration(s.sessiontime)]);
            rows.push(['Session data', '↓ ' + U.bytes(s.rx_bytes) + ' &nbsp; ↑ ' + U.bytes(s.tx_bytes)]);
            if (s.stoptime) { rows.push(['Stopped', U.esc(s.stoptime)]); }
        }
        return '<div class="rd-mon-cardh"><b>Details</b></div><div class="rd-facts">' + rows.map(function (r) {
            return '<div class="f"><span class="k">' + r[0] + '</span><span class="v">' + r[1] + '</span></div>';
        }).join('') + '</div>';
    }
});
