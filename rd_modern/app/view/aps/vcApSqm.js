/** Monitor › SQM stats (Rd.view.aps.pnlApSqm). */
Ext.define('Rd.view.aps.vcApSqm', {
    extend  : 'Rd.view.aps.vcApStats',
    alias   : 'controller.vcApSqm',

    requires: ['Rd.view.aps.vcApStats'],

    fetch: function () {
        return this.api().sqm(this.apId(), this.span);
    },

    TYPES: { nat: 'NAT + DHCP', bridge: 'Bridge', captive_portal: 'Captive portal', tagged_bridge: 'Tagged bridge', tagged_bridge_l3: 'Layer 3 tagged bridge',
        openvpn_bridge: 'OpenVPN bridge', pppoe_server: 'PPPoE server' },

    exitName: function (i) {
        return (this.TYPES[i.type] || Rd.util.Ui.esc(i.type)) + (parseInt(i.vlan, 10) ? ' · VLAN ' + i.vlan + (i.vlan_internal ? ' (internal)' : '') : '');
    },

    serves: function (i) {
        return (i.ap_profile_exit_ap_profile_entries || []).map(function (l) {
            return l.ap_profile_entry ? l.ap_profile_entry.name : String(l.ap_profile_entry_id) === '0' ? 'LAN' : '';
        }).filter(function (n) { return n; });
    },

    limits: function (i) {
        var p = i.sqm_profile || {};
        return '↓ ' + Rd.util.Ui.esc(p.download + ' ' + (p.download_suffix || '')) + ' · ↑ ' + Rd.util.Ui.esc(p.upload + ' ' + (p.upload_suffix || ''));
    },

    kpis: function (items) {
        var U = Rd.util.Ui, t = { bytes: 0, packets: 0, drops: 0, overlimits: 0 };
        items.forEach(function (i) {
            Ext.Object.each(t, function (k) { t[k] += parseFloat((i.totals || {})[k]) || 0; });
        });
        return [
            ['fa-sliders-h', 'Shaped exits', items.length, ''],
            ['fa-exchange-alt', 'Through the shapers', U.bytes(t.bytes), Ext.util.Format.number(t.packets, '0,000') + ' packets'],
            ['fa-trash-alt', 'Dropped', Ext.util.Format.number(t.drops, '0,000'), 'packets, to keep the queue short', t.drops ? 'warn' : ''],
            ['fa-tachometer-alt', 'Over the limit', Ext.util.Format.number(t.overlimits, '0,000'), 'times traffic hit the limit']
        ];
    },

    emptyHtml: function () {
        return Rd.view.aps.vcApMon.placeholderHtml('fa-sliders-h', 'No SQM on this access point',
            'None of the exit points of its profile applies an SQM profile. Turn on <b>Apply SQM profile</b> on an exit point (the profile’s Configure › Exit points) to shape its traffic and see the stats here.');
    },

    cardHtml: function (i) {
        var U = Rd.util.Ui, t = i.totals || {}, s = this.serves(i);
        return '<div class="h"><i class="x-fa fa-sliders-h"></i><b>' + U.esc((i.sqm_profile || {}).name || 'SQM') + '</b></div>' +
            '<div class="s">' + this.exitName(i) + '</div>' +
            '<div class="s">' + this.limits(i) + '</div>' +
            (s.length ? '<div class="s rd-muted">For ' + U.esc(s.join(', ')) + '</div>' : '') +
            '<div class="n">' + U.bytes(t.bytes) + (parseFloat(t.drops) ? ' <span class="rd-tag warn">' + t.drops + ' dropped</span>' : '') + '</div>';
    },

    chartItems: function (i) {
        return (i.graph_items || []).map(function (g) { return { time_unit: g.time_unit, data_in: g.bytes, data_out: 0 }; });
    },

    chartHead: function (i) {
        return '<b>Through ' + Rd.util.Ui.esc((i.sqm_profile || {}).name || 'the shaper') + ' over ' + Rd.view.meshes.MeshMonitor.spanText(this.span) + '</b>';
    },

    detailHtml: function (i) {
        var U = Rd.util.Ui, t = i.totals || {}, g = i.graph_items || [], N = function (v) { return Ext.util.Format.number(parseFloat(v) || 0, '0,000'); },
            avg = g.filter(function (x) { return parseFloat(x.avg_delay_us) > 0; }), peak = 0, backlog = 0, rows;
        g.forEach(function (x) {
            peak = Math.max(peak, parseFloat(x.peak_delay_us) || 0);
            backlog = Math.max(backlog, parseFloat(x.backlog) || 0);
        });
        avg = avg.length ? avg.reduce(function (n, x) { return n + parseFloat(x.avg_delay_us); }, 0) / avg.length : 0;
        rows = [
            ['Exit point', this.exitName(i)],
            ['Limits', this.limits(i)],
            ['Packets', N(t.packets)],
            ['Dropped', N(t.drops) + ' packets'],
            ['Over the limit', N(t.overlimits) + ' times'],
            ['Queue delay', avg ? (avg / 1000).toFixed(1) + ' ms average · ' + (peak / 1000).toFixed(1) + ' ms peak' : '—'],
            ['Largest backlog', backlog ? U.bytes(backlog) : '—']
        ];
        return '<div class="rd-mon-cardh"><b>Details</b></div><div class="rd-facts">' + rows.map(function (r) {
            return '<div class="f"><span class="k">' + r[0] + '</span><span class="v">' + r[1] + '</span></div>';
        }).join('') + '</div>';
    }
});
