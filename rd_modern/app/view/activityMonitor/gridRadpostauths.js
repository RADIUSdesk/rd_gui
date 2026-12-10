/**
 * Authentication data: every column of the Classic grid (gridRadpostauths), all shown.
 * Nothing to act on here (Classic has Reload and CSV only), so no row selection.
 */
Ext.define('Rd.view.activityMonitor.gridRadpostauths', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridRadpostauths',

    selectable  : false,
    emptyText   : '<div class="rd-placeholder"><h2>No authentication requests match</h2><p>Try a different search or clear the filters.</p></div>',

    columns: [{
        text        : 'Username',
        dataIndex   : 'username',
        flex        : 2,
        minWidth    : 180,
        hideable    : false,
        rdFilter    : { type: 'string', control: 'q' },
        cell        : { cls: 'mono' }
    }, {
        text        : 'Password',
        dataIndex   : 'pass',
        flex        : 1,
        minWidth    : 130,
        rdFilter    : { type: 'string' },
        cell        : { cls: 'mono' }
    }, {
        text        : 'Realm',
        dataIndex   : 'realm',
        flex        : 1,
        minWidth    : 120,
        rdFilter    : { type: 'string', control: 'fRealm' }
    }, {
        text        : 'Reply',
        dataIndex   : 'reply',
        width       : 150,
        rdFilter    : { type: 'string', control: 'fReply' },
        cell        : { encodeHtml: false },
        renderer    : function (v) {
            var cls = v === 'Access-Accept' ? 'ok' : v === 'Access-Reject' ? 'bad' : '';
            return v ? '<span class="rd-pill ' + cls + '"><span class="rd-dot"></span>' + Rd.util.Ui.esc(v.replace(/^Access-/, '')) + '</span>' : '';
        }
    }, {
        text        : 'NAS name',
        dataIndex   : 'nasname',
        flex        : 1,
        minWidth    : 130,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Date',
        dataIndex   : 'authdate',
        width       : 180,
        rdFilter    : { type: 'date' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return '<span class="num">' + Rd.util.Ui.esc(Rd.util.Ui.fmtDate(v, 'j M Y H:i:s')) + '</span>'; }
    }]
});
