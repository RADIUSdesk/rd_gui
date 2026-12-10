/**
 * CSV import failures: the columns of Classic's gridUserImportReports. A tap on a row shows its
 * errors and the row as read (Classic's row expander).
 */
Ext.define('Rd.view.permanentUsers.gridImportFailures', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridImportFailures',

    requires    : [
        'Rd.view.permanentUsers.vcPermanentUsersImport'     // Its COLUMNS name the raw CSV values
    ],

    selectable  : false,
    emptyText   : '<div class="rd-placeholder"><h2>No import failures</h2><p>Rows a CSV import could not add show up here.</p></div>',

    statics: {
        /** { username: { _empty: 'msg' } } or ['msg'] → "username: msg" lines. */
        errorLines: function (errors) {
            var out = [];
            if (!errors) {
                return out;
            }
            Ext.Object.each(errors, function (field, obj) {
                if (Ext.isObject(obj) || Ext.isArray(obj)) {
                    Ext.Object.each(obj, function (rule, msg) {
                        out.push({ field: field, msg: Ext.isString(msg) ? msg : Ext.encode(msg) });
                    });
                } else {
                    out.push({ field: field, msg: String(obj) });
                }
            });
            return out;
        },

        errors: function (v, r) {
            var U = Rd.util.Ui, lines = Rd.view.permanentUsers.gridImportFailures.errorLines(r.get('error_message'));
            if (!lines.length) {
                return r.get('error_type') === 'exception' ? '<span class="rd-muted">Could not be saved (tap for the row)</span>' : '';
            }
            // One block: the cell body lays out its children as a column
            return '<div>' + lines.map(function (l) { return '<b>' + U.esc(l.field) + '</b>: ' + U.esc(l.msg); }).join('<br>') + '</div>';
        },

        /**
         * The row as the backend kept it: field → value, or (failed before it was parsed) the raw
         * CSV values, named here after their column. Empty values are left out.
         */
        payloadPairs: function (p) {
            var cols = Rd.view.permanentUsers.vcPermanentUsersImport.prototype.COLUMNS, out = [];
            if (!p) { return out; }
            Ext.Object.each(p, function (k, val) {
                if (val !== null && val !== '' && val !== false && val !== undefined) {
                    out.push({ k: Ext.isArray(p) && cols[k] ? cols[k][0] : k, v: Ext.isObject(val) || Ext.isArray(val) ? Ext.encode(val) : String(val) });
                }
            });
            return out;
        },

        payload: function (v, r) {
            var U = Rd.util.Ui;
            return '<div>' + Rd.view.permanentUsers.gridImportFailures.payloadPairs(r.get('payload')).map(function (x) {
                return '<b>' + U.esc(x.k) + '</b>: ' + U.esc(x.v);
            }).join(' · ') + '</div>';
        }
    },

    columns: [{
        text        : 'Row',
        dataIndex   : 'csv_row',
        width       : 80,
        cell        : { cls: 'num' }
    }, {
        text        : 'Identifier',
        dataIndex   : 'identifier',
        flex        : 1,
        minWidth    : 240,
        hideable    : false,
        rdFilter    : { type: 'string', control: 'q' },
        cell        : { cls: 'mono' }
    }, {
        text        : 'Type',
        dataIndex   : 'error_type',
        width       : 130,
        rdFilter    : { type: 'string', control: 'fType' },
        cell        : { encodeHtml: false },
        renderer    : function (v) {
            var t = { pre_check: 'Pre-check', validation: 'Validation', exception: 'Not saved' }[v] || v;
            return v ? '<span class="rd-pill bad"><span class="rd-dot"></span>' + Rd.util.Ui.esc(t) + '</span>' : '';
        }
    }, {
        text        : 'Errors',
        dataIndex   : 'error_message',
        flex        : 2,
        minWidth    : 240,
        sortable    : false,
        cell        : { encodeHtml: false, cls: 'rd-wrap' },
        renderer    : function (v, r) { return Rd.view.permanentUsers.gridImportFailures.errors(v, r); }
    }, {
        text        : 'Payload',
        dataIndex   : 'payload',
        flex        : 2,
        minWidth    : 240,
        hidden      : true,
        sortable    : false,
        cell        : { encodeHtml: false, cls: 'rd-wrap' },
        renderer    : function (v, r) { return Rd.view.permanentUsers.gridImportFailures.payload(v, r); }
    }, {
        text        : 'Created',
        dataIndex   : 'created',
        width       : 190,
        rdFilter    : { type: 'date' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui;
            return '<span class="num">' + U.esc(U.fmtDate(v, 'j M Y H:i')) + '</span><div class="rd-sub">' + U.esc(r.get('created_in_words')) + '</div>';
        }
    }]
});
