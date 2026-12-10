/**
 * RADIUS clients list. The Classic grid's columns (gridDynamicClients in rd/classic): Name,
 * NAS-Identifier, Realms, Last contact, From IP shown; Called-Station-Id, Active and Data
 * limits hidden. Added: Type. Left out: Status and Mobile connection (the list never sends
 * what they show, so Classic shows "Unknown" / "N/A" there).
 */
Ext.define('Rd.view.dynamicClients.gridDynamicClients', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridDynamicClients',

    emptyText   : '<div class="rd-placeholder"><h2>No RADIUS clients match</h2><p>Try a different search or clear the filters.</p></div>',

    columns: [{
        text        : 'Name',
        dataIndex   : 'name',
        flex        : 2,
        minWidth    : 220,
        hideable    : false,
        rdFilter    : { type: 'string', control: 'q' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui;
            return '<div class="rd-ucell"><div class="rd-avatar">' + U.icon('router') + '</div><div>' +
                '<div class="n">' + U.esc(v) + '</div>' + (r.get('active') ? '' : '<div class="e">Not active</div>') + '</div></div>';
        }
    }, {
        text        : 'NAS-Identifier',
        dataIndex   : 'nasidentifier',
        flex        : 1,
        minWidth    : 160,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return v ? '<span class="mono">' + Rd.util.Ui.esc(v) + '</span>' : '<span class="rd-muted">—</span>'; }
    }, {
        text        : 'Called-Station-Id',
        dataIndex   : 'calledstationid',
        flex        : 1,
        minWidth    : 160,
        hidden      : true,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return v ? '<span class="mono">' + Rd.util.Ui.esc(v) + '</span>' : '<span class="rd-muted">—</span>'; }
    }, {
        text        : 'Type',
        dataIndex   : 'type',
        width       : 160,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.dynamicClients.gridDynamicClients.typeName(v); }
    }, {
        text        : 'Active',
        dataIndex   : 'active',
        width       : 110,
        hidden      : true,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return v ? '<span class="rd-pill ok"><span class="rd-dot"></span>Yes</span>' : '<span class="rd-pill"><span class="rd-dot"></span>No</span>'; }
    }, {
        text        : 'Realms',
        dataIndex   : 'realms',
        flex        : 1,
        minWidth    : 170,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) {
            var list = v || [];
            if (!list.length) {
                return '<span class="rd-tag rd-tag-all">Any realm</span>';
            }
            return list.slice(0, 2).map(function (r) { return Rd.view.common.gridList.realmLink(r.name, r.id); }).join(', ') +
                (list.length > 2 ? ' <span class="rd-tag" title="' + Rd.util.Ui.esc(list.slice(2).map(function (r) { return r.name; }).join(', ')) + '">+' + (list.length - 2) + '</span>' : '');
        }
    }, {
        text        : 'Last contact',
        dataIndex   : 'last_contact',
        width       : 150,
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.dynamicClients.gridDynamicClients.contactHtml(v, r.get('last_contact_human')); }
    }, {
        text        : 'From IP',
        dataIndex   : 'last_contact_ip',
        width       : 190,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.dynamicClients.gridDynamicClients.ipHtml(r.getData()); }
    }, {
        text        : 'Data limits',
        dataIndex   : 'data_used',
        width       : 190,
        hidden      : true,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.dynamicClients.gridDynamicClients.limitsHtml(r.getData()); }
    }, {
        text        : 'Modified',
        dataIndex   : 'modified',
        width       : 140,
        hidden      : true,
        rdFilter    : { type: 'date' },
        renderer    : function (v) { return v ? Rd.util.Ui.fmtDate(v) : ''; }
    }],

    statics: {
        /** Names of the NAS types (nas-types.json), filled by vcDynamicClients. */
        types: {},

        typeName: function (v) {
            var U = Rd.util.Ui;
            return v ? '<span class="rd-tag">' + U.esc(this.types[v] || v) + '</span>' : '<span class="rd-muted">—</span>';
        },

        /** Green while it was heard from in the last hour, as Classic does. */
        contactHtml: function (v, human) {
            var U = Rd.util.Ui;
            if (!v) {
                return '<span class="rd-muted">Never</span>';
            }
            human = human || U.fmtDate(v);
            return '<span class="rd-pill' + (/just now|second|minute/.test(human) ? ' ok' : '') + '" title="' + U.esc(U.fmtDate(v, 'j M Y H:i')) + '"><span class="rd-dot"></span>' + U.esc(human) + '</span>';
        },

        ipHtml: function (d) {
            var U = Rd.util.Ui, where = [d.city, d.country_name].filter(function (s) { return s; }).join(', ');
            if (!d.last_contact_ip) {
                return '<span class="rd-muted">—</span>';
            }
            return '<div><div class="mono">' + U.esc(d.last_contact_ip) + '</div>' + (where ? '<div class="e rd-muted rd-small">' + U.esc(where) + '</div>' : '') + '</div>';
        },

        limitsHtml: function (d) {
            var U = Rd.util.Ui, out = [];
            if (d.daily_data_limit_active && d.daily_data_cap) {
                out.push(U.usageHtml((d.daily_perc_data_used || 0) * 100, 'Day ' + U.bytes(d.daily_data_used) + ' / ' + U.bytes(d.daily_data_cap)));
            }
            if (d.data_limit_active && d.data_cap) {
                out.push(U.usageHtml((d.perc_data_used || 0) * 100, 'Month ' + U.bytes(d.data_used) + ' / ' + U.bytes(d.data_cap)));
            }
            return out.length ? '<div class="rd-limits">' + out.join('') + '</div>' : '<span class="rd-muted">None</span>';
        }
    }
});
