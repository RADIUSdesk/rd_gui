/** SSID ↔ Device and Node ↔ Device (Rd.view.meshes.pnlMeshDevices). */
Ext.define('Rd.view.meshes.vcMeshDevices', {
    extend  : 'Rd.view.meshes.vcMeshMonitor',
    alias   : 'controller.vcMeshDevices',

    requires: ['Rd.view.meshes.vcMeshMonitor'],

    init: function () {
        var me = this;
        me.by = me.getView().getBy();
        me.filterId = -1;
        me.lookup('list').on('painted', function (c) {
            c.el.on('click', me.onListClick, me);
            c.el.on('keydown', function (e) {
                if (e.getKey() === e.ENTER) { me.onListClick(e); }
            });
        }, me, { single: true });
        me.callParent();
    },

    isNode: function () {
        return this.by === 'node';
    },

    /** The SSIDs or nodes for the filter (once; again after a reload by hand). */
    loadChoices: function () {
        var me = this, api = me.api(), id = me.meshId();
        if (!me.choices) {
            me.choices = (me.isNode() ? api.meshNodes(id) : api.entries(id)).then(function (items) {
                if (me.destroyed) { return []; }
                items = items.map(function (i) { return { id: i.id, name: i.name }; });
                me.quietFilter = true;
                me.lookup('filter').setOptions([{ text: me.isNode() ? 'All nodes' : 'All SSIDs', value: -1 }].concat(items.map(function (i) {
                    return { text: i.name, value: i.id };
                })));
                me.lookup('filter').setValue(me.filterId);
                me.quietFilter = false;
                return items;
            }, function () { me.choices = null; return []; });
        }
        return me.choices;
    },

    onFilterChange: function (f, v) {
        if (this.quietFilter || v === null || v === this.filterId) { return; }
        this.filterId = v;
        this.load();
    },

    onReload: function () {
        this.choices = null;
        this.callParent();
    },

    load: function () {
        var me = this, api = me.api(), id = me.meshId(), span = me.span, token = {};
        me.token = token;
        me.busy(true);
        Ext.Promise.all([
            api.devices(id, me.by, span),
            // With no SSID / node to filter on, usage-for-ssid filters on nothing and sums every
            // mesh on the server: ask only when there is something
            me.loadChoices().then(function (choices) {
                return choices.length ? api.usage(id, { by: me.by, span: span, entryId: me.filterId, nodeId: me.filterId }) : {};
            })
        ]).then(function (r) {
            if (me.destroyed || me.token !== token) { return; }
            me.busy(false);
            me.loaded = true;
            me.report = r[1];
            me.rows = me.withVendors(r[0], r[1]);
            me.renderAll();
        }, function (err) {
            if (me.destroyed || me.token !== token) { return; }
            me.busy(false);
            me.fail(err, 'the devices', me.lookup('list'));
        });
    },

    /** The lists leave vendor empty; the usage report's top ten has it for the busiest devices. */
    withVendors: function (rows, rep) {
        var v = {};
        (rep.top_ten || []).forEach(function (t) {
            if (t.vendor && String(t.vendor).trim() !== 'Unknown') { v[String(t.mac).toLowerCase()] = String(t.vendor).trim(); }
        });
        rows.forEach(function (d) {
            if (!d.vendor && v[String(d.mac).toLowerCase()]) { d.vendor = v[String(d.mac).toLowerCase()]; }
        });
        return rows;
    },

    onTheme: function () {
        Rd.view.meshes.MeshMonitor.colorChart(this.lookup('chart'));
    },

    // ------------------------------------------------------------ Rendering

    /** The rows the filter keeps (the list endpoints have every SSID / node). */
    visibleRows: function () {
        var me = this, key = me.isNode() ? 'node_id' : 'mesh_entry_id';
        return (me.rows || []).filter(function (d) {
            return me.filterId === -1 || d[key] === me.filterId;
        });
    },

    renderAll: function () {
        var me = this, M = Rd.view.meshes.MeshMonitor, rep = me.report || {};
        me.lookup('chartHead').setHtml('<b>Data over ' + M.spanText(me.span) + '</b>' +
            '<span class="rd-mon-legend"><i class="sw in"></i>In <i class="sw out"></i>Out</span>');
        me.renderKpis();
        me.renderShare();
        me.renderList();
        M.fillChart(me.lookup('chart'), me.lookup('chartEmpty'), (rep.graph || {}).items);     // Last: the rows above settle first
    },

    renderKpis: function () {
        var me = this, U = Rd.util.Ui, M = Rd.view.meshes.MeshMonitor, t = (me.report || {}).totals || {}, rows = me.visibleRows(),
            macs = {}, now = {}, weak = {}, top = ((me.report || {}).top_ten || [])[0];
        rows.forEach(function (d) {
            macs[d.mac] = true;
            if (d.state === 'up') { now[d.mac] = true; }
            if (['weak', 'poor'].indexOf(M.quality(d.signal_avg)[0]) !== -1) { weak[d.mac] = true; }
        });
        me.lookup('kpis').setHtml([
            ['fa-exchange-alt', 'Data', U.bytes(t.data_total), U.bytes(t.data_in) + ' in · ' + U.bytes(t.data_out) + ' out'],
            ['fa-mobile-alt', 'Devices', Object.keys(macs).length, Object.keys(now).length + ' connected now'],
            ['fa-signal', 'Weak signal', Object.keys(weak).length, 'average below −70 dBm', Object.keys(weak).length ? 'warn' : ''],
            ['fa-trophy', 'Most data', top ? U.esc(top.alias || top.name || top.mac) : '—', top ? U.bytes(top.data_total) + (top.vendor && top.vendor !== 'Unknown' ? ' · ' + U.esc(top.vendor.trim()) : '') : 'Nobody yet']
        ].map(function (k) {
            return '<div class="rd-kpi' + (k[4] ? ' ' + k[4] : '') + '"><div class="k"><i class="x-fa ' + k[0] + '"></i>' + k[1] + '</div>' +
                '<div class="v">' + k[2] + '</div><div class="s">' + k[3] + '</div></div>';
        }).join(''));
    },

    /** Where the data went: per node (the report's node_data) or per SSID (summed from the rows). */
    renderShare: function () {
        var me = this, U = Rd.util.Ui, M = Rd.view.meshes.MeshMonitor, parts = [], max = 0, by = {};
        if (me.isNode()) {
            parts = ((me.report || {}).node_data || []).map(function (n) { return { id: n.node_id, name: n.name, total: parseFloat(n.data_total) || 0 }; });
        } else {
            (me.rows || []).forEach(function (d) {
                var p = by[d.mesh_entry_id] = by[d.mesh_entry_id] || { id: d.mesh_entry_id, name: d.name, total: 0 };
                p.total += (parseFloat(d.tx_bytes) || 0) + (parseFloat(d.rx_bytes) || 0);
            });
            parts = Ext.Object.getValues(by);
        }
        parts.sort(function (a, b) { return b.total - a.total; });
        parts.forEach(function (p) { max = Math.max(max, p.total); });
        me.lookup('share').setHtml('<div class="rd-mon-cardh"><b>Per ' + (me.isNode() ? 'node' : 'SSID') + '</b></div>' + (parts.length ? '<div class="rd-mon-shares">' + parts.map(function (p) {
            return '<a class="rd-mon-sh' + (me.filterId === p.id ? ' on' : '') + '" data-pick="' + p.id + '" title="Show only ' + U.esc(p.name) + '">' +
                '<span class="n">' + U.esc(p.name) + '</span>' + M.shareHtml(max ? p.total / max : 0, U.bytes(p.total)) + '</a>';
        }).join('') + '</div>' : '<p class="rd-muted rd-mon-none">No data in ' + M.spanText(me.span) + '.</p>'));
        if (!me.shareBound) {
            me.shareBound = true;
            me.lookup('share').el.on('click', function (e) {
                var a = e.getTarget('[data-pick]'), v;
                if (!a) { return; }
                v = parseInt(a.getAttribute('data-pick'), 10);
                me.lookup('filter').setValue(me.filterId === v ? -1 : v);
            });
        }
    },

    sorted: function (rows) {
        var s = this.lookup('sortSeg').getValue(), seen = function (d) { return d.state === 'up' ? 1e15 : (Date.parse(d.l_modified) || 0); };
        return rows.slice().sort(function (a, b) {
            if (s === 'signal') {
                return (parseFloat(a.signal_avg) || 0) - (parseFloat(b.signal_avg) || 0);
            }
            if (s === 'seen') {
                return seen(b) - seen(a);
            }
            return ((parseFloat(b.tx_bytes) || 0) + (parseFloat(b.rx_bytes) || 0)) - ((parseFloat(a.tx_bytes) || 0) + (parseFloat(a.rx_bytes) || 0));
        });
    },

    renderList: function () {
        var me = this, U = Rd.util.Ui, M = Rd.view.meshes.MeshMonitor, q = (me.lookup('search').getValue() || '').trim().toLowerCase(),
            groupKey = me.isNode() ? 'node_id' : 'mesh_entry_id', groups = [], byKey = {}, rows;
        if (!me.rows) { return; }
        rows = me.visibleRows().filter(function (d) {
            return !q || [d.mac, d.alias, d.vendor].some(function (v) { return v && String(v).toLowerCase().indexOf(q) !== -1; });
        });
        me.sorted(rows).forEach(function (d) {
            var k = d[groupKey], g = byKey[k];
            if (!g) {
                g = byKey[k] = { name: d.name, rows: [], total: 0, now: 0 };
                groups.push(g);
            }
            g.rows.push(d);
            g.total += (parseFloat(d.tx_bytes) || 0) + (parseFloat(d.rx_bytes) || 0);
            g.now += d.state === 'up' ? 1 : 0;
        });
        groups.sort(function (a, b) { return b.total - a.total; });
        me.lookup('listTitle').setHtml('Devices <span class="rd-muted">' + rows.length + '</span>');
        if (!rows.length) {
            me.lookup('list').setHtml('<div class="rd-placeholder small"><i class="x-fa fa-mobile-alt"></i><h2>' + (q ? 'No device matches' : 'No devices in ' + M.spanText(me.span)) + '</h2>' +
                (q ? '' : '<p>Pick a longer span to see devices that were here before.</p>') + '</div>');
            return;
        }
        me.lookup('list').setHtml(groups.map(function (g) {
            return '<div class="rd-mon-group"><div class="gh"><i class="x-fa ' + (me.isNode() ? 'fa-broadcast-tower' : 'fa-wifi') + '"></i><b>' + U.esc(g.name) + '</b>' +
                '<span class="rd-muted">' + g.rows.length + (g.rows.length === 1 ? ' device' : ' devices') + (g.now ? ' · ' + g.now + ' connected' : '') + ' · ' + U.bytes(g.total) + '</span></div>' +
                g.rows.map(function (d) { return me.rowHtml(d); }).join('') + '</div>';
        }).join(''));
    },

    rowHtml: function (d) {
        var U = Rd.util.Ui, M = Rd.view.meshes.MeshMonitor, tags = this.flagTags(d), name = d.alias || d.mac,
            vendor = d.vendor && d.vendor.trim() !== 'Unknown' ? d.vendor.trim() : '';
        return '<div class="rd-mon-dev" data-id="' + d.id + '" tabindex="0" role="button">' +
            '<div class="sig">' + M.signalHtml(d.l_signal || d.signal, d.signal_avg) + '</div>' +
            '<div class="who"><div class="n">' + U.esc(name) + '</div>' +
            '<div class="s">' + (d.alias ? '<span class="mono">' + U.esc(d.mac) + '</span>' : '') + (d.alias && vendor ? ' · ' : '') + U.esc(vendor) +
            (!d.alias && !vendor ? '<span class="rd-muted">Unknown vendor</span>' : '') + '</div>' +
            (tags ? '<div class="tags">' + tags + '</div>' : '') + '</div>' +
            '<div class="where">' + this.whereHtml(d) + '</div>' +
            '<div class="data" title="To the device ↓, from the device ↑ in ' + M.spanText(this.span) + '"><span>↓ ' + U.bytes(d.tx_bytes) + '</span><span>↑ ' + U.bytes(d.rx_bytes) + '</span></div>' +
            (parseFloat(d.l_tx_bitrate) || parseFloat(d.l_rx_bitrate) ? '<div class="rate" title="Latest bit rate to ↓ and from ↑ the device"><span>↓ ' + M.rate(d.l_tx_bitrate) + '</span><span>↑ ' + M.rate(d.l_rx_bitrate) + '</span></div>' :
                '<div class="rate rd-muted" title="The latest report has no bit rate">—</div>') +
            '<div class="seen">' + (d.state === 'up' ? '<span class="rd-pill ok"><span class="rd-dot"></span>Connected</span>' : '<span class="rd-muted">' + U.esc(d.l_modified_human || '') + '</span>') + '</div>' +
            '<i class="x-fa fa-chevron-right go"></i></div>';
    },

    /** The latest node (by SSID) or SSID (by node) the device was on. */
    whereHtml: function (d) {
        return '<span class="rd-muted">' + (this.isNode() ? 'SSID' : 'Node') + '</span> ' + Rd.util.Ui.esc(this.isNode() ? d.l_entry : d.l_node);
    },

    /** For the device drawer: its API (usage, macAction, firewallProfiles) and wording; mesh by default. */
    drawerOpts: function () {
        return {};
    },

    /** Block / limit / firewall as tags (and where they apply). */
    flagTags: function (d) {
        var U = Rd.util.Ui, t = [], where = d.cloud_flag ? ' (cloud wide)' : '';
        if (d.block_flag) { t.push('<span class="rd-tag bad"><i class="x-fa fa-ban"></i> Blocked' + where + '</span>'); }
        if (d.limit_flag) { t.push('<span class="rd-tag warn"><i class="x-fa fa-tachometer-alt"></i> ↑ ' + U.esc(d.bw_up) + ' ↓ ' + U.esc(d.bw_down) + where + '</span>'); }
        if (d.firewall_flag) { t.push('<span class="rd-tag"><i class="x-fa fa-fire"></i> ' + U.esc(d.fw_profile) + where + '</span>'); }
        return t.join('');
    },

    onListClick: function (e) {
        var me = this, row = e.getTarget('.rd-mon-dev'), id, d;
        if (!row) { return; }
        id = parseInt(row.getAttribute('data-id'), 10);
        d = Ext.Array.findBy(me.rows || [], function (x) { return x.id === id; });
        if (d) {
            Rd.view.meshes.pnlMeshDevice.open(Ext.apply({
                meshId  : me.meshId(),
                by      : me.by,
                span    : me.span,
                device  : d,
                flags   : me.flagTags(d),
                changed : function () { me.load(); }
            }, me.drawerOpts()));
        }
    }
});
