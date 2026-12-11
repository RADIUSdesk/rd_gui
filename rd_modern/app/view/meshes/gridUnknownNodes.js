/**
 * Unknown nodes: Classic gridUnknownNodes' columns. MAC (with the name the device sends and its vendor), Last contact, From IP
 * (with where it is), Gateway and Redirect to shown; First seen hidden. Classic's Change mode
 * column is left out (no way to set it in Classic's GUI either).
 */
Ext.define('Rd.view.meshes.gridUnknownNodes', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridUnknownNodes',

    emptyText   : '<div class="rd-placeholder"><h2>No unknown nodes</h2><p>Every device that asked for a config is in a mesh or an AP profile.</p></div>',

    columns: [{
        text        : 'MAC address',
        dataIndex   : 'mac',
        flex        : 1,
        minWidth    : 220,
        hideable    : false,
        rdFilter    : { type: 'string', control: 'q' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui;
            return '<div class="rd-ucell"><div class="rd-avatar"><i class="x-fa fa-question"></i></div><div>' +
                '<div class="n mono">' + U.esc(v) + '</div><div class="e">' + U.esc([r.get('name'), r.get('vendor') || 'Unknown vendor'].filter(Boolean).join(' · ')) + '</div></div></div>';
        }
    }, {
        text        : 'Last contact',
        dataIndex   : 'last_contact',
        width       : 170,
        rdFilter    : { type: 'date' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui;
            // Not modified_in_words: saving a redirect changes modified too
            return v ? '<span title="' + U.esc(U.fmtDate(v, 'j M Y H:i')) + '">' + U.esc(Rd.view.meshes.gridUnknownNodes.ago(v)) + '</span>' : '';
        }
    }, {
        text        : 'From IP',
        dataIndex   : 'from_ip',
        width       : 220,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui, where = [r.get('city'), r.get('country_name')].filter(Boolean).join(', ');
            return '<div class="rd-two"><span class="mono">' + U.esc(v || '') + '</span>' + (where ? '<span class="e">' + U.esc(where) + '</span>' : '') + '</div>';
        }
    }, {
        text        : 'Connected',
        dataIndex   : 'gateway',
        width       : 150,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) {
            return v ? '<span class="rd-tag info" title="It reached the server itself">Gateway</span>' : '<span class="rd-tag" title="It reached the server through another node">Through a mesh</span>';
        }
    }, {
        text        : 'Redirect to',
        dataIndex   : 'new_server',
        width       : 230,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui;
            if (!v) { return '<span class="rd-muted">—</span>'; }
            return '<div class="rd-two"><span class="mono">' + U.esc((r.get('new_server_protocol') || 'http') + '://' + v) + '</span><span class="e">' +
                (r.get('new_server_status') === 'fetched' ? 'Fetched by the device' : 'Waiting for the device to ask') + '</span></div>';
        }
    }, {
        text        : 'First seen',
        dataIndex   : 'created',
        width       : 150,
        hidden      : true,
        rdFilter    : { type: 'date' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return v ? Rd.util.Ui.esc(r.get('created_in_words') || Rd.util.Ui.fmtDate(v)) : ''; }
    }],

    statics: {
        ago: function (v) {
            var d = Ext.isDate(v) ? v : new Date(v), s = Math.max(0, (Date.now() - d.getTime()) / 1000), f = function (n, u) { n = Math.floor(n); return n + ' ' + u + (n === 1 ? '' : 's') + ' ago'; };
            if (isNaN(s)) { return ''; }
            if (s < 60) { return 'just now'; }
            if (s < 3600) { return f(s / 60, 'minute'); }
            if (s < 86400) { return f(s / 3600, 'hour'); }
            if (s < 86400 * 31) { return f(s / 86400, 'day'); }
            if (s < 86400 * 365) { return f(s / (86400 * 30.4), 'month'); }
            return f(s / (86400 * 365), 'year');
        }
    }
});
