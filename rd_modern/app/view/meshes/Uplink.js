/**
 * How a mesh node or an access point reaches the internet, from what its reports carry
 * (mesh-reports/view_node_details for nodes, aps/index for APs; Classic's "Internet
 * Connection" column):
 *
 *  - a Wi-Fi client uplink (wbw_*): the signal to the upstream access point, its SSID, channel,
 *    link quality, noise, bit rates and packets of the latest report;
 *  - an LTE / 4G uplink (qmi_*): RSSI, RSRP, RSRQ and SINR with how good each is, and the
 *    mobile network;
 *  - Multi-WAN, Ethernet (LAN) or, for a node that is no gateway, through the mesh.
 *
 * badgeHtml gives the short form (a chip; the signal ones coloured by strength and, with
 * `act`, a button that toggles the detail), detailHtml the panel with every field.
 * Classic labelled sent and received both "TX"; here sent is TX ↑ and received RX ↓, seen
 * from the node or AP.
 */
Ext.define('Rd.view.meshes.Uplink', {
    requires: ['Rd.view.meshes.MeshMonitor'],

    statics: {
        KINDS: {
            wifi: ['Wi-Fi client', 'fa-wifi'],
            lte : ['Mobile (LTE)', 'fa-signal'],
            mwan: ['Multi-WAN', 'fa-random'],
            lan : ['Ethernet (LAN)', 'fa-network-wired'],
            mesh: ['Through the mesh', 'fa-share-alt']
        },

        /**
         * wifi, lte, mwan, lan or mesh (a node that is no gateway), or null for a device that never
         * reported (nothing known yet). An AP (ap true) is never 'mesh'.
         */
        kind: function (n, ap) {
            if (n.wbw_signal !== undefined || n.wbw_active) { return 'wifi'; }
            if (n.qmi_rssi !== undefined || n.qmi_active) { return 'lte'; }
            if (n.mwan_active) { return 'mwan'; }
            if (n.state === 'never' || (ap && !n.last_contact && n.state !== 'up')) { return null; }
            return n.gateway === 'no' && !ap ? 'mesh' : 'lan';
        },

        /** Whether there is a reading to show in the detail panel. */
        hasDetail: function (n) {
            return n.wbw_signal !== undefined || n.qmi_rssi !== undefined;
        },

        /** [class, word] for an LTE value from the words the backend gives it (qmi_*_human). */
        lteQuality: function (human) {
            return {
                'Excellent' : ['good', 'Excellent'],
                'Good'      : ['good', 'Good'],
                'Mid Cell'  : ['weak', 'Mid cell'],
                'Cell Edge' : ['poor', 'Cell edge']
            }[human] || ['none', human || 'No reading'];
        },

        /** The network type the modem reports (lte, umts …) as people write it. */
        lteType: function (n) {
            var t = String(n.qmi_type || '').toUpperCase();
            return t || 'Mobile';
        },

        num: function (v) {
            v = parseFloat(v);
            return isNaN(v) ? null : v;
        },

        /** Megabit per second as Classic's view_node_details sends it for wbw (already / 1000). */
        mbps: function (v) {
            v = this.num(v);
            return v ? Ext.util.Format.number(v, '0,000.0').replace(/\.0$/, '') + ' Mb/s' : null;
        },

        count: function (v) {
            v = this.num(v);
            return v === null ? null : Ext.util.Format.number(v, '0,000');
        },

        /**
         * The chip: connection type, and for Wi-Fi / LTE the signal coloured by strength (grey
         * when the device is not online: then it is the last known reading). With opts.act the
         * signal chips are buttons (data-act=uplink) that open the detail; opts.open marks the
         * open one; opts.ap for an access point; opts.compact leaves the words out of the signal
         * chips (for a list column).
         */
        badgeHtml: function (n, opts) {
            opts = opts || {};
            var me = this, U = Rd.util.Ui, M = Rd.view.meshes.MeshMonitor, k = me.kind(n, opts.ap), K = me.KINDS[k], q, v, label, bar, title, tag, stale = n.state !== 'up';
            if (!k) { return '<span class="rd-muted">Not reported yet</span>'; }
            if (k === 'wifi' && n.wbw_signal !== undefined) {
                v = me.num(n.wbw_signal);
                q = M.quality(v);
                label = 'Wi-Fi client';
                bar = Math.max(0, Math.min(1, me.num(n.wbw_signal_bar) || 0));
                title = q[1] + ' signal to ' + (n.wbw_ssid || 'the upstream access point');
            } else if (k === 'lte' && n.qmi_rssi !== undefined) {
                v = me.num(n.qmi_rssi);
                q = me.lteQuality(n.qmi_rssi_human);
                label = me.lteType(n) + (n.qmi_provider_name ? ' · ' + n.qmi_provider_name : '');
                bar = Math.max(0, Math.min(1, me.num(n.qmi_rssi_bar) || 0));
                title = q[1] + ' mobile signal (RSSI)';
            } else {
                return '<span class="rd-uplink plain k-' + k + '"><i class="x-fa ' + K[1] + '"></i><span class="l">' + U.esc(K[0]) + '</span></span>';
            }
            title = label + ': ' + title;
            if (stale) {
                title += ', last known: ' + (n.state === 'never' ? 'not seen yet' : 'it is offline');
            }
            tag = opts.act ? 'button' : 'span';
            return '<' + tag + ' class="rd-uplink u-' + (stale ? 'stale' : q[0]) + (opts.open ? ' open' : '') + '"' +
                (opts.act ? ' type="button" data-act="uplink" aria-expanded="' + (opts.open ? 'true' : 'false') + '"' : '') + ' title="' + U.esc(title) + '">' +
                '<i class="x-fa ' + K[1] + '"></i>' +
                '<span class="v">' + (v !== null ? U.esc(v) + ' <small>dBm</small>' : '—') + '</span>' +
                '<span class="m"><span style="width:' + Math.round(bar * 100) + '%"></span></span>' +
                (opts.compact ? '' : '<span class="l">' + U.esc(label) + '</span>') +
                (opts.act ? '<i class="x-fa fa-chevron-down c"></i>' : '') +
                '</' + tag + '>';
        },

        /** A metre (0–1) with the value and what it means, for the detail panel. */
        meterHtml: function (name, value, unit, q, bar, hint) {
            var U = Rd.util.Ui;
            return '<div class="mtr u-' + q[0] + '"' + (hint ? ' title="' + U.esc(hint) + '"' : '') + '>' +
                '<div class="mh"><span class="k">' + name + '</span><span class="mv">' + (value !== null ? U.esc(value) + (unit ? ' <small>' + unit + '</small>' : '') : '—') +
                ' <span class="w">' + U.esc(q[1]) + '</span></span></div>' +
                '<div class="mb"><span style="width:' + Math.round(Math.max(0, Math.min(1, bar || 0)) * 100) + '%"></span></div></div>';
        },

        factsHtml: function (rows) {
            return '<dl class="uf">' + rows.filter(function (r) { return r; }).map(function (r) {
                return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>';
            }).join('') + '</dl>';
        },

        /** The panel with every field of the latest report, or '' when there is none. */
        detailHtml: function (n) {
            var me = this, U = Rd.util.Ui, M = Rd.view.meshes.MeshMonitor, k = me.kind(n), head, body, when, sig, noise, ch, q, qual, snr, dash = '<span class="rd-muted">Not reported</span>',
                pair = function (tx, rx) {
                    return '<span class="tr"><span title="Sent (TX)">↑ ' + (tx || '—') + '</span><span title="Received (RX)">↓ ' + (rx || '—') + '</span></span>';
                };
            if (k === 'wifi' && n.wbw_signal !== undefined) {
                sig = me.num(n.wbw_signal);
                noise = me.num(n.wbw_noise);
                ch = parseInt(n.wbw_channel, 10);
                qual = me.num(n.wbw_quality);
                snr = sig && noise ? sig - noise : null;
                q = M.quality(sig);
                when = n.wbw_last_contact_human;
                head = '<i class="x-fa fa-wifi"></i><b>Wi-Fi client uplink</b>';
                body = '<div class="um">' + me.meterHtml('Signal', sig, 'dBm', q, me.num(n.wbw_signal_bar), 'Signal strength to the upstream access point') +
                    me.meterHtml('Link quality', qual !== null ? qual + ' / 70' : null, '', qual !== null ? [q[0], Math.round(qual / 70 * 100) + '%'] : ['none', ''], qual !== null ? qual / 70 : 0,
                        'The driver\'s link quality, out of 70') + '</div>' +
                    me.factsHtml([
                        ['Connected to', n.wbw_ssid ? '<b>' + U.esc(n.wbw_ssid) + '</b>' : dash],
                        ['Channel', ch ? ch + ' <span class="rd-muted">· ' + (ch <= 14 ? '2.4 GHz' : ch < 200 ? '5 GHz' : '') + '</span>' : dash],
                        ['TX power', me.num(n.wbw_txpower) !== null ? U.esc(n.wbw_txpower) + ' dBm' : dash],
                        ['Noise', noise ? U.esc(noise) + ' dBm' + (snr !== null ? ' <span class="rd-muted">· SNR ' + snr + ' dB</span>' : '') : dash],
                        ['Bit rate', pair(me.mbps(n.wbw_tx_rate), me.mbps(n.wbw_rx_rate))],
                        ['Packets', pair(me.count(n.wbw_tx_packets), me.count(n.wbw_rx_packets))],
                        ['Expected speed', me.mbps(n.wbw_expected_throughput) || dash]
                    ]);
            } else if (k === 'lte' && n.qmi_rssi !== undefined) {
                when = n.qmi_last_contact_human;
                head = '<i class="x-fa fa-signal"></i><b>' + U.esc(me.lteType(n)) + ' uplink</b>';
                body = (n.qmi_provider_name || n.qmi_mcc ? '<div class="up">' +
                        (n.qmi_provider_logo ? '<img src="' + U.esc(n.qmi_provider_logo) + '" alt="" onerror="this.remove()">' : '<i class="x-fa fa-broadcast-tower"></i>') +
                        '<div><div class="pn">' + U.esc(n.qmi_provider_name || 'Mobile network') + (n.qmi_provider_country ? ' <span class="rd-muted">' + U.esc(n.qmi_provider_country) + '</span>' : '') + '</div>' +
                        (n.qmi_mcc ? '<div class="rd-muted">MCC ' + U.esc(n.qmi_mcc) + ' · MNC ' + U.esc(n.qmi_mnc || '—') + '</div>' : '') + '</div></div>' : '') +
                    '<div class="um">' + [
                        ['RSSI', 'qmi_rssi', 'dBm', 'Received signal strength: the whole channel, noise included'],
                        ['RSRP', 'qmi_rsrp', 'dBm', 'Reference signal received power: how strong the cell is'],
                        ['RSRQ', 'qmi_rsrq', 'dB', 'Reference signal received quality: how clean the signal is'],
                        ['SINR', 'qmi_snr', 'dB', 'Signal to interference and noise']
                    ].map(function (m) {
                        return n[m[1]] !== undefined ? me.meterHtml(m[0], me.num(n[m[1]]), m[2], me.lteQuality(n[m[1] + '_human']), me.num(n[m[1] + '_bar']), m[3]) : '';
                    }).join('') + '</div>';
            } else {
                return '';
            }
            return '<div class="rd-uplink-panel">' +
                '<div class="uh">' + head + '<span class="rd-muted">' + (when ? 'Latest report ' + U.esc(when) : 'Latest report') +
                (n.state !== 'up' ? ' · ' + (n.state === 'never' ? 'not seen yet' : 'offline now, so this may be out of date') : '') + '</span></div>' +
                body + '</div>';
        }
    }
});
