/**
 * Top-ups list. The Classic grid's columns (gridTopUps in rd/classic): Permanent user, Type,
 * Data, Time, Days to use, Comment, Created, Modified, Id. Data, Time and Days are one
 * Amount column here, as a top-up has only one of them.
 */
Ext.define('Rd.view.topUps.gridTopUps', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridTopUps',

    emptyText   : '<div class="rd-placeholder"><h2>No top-ups match</h2><p>Try a different search or clear the filters.</p></div>',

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
        minWidth    : 220,
        hideable    : false,
        rdFilter    : { type: 'string', control: 'q' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui;
            return '<div class="rd-ucell"><div class="rd-avatar">' + U.esc(U.initials(v || '?')) + '</div><div>' +
                '<div class="n mono">' + U.esc(v) + '</div><div class="e">Top-up ' + U.esc(r.getId()) + '</div></div></div>';
        }
    }, {
        text        : 'Type',
        dataIndex   : 'type',
        width       : 150,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.controller.cTopUps.typeHtml(v); }
    }, {
        text        : 'Amount',
        dataIndex   : 'amount',
        width       : 140,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return '<span class="num">' + Rd.util.Ui.esc(Rd.controller.cTopUps.amount(r.getData())) + '</span>'; }
    }, {
        text        : 'Comment',
        dataIndex   : 'comment',
        flex        : 2,
        minWidth    : 180,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return v ? Rd.util.Ui.esc(v) : '<span class="rd-muted">—</span>'; }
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
    }]
});
