/**
 * NAS list. The Classic grid's columns (gridNas in rd/classic): IP address, Name,
 * NAS-Identifier, System wide, Realms, Status shown; Secret and the ports hidden. Added:
 * Type and Monitor. Status comes from the na_states the list sends (Classic always shows
 * "Unknown": the list never fills the status it reads).
 */
Ext.define('Rd.view.nas.gridNas', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridNas',

    emptyText   : '<div class="rd-placeholder"><h2>No NAS devices match</h2><p>Try a different search or clear the filters.</p></div>',

    columns: [{
        text        : 'Name',
        dataIndex   : 'shortname',
        flex        : 2,
        minWidth    : 220,
        hideable    : false,
        rdFilter    : { type: 'string', control: 'q' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui;
            return '<div class="rd-ucell"><div class="rd-avatar">' + U.icon('server') + '</div><div>' +
                '<div class="n">' + U.esc(v) + '</div><div class="e mono">' + U.esc(r.get('nasname')) + '</div></div></div>';
        }
    }, {
        text        : 'IP address',
        dataIndex   : 'nasname',
        width       : 160,
        hidden      : true,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return '<span class="mono">' + Rd.util.Ui.esc(v) + '</span>'; }
    }, {
        text        : 'NAS-Identifier',
        dataIndex   : 'nasidentifier',
        flex        : 1,
        minWidth    : 150,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return v ? '<span class="mono">' + Rd.util.Ui.esc(v) + '</span>' : '<span class="rd-muted">—</span>'; }
    }, {
        text        : 'Type',
        dataIndex   : 'type',
        width       : 160,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.nas.gridNas.typeName(v); }
    }, {
        text        : 'Realms',
        dataIndex   : 'realms',
        flex        : 1,
        minWidth    : 170,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.nas.gridNas.realmsHtml(v); }
    }, {
        text        : 'System wide',
        dataIndex   : 'for_system',
        width       : 130,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return v ? '<span class="rd-tag"><i class="x-fa fa-check"></i> System wide</span>' : '<span class="rd-muted">—</span>'; }
    }, {
        text        : 'Monitor',
        dataIndex   : 'monitor',
        width       : 160,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.nas.gridNas.statusHtml(r.getData()); }
    }, {
        text        : 'Secret',
        dataIndex   : 'secret',
        width       : 150,
        hidden      : true,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return v ? '<span class="mono">' + Rd.util.Ui.esc(v) + '</span>' : ''; }
    }, {
        text        : 'Ports',
        dataIndex   : 'auth_port',
        width       : 170,
        hidden      : true,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            return '<span class="mono">' + [r.get('auth_port'), r.get('acct_port'), r.get('coa_port')].map(function (p) { return Rd.util.Ui.esc(p); }).join(' / ') + '</span>';
        }
    }, {
        text        : 'Modified',
        dataIndex   : 'modified',
        width       : 140,
        hidden      : true,
        rdFilter    : { type: 'date' },
        renderer    : function (v) { return v ? Rd.util.Ui.fmtDate(v) : ''; }
    }],

    statics: {
        /** Names of the NAS types (nas-types.json), filled by vcNasList. */
        types: {},

        typeName: function (v) {
            var U = Rd.util.Ui;
            return v ? '<span class="rd-tag">' + U.esc(this.types[v] || v) + '</span>' : '<span class="rd-muted">—</span>';
        },

        /** Realms of this cloud link to their realm; other clouds' (root sees them) are grey. */
        realmsHtml: function (v) {
            var U = Rd.util.Ui, list = v || [], show = list.slice(0, 2);
            if (!list.length) {
                return '<span class="rd-tag rd-tag-all">Any realm</span>';
            }
            return show.map(function (r) {
                return r.other_cloud ? '<span class="rd-muted" title="In another cloud">' + U.esc(r.name) + '</span>' : Rd.view.common.gridList.realmLink(r.name, r.id);
            }).join(', ') + (list.length > 2 ? ' <span class="rd-tag" title="' + U.esc(list.slice(2).map(function (r) { return r.name; }).join(', ')) + '">+' + (list.length - 2) + '</span>' : '');
        },

        /** Monitor method and, when the backend has one, the last state it saw. */
        statusHtml: function (d) {
            var U = Rd.util.Ui, s = (d.na_states || [])[0], m = d.monitor || 'off';
            if (m === 'off') {
                return '<span class="rd-muted">Off</span>';
            }
            if (!s) {
                return '<span class="rd-pill" title="No state recorded yet"><span class="rd-dot"></span>' + (m === 'ping' ? 'Ping' : 'Heartbeat') + ' · unknown</span>';
            }
            return '<span class="rd-pill' + (s.state ? ' ok' : ' bad') + '" title="Since ' + U.esc(U.fmtDate(s.created, 'j M Y H:i')) + '"><span class="rd-dot"></span>' +
                (s.state ? 'Up' : 'Down') + '</span>';
        }
    }
});
