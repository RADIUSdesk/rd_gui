/** Monitor › Bandwidth (Rd.view.aps.pnlApBandwidth). */
Ext.define('Rd.view.aps.vcApBandwidth', {
    extend  : 'Rd.view.aps.vcApMon',
    alias   : 'controller.vcApBandwidth',

    requires: ['Rd.view.aps.vcApMon'],

    TYPES: { nat: 'NAT + DHCP', bridge: 'Bridge', captive_portal: 'Captive portal', tagged_bridge: 'Tagged bridge', tagged_bridge_l3: 'Layer 3 tagged bridge',
        openvpn_bridge: 'OpenVPN bridge', pppoe_server: 'PPPoE server' },

    init: function () {
        var me = this;
        me.exitId = -1;
        me.f = {};
        ['clients', 'protocols', 'filters'].forEach(function (r) {
            me.lookup(r).on('painted', function (c) { c.el.on('click', me.onPick, me); }, me, { single: true });
        });
        me.callParent();
    },

    /** The exits that collect stats (once; again after a reload by hand). */
    loadIfaces: function () {
        var me = this, U = Rd.util.Ui;
        if (!me.ifaces) {
            me.ifaces = me.api().bandwidthInterfaces(me.apId()).then(function (items) {
                if (me.destroyed) { return items; }
                me.quietIface = true;
                me.lookup('iface').setOptions(items.map(function (i) {
                    var to = (i.connects_with || []).map(function (c) { return c.name; }).join(', ');
                    return { text: i.id === -1 ? 'All exit points' : (me.TYPES[i.type] || i.type) + (i.vlan ? ' · VLAN ' + i.vlan : '') + (to ? ' — ' + to : ''), value: i.id };
                }));
                me.lookup('iface').setValue(me.exitId);
                me.lookup('iface').setHidden(items.length < 3);      // All + one: nothing to pick
                me.quietIface = false;
                return items;
            }, function (err) { me.ifaces = null; throw err; });
        }
        return me.ifaces;
    },

    onIfaceChange: function (f, v) {
        if (this.quietIface || v === null || v === this.exitId) { return; }
        this.exitId = v;
        this.f = {};
        this.load();
    },

    onReload: function () {
        this.ifaces = null;
        this.callParent();
    },

    load: function () {
        var me = this, token = {}, f = me.f;
        me.token = token;
        me.busy(true);
        me.loadIfaces().then(function (ifaces) {
            if (!ifaces.length) { return null; }
            return me.api().bandwidth(me.apId(), {
                span: me.span, exitId: me.exitId, mac: f.mac, macId: f.macId, macProtocol: f.macProtocol, protocol: f.protocol, protocolMacId: f.protocolMacId
            });
        }).then(function (data) {
            if (me.destroyed || me.token !== token) { return; }
            me.busy(false);
            me.loaded = true;
            me.data = data;
            me.renderAll();
        }, function (err) {
            if (me.destroyed || me.token !== token) { return; }
            me.busy(false);
            me.fail(err, 'the bandwidth report', me.lookup('empty'));
            me.lookup('empty').show();
        });
    },

    renderAll: function () {
        var me = this, d = me.data, none = !d;
        ['kpis', 'chartBox', 'tops'].forEach(function (r) { me.lookup(r).setHidden(none); });
        me.lookup('empty').setHidden(!none);
        if (none) {
            me.lookup('filters').hide();
            me.renderNone();
            return;
        }
        me.renderFilters();
        me.renderKpis();
        me.renderTops();
        me.lookup('chartHead').setHtml('<b>' + Rd.util.Ui.esc(me.filterText() || 'Data') + ' over ' + Rd.view.meshes.MeshMonitor.spanText(me.span) + '</b>' +
            Rd.view.aps.vcApMon.legendHtml('In', 'Out'));
        Rd.view.meshes.MeshMonitor.fillChart(me.lookup('chart'), me.lookup('chartEmpty'), (d.graph || {}).items);
    },

    renderNone: function () {
        var me = this, page = me.getView().up('pnlSidePage'), a = page && page.getController().item,
            P = Rd.getApplication().getController('cApProfiles'), link = a && a.ap_profile_id ? ' (<a href="#' + P.pageHash(a.ap_profile_id, 'exits') + '">its Exit points</a>)' : '';
        me.lookup('empty').setHtml(Rd.view.aps.vcApMon.placeholderHtml('fa-tachometer-alt', 'No bandwidth stats',
            'None of the exit points of this access point’s profile collects network stats. Turn on <b>Collect network stats</b> on an exit point' + link +
            ' to see the traffic of the clients behind it here.'));
    },

    /** What the report is narrowed to, in words. */
    filterText: function () {
        var f = this.f;
        if (f.protocol) { return f.protocol + (f.protocolMacName ? ' of ' + f.protocolMacName : ''); }
        if (f.mac) { return (f.macName || f.mac) + (f.macProtocol ? ', ' + f.macProtocol : ''); }
        return '';
    },

    renderFilters: function () {
        var f = this.f, U = Rd.util.Ui, chips = [];
        if (f.mac) { chips.push(['mac', 'Client ' + (f.macName || f.mac)]); }
        if (f.macProtocol) { chips.push(['macProtocol', 'Protocol ' + f.macProtocol]); }
        if (f.protocol) { chips.push(['protocol', 'Protocol ' + f.protocol]); }
        if (f.protocolMacId) { chips.push(['protocolMacId', 'Client ' + (f.protocolMacName || '')]); }
        this.lookup('filters').setHidden(!chips.length);
        this.lookup('filters').setHtml('<span class="rd-muted">Showing</span> ' + chips.map(function (c) {
            return '<button class="rd-chipf" data-clear="' + c[0] + '" title="Show all again">' + U.esc(c[1]) + ' <i class="x-fa fa-times"></i></button>';
        }).join('') + ' <button class="rd-linkbtn" data-clear="all">Show everything</button>');
    },

    renderKpis: function () {
        var U = Rd.util.Ui, s = this.data.summary || {}, N = function (v) { return Ext.util.Format.number(parseFloat(v) || 0, '0,000'); },
            num = function (v) { return /^\d+$/.test(String(v)) ? N(v) : '—'; };
        this.lookup('kpis').setHtml(Rd.view.aps.vcApMon.kpisHtml([
            ['fa-exchange-alt', 'Data', U.bytes(s.data_total), U.bytes(s.data_in) + ' in · ' + U.bytes(s.data_out) + ' out'],
            ['fa-box', 'Packets', N(s.packets_total), N(s.packets_in) + ' in · ' + N(s.packets_out) + ' out'],
            ['fa-laptop', 'Clients', num(s.client_count), 'with traffic'],
            ['fa-project-diagram', 'Protocols', num(s.proto_count), 'seen']
        ]));
    },

    renderTops: function () {
        var me = this, U = Rd.util.Ui, M = Rd.view.meshes.MeshMonitor, f = me.f, d = me.data,
            clients = d.top_traffic || [], protos = d.top_protocol || [], cmax = 0, pmax = 0, LIMIT = 15;
        clients.forEach(function (c) { cmax = Math.max(cmax, parseFloat(c.data_total) || 0); });
        protos.forEach(function (p) { pmax = Math.max(pmax, parseFloat(p.data_total) || 0); });
        me.lookup('clients').setHtml('<div class="rd-mon-cardh"><b>Clients</b><span class="rd-muted">' +
            (f.protocol ? 'using ' + U.esc(f.protocol) : 'most data first') + '</span></div>' + (clients.length ? '<div class="rd-mon-shares">' + clients.slice(0, LIMIT).map(function (c) {
            var on = f.mac === c.mac || String(f.protocolMacId) === String(c.mac_address_id);
            return '<a class="rd-mon-sh' + (on ? ' on' : '') + '" data-client="' + U.esc(c.mac_address_id) + '" title="' + (f.protocol ? 'Only this client' : 'Its protocols') + '">' +
                '<span class="n">' + U.esc(c.alias || c.mac) + (c.ip ? ' <span class="rd-muted">' + U.esc(c.ip) + '</span>' : '') + '</span>' + M.shareHtml(cmax ? (parseFloat(c.data_total) || 0) / cmax : 0, U.bytes(c.data_total)) + '</a>';
        }).join('') + '</div>' + (clients.length > LIMIT ? '<p class="rd-muted rd-mon-none">And ' + (clients.length - LIMIT) + ' more.</p>' : '') :
            '<p class="rd-muted rd-mon-none">No client traffic in ' + M.spanText(me.span) + '.</p>'));
        me.lookup('protocols').setHtml('<div class="rd-mon-cardh"><b>Protocols</b><span class="rd-muted">' +
            (f.mac ? 'of ' + U.esc(f.macName || f.mac) : 'most data first') + '</span></div>' + (protos.length ? '<div class="rd-mon-shares">' + protos.slice(0, LIMIT).map(function (p) {
            var on = f.protocol === p.layer7 || f.macProtocol === p.layer7;
            return '<a class="rd-mon-sh' + (on ? ' on' : '') + '" data-proto="' + U.esc(p.layer7) + '" title="' + (f.mac ? 'Only this protocol' : 'Its clients') + '">' +
                '<span class="n">' + U.esc(p.layer7 || 'Unknown') + (p.proto ? ' <span class="rd-muted">' + U.esc(String(p.proto).toUpperCase()) + (p.port ? ' ' + U.esc(p.port) : '') + '</span>' : '') + '</span>' +
                M.shareHtml(pmax ? (parseFloat(p.data_total) || 0) / pmax : 0, U.bytes(p.data_total)) + '</a>';
        }).join('') + '</div>' + (protos.length > LIMIT ? '<p class="rd-muted rd-mon-none">And ' + (protos.length - LIMIT) + ' more.</p>' : '') :
            '<p class="rd-muted rd-mon-none">No protocols in ' + M.spanText(me.span) + '.</p>'));
    },

    /** Drill down (client → its protocols, protocol → its clients) or clear a filter. */
    onPick: function (e) {
        var me = this, f = me.f, d = me.data || {}, el, v, c;
        if ((el = e.getTarget('[data-clear]'))) {
            v = el.getAttribute('data-clear');
            if (v === 'all' || v === 'mac' || v === 'protocol') {
                me.f = {};
            } else if (v === 'macProtocol') {
                delete f.macProtocol;
            } else if (v === 'protocolMacId') {
                delete f.protocolMacId; delete f.protocolMacName;
            }
            me.load();
            return;
        }
        if ((el = e.getTarget('[data-client]'))) {
            v = el.getAttribute('data-client');
            c = Ext.Array.findBy(d.top_traffic || [], function (x) { return String(x.mac_address_id) === v; });
            if (!c) { return; }
            if (f.protocol) {
                if (String(f.protocolMacId) === v) { delete f.protocolMacId; delete f.protocolMacName; } else { f.protocolMacId = c.mac_address_id; f.protocolMacName = c.alias || c.mac; }
            } else if (f.mac === c.mac) {
                me.f = {};
            } else {
                me.f = { mac: c.mac, macId: c.mac_address_id, macName: c.alias || c.mac };
            }
            me.load();
            return;
        }
        if ((el = e.getTarget('[data-proto]'))) {
            v = el.getAttribute('data-proto');
            if (f.mac) {
                if (f.macProtocol === v) { delete f.macProtocol; } else { f.macProtocol = v; }
            } else if (f.protocol === v) {
                me.f = {};
            } else {
                me.f = { protocol: v };
            }
            me.load();
        }
    },

    onTheme: function () {
        Rd.view.meshes.MeshMonitor.colorChart(this.lookup('chart'));
    }
});
