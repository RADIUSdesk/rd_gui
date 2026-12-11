/**
 * Mesh networks list. The Classic grid's columns (gridMeshes in rd/classic): Name, Last seen
 * and Nodes shown; SSID, BSSID and the node counts hidden. Added (hidden): Alerts, On overview,
 * Created and Modified. Classic's Actions column (delete / edit / view) is the selection bar
 * and the row tap here.
 */
Ext.define('Rd.view.meshes.gridMeshes', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridMeshes',

    emptyText   : '<div class="rd-placeholder"><h2>No mesh networks match</h2><p>Try a different search, or add a mesh with New mesh.</p></div>',

    columns: [{
        text        : 'ID',
        dataIndex   : 'id',
        width       : 80,
        hidden      : true,
        rdFilter    : { type: 'number' },
        cell        : { cls: 'num' }
    }, {
        text        : 'Name',
        dataIndex   : 'name',
        flex        : 2,
        minWidth    : 220,
        hideable    : false,
        rdFilter    : { type: 'string', control: 'q' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui, n = r.get('node_count');
            return '<div class="rd-ucell"><div class="rd-avatar">' + U.icon('mesh') + '</div><div>' +
                '<div class="n">' + U.esc(v) + '</div><div class="e">' + (n ? n + (n === 1 ? ' node' : ' nodes') : 'No nodes yet') + '</div></div></div>';
        }
    }, {
        text        : 'Last seen',
        dataIndex   : 'last_contact',
        width       : 200,
        rdFilter    : { type: 'date' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            return Rd.view.meshes.gridMeshes.seenHtml(r.get('last_contact_state'), r.get('last_contact_in_words'), v);
        }
    }, {
        text        : 'Nodes',
        dataIndex   : 'nodes_up',
        flex        : 1,
        minWidth    : 200,
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            return Rd.view.meshes.gridMeshes.nodesHtml(r.getData());
        }
    }, {
        text        : 'SSID',
        dataIndex   : 'ssid',
        width       : 210,
        hidden      : true,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return '<span class="mono">' + Rd.util.Ui.esc(v) + '</span>'; }
    }, {
        text        : 'BSSID',
        dataIndex   : 'bssid',
        width       : 190,
        hidden      : true,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return '<span class="mono">' + Rd.util.Ui.esc(v) + '</span>'; }
    }, {
        text        : 'Alerts',
        dataIndex   : 'enable_alerts',
        width       : 110,
        hidden      : true,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.meshes.gridMeshes.flagHtml(v); }
    }, {
        text        : 'On overview',
        dataIndex   : 'enable_overviews',
        width       : 130,
        hidden      : true,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.meshes.gridMeshes.flagHtml(v); }
    }, {
        text        : 'Created',
        dataIndex   : 'created',
        width       : 140,
        hidden      : true,
        rdFilter    : { type: 'date' },
        renderer    : function (v) { return v ? Rd.util.Ui.fmtDate(v) : ''; }
    }, {
        text        : 'Modified',
        dataIndex   : 'modified',
        width       : 140,
        hidden      : true,
        rdFilter    : { type: 'date' },
        renderer    : function (v) { return v ? Rd.util.Ui.fmtDate(v) : ''; }
    }],

    statics: {
        /**
         * Last heard from, as Classic shows it: green dot online, orange offline, a ring when
         * no node ever reported ("Awaiting deployment").
         */
        seenHtml: function (state, words, when) {
            var U = Rd.util.Ui, tip = when ? U.fmtDate(when, 'j M Y H:i') : '';
            if (state === 'never' || !when) {
                return '<span class="rd-seen" title="No node has reported yet"><span class="rd-dot"></span>Awaiting deployment</span>';
            }
            return '<span class="rd-seen on' + (state === 'online' ? '' : ' down') + '" title="' + U.esc((state === 'online' ? 'Online · ' : 'Offline · ') + tip) + '">' +
                '<span class="rd-dot"></span>' + U.esc(words || '') + '</span>';
        },

        /** "3 online", "1 offline" pills; the node names and when each was last seen in the tooltip. */
        nodesHtml: function (d) {
            var U = Rd.util.Ui, tip, out = [];
            if (!d.node_count) {
                return '<span class="rd-muted">No nodes yet</span>';
            }
            tip = (d.node_list || []).map(function (n) { return n.name + ' · ' + (n.last_contact_human || 'never'); }).join('\n');
            if (d.nodes_up) {
                out.push('<span class="rd-pill ok"><span class="rd-dot"></span>' + d.nodes_up + ' online</span>');
            }
            if (d.nodes_down) {
                out.push('<span class="rd-pill warn"><span class="rd-dot"></span>' + d.nodes_down + ' offline</span>');
            }
            if (!out.length) {
                out.push('<span class="rd-pill"><span class="rd-dot"></span>' + d.node_count + ' not seen yet</span>');
            }
            return '<span class="rd-pills" title="' + U.esc(tip) + '">' + out.join(' ') + '</span>';
        },

        flagHtml: function (v) {
            return v ? '<span class="rd-tag"><i class="x-fa fa-check"></i> On</span>' : '<span class="rd-muted">Off</span>';
        }
    }
});
