/**
 * Top-up transactions. The Classic grid's columns (gridTopUpTransactions in rd/classic):
 * Type, Permanent user, Action, RADIUS attribute, Old and New value, Top-up ID, Created,
 * Modified. Data and time values are shown as amounts (the raw value is in the tooltip).
 * Classic's Expired gap days and Applied days are left out: the table has no such columns.
 */
Ext.define('Rd.view.topUps.gridTopUpTransactions', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridTopUpTransactions',

    emptyText   : '<div class="rd-placeholder"><h2>No transactions match</h2><p>Top-ups show up here once they are applied.</p></div>',

    columns: [{
        text        : 'Id',
        dataIndex   : 'id',
        width       : 90,
        hidden      : true,
        rdFilter    : { type: 'number' }
    }, {
        text        : 'Permanent user',
        dataIndex   : 'permanent_user',
        flex        : 2,
        minWidth    : 200,
        hideable    : false,
        rdFilter    : { type: 'string', control: 'q' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui;
            return '<div class="rd-ucell"><div class="rd-avatar">' + U.esc(U.initials(v || '?')) + '</div><div>' +
                '<div class="n mono">' + U.esc(v) + '</div><div class="e">' + U.esc(Ext.String.capitalize(r.get('action') || '')) +
                (r.get('top_up_id') ? ' · top-up ' + U.esc(r.get('top_up_id')) : '') + '</div></div></div>';
        }
    }, {
        text        : 'Type',
        dataIndex   : 'type',
        width       : 150,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.controller.cTopUps.typeHtml(v); }
    }, {
        text        : 'RADIUS attribute',
        dataIndex   : 'radius_attribute',
        width       : 170,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return v ? '<span class="mono">' + Rd.util.Ui.esc(v) + '</span>' : '<span class="rd-muted">—</span>'; }
    }, {
        text        : 'Change',
        dataIndex   : 'change',
        flex        : 2,
        minWidth    : 230,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var G = Rd.view.topUps.gridTopUpTransactions, a = r.get('radius_attribute');
            return G.value(a, r.get('old_value')) + ' <i class="x-fa fa-arrow-right rd-muted"></i> ' + G.value(a, r.get('new_value'));
        }
    }, {
        text        : 'Old value',
        dataIndex   : 'old_value',
        width       : 150,
        hidden      : true,
        rdFilter    : { type: 'string' },
        cell        : { cls: 'mono' }
    }, {
        text        : 'New value',
        dataIndex   : 'new_value',
        width       : 150,
        hidden      : true,
        rdFilter    : { type: 'string' },
        cell        : { cls: 'mono' }
    }, {
        text        : 'Action',
        dataIndex   : 'action',
        width       : 110,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Top-up ID',
        dataIndex   : 'top_up_id',
        width       : 110,
        hidden      : true,
        rdFilter    : { type: 'number' }
    }, {
        text        : 'Created',
        dataIndex   : 'created',
        width       : 170,
        rdFilter    : { type: 'date' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui;
            return v ? U.esc(r.get('created_in_words') || '') + '<div class="rd-sub num">' + U.esc(U.fmtDate(v, 'j M Y H:i')) + '</div>' : '';
        }
    }, {
        text        : 'Modified',
        dataIndex   : 'modified',
        width       : 140,
        hidden      : true,
        rdFilter    : { type: 'date' },
        renderer    : function (v) { return v ? Rd.util.Ui.fmtDate(v, 'j M Y H:i') : ''; }
    }],

    statics: {
        /** A value of the attribute as people read it: bytes for data, a duration for time. */
        value: function (attr, v) {
            var U = Rd.util.Ui;
            if (v === null || v === undefined || v === '') {
                return '<span class="rd-muted">none</span>';
            }
            if (attr === 'Rd-Total-Data' && /^\d+$/.test(String(v))) {
                return '<span class="num" title="' + U.esc(v) + ' bytes">' + U.esc(U.bytes(v)) + '</span>';
            }
            if (attr === 'Rd-Total-Time' && /^\d+$/.test(String(v))) {
                return '<span class="num" title="' + U.esc(v) + ' seconds">' + U.esc(U.duration(v)) + '</span>';
            }
            return '<span class="mono">' + U.esc(v) + '</span>';
        }
    }
});
