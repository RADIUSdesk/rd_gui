/**
 * Every node of every mesh: Classic gridNodeLists' columns. Name (with the model photo), Mesh,
 * Last seen, Last 24 hours (Classic's sparkline and Avail pie as one strip and a percentage),
 * IP and MAC shown; Description, Reports from, Alerts, Schedules and On overview hidden.
 */
Ext.define('Rd.view.meshes.gridMeshNodeList', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridMeshNodeList',
    requires    : ['Rd.view.meshes.Uplink'],

    emptyText   : '<div class="rd-placeholder"><h2>No nodes match</h2><p>Try a different search. Nodes are added on a mesh\'s Nodes screen, or from Unknown nodes.</p></div>',

    columns: [{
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
                '<div class="n">' + Rd.view.meshes.MeshMonitor.flagsHtml(r.getData()) + U.esc(v) + (r.get('gateway') === 'yes' ? ' <span class="rd-tag info">Gateway</span>' : '') + '</div><div class="e">' + U.esc(r.get('hw_human') || r.get('hardware') || '') + '</div></div></div>';
        }
    }, {
        text        : 'Mesh',
        dataIndex   : 'mesh',
        flex        : 1,
        minWidth    : 150,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            return '<a class="rd-link" href="#' + Rd.getApplication().getController('cMeshes').meshHash(r.get('mesh_id')) + '">' + Rd.util.Ui.esc(v || '') + '</a>';
        }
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
        renderer    : function (v, r) { return Rd.view.meshes.Uplink.badgeHtml(r.getData(), { compact: true }); }
    }, {
        text        : 'IP',
        dataIndex   : 'ip',
        width       : 130,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return '<span class="mono">' + Rd.util.Ui.esc(v || '') + '</span>'; }
    }, {
        text        : 'MAC address',
        dataIndex   : 'mac',
        width       : 180,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return '<span class="mono">' + Rd.util.Ui.esc(v || '') + '</span>'; }
    }, {
        text        : 'Description',
        dataIndex   : 'description',
        flex        : 1,
        minWidth    : 160,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Reports from',
        dataIndex   : 'last_contact_from_ip',
        width       : 200,
        hidden      : true,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui, where = [r.get('city'), r.get('country_name')].filter(Boolean).join(', ');
            return v ? '<div class="rd-two"><span class="mono">' + U.esc(v) + '</span>' + (where ? '<span class="e">' + U.esc(where) + '</span>' : '') + '</div>' : '';
        }
    }, {
        text        : 'Alerts',
        dataIndex   : 'enable_alerts',
        width       : 100,
        hidden      : true,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.meshes.gridMeshes.flagHtml(v); }
    }, {
        text        : 'Schedules',
        dataIndex   : 'enable_schedules',
        width       : 110,
        hidden      : true,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.meshes.gridMeshes.flagHtml(v); }
    }, {
        text        : 'On overview',
        dataIndex   : 'enable_overviews',
        width       : 120,
        hidden      : true,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.meshes.gridMeshes.flagHtml(v); }
    }],

    statics: {
        /**
         * The last 24 hours as a strip, oldest on the left: green up, orange down (the backend's
         * bars of about 10 minutes: 10 up, -10 down, 0 a gap), and the share of time up.
         */
        dayHtml: function (hist, pct, last) {
            var bars = Ext.Array.from(hist).filter(function (b) { return b !== 0; }), n = bars.length, up, down, total, runs = [], x = 0, svg;
            if (!last) {
                return '<span class="rd-muted">Never seen</span>';
            }
            if (!n) {
                return '';
            }
            bars.forEach(function (b) {
                var s = b > 0 ? 'up' : 'down', l = runs[runs.length - 1];
                if (l && l.s === s) { l.n++; } else { runs.push({ s: s, n: 1 }); }
            });
            svg = runs.map(function (r) {
                var w = r.n / n * 120, out = '<rect class="' + r.s + '" x="' + x.toFixed(2) + '" y="0" width="' + w.toFixed(2) + '" height="14"></rect>';
                x += w;
                return out;
            }).join('');
            up = pct && pct[0] || 0;
            down = pct && pct[1] || 0;
            total = up + down;
            return '<span class="rd-day" title="Last 24 hours, oldest on the left: green up, orange down"><svg width="120" height="14" viewBox="0 0 120 14" preserveAspectRatio="none">' + svg + '</svg>' +
                (total ? '<span class="pct">' + Math.round(up / total * 100) + '%</span>' : '') + '</span>';
        }
    }
});
