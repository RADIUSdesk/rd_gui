/**
 * Vouchers list. Every column of the Classic grid (gridVouchers in rd/classic), shown or
 * hidden by default as Classic does. Header menu and rdFilter: see Rd.view.common.gridList.
 */
Ext.define('Rd.view.vouchers.gridVouchers', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridVouchers',

    emptyText   : '<div class="rd-placeholder"><h2>No vouchers match</h2><p>Try a different search or clear the filters.</p></div>',

    columns: [{
        text        : 'Voucher',
        dataIndex   : 'name',
        flex        : 2,
        minWidth    : 200,
        hideable    : false,
        rdFilter    : { type: 'string', control: 'q' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui, single = r.get('password') === v;
            return '<div class="rd-ucell"><div class="rd-avatar">' + U.icon('ticket') + '</div><div>' +
                '<div class="n mono">' + U.esc(v) + '</div>' +
                '<div class="e">' + (single ? 'Single field' : 'Username and password') + '</div></div></div>';
        }
    }, {
        text        : 'Password',
        dataIndex   : 'password',
        width       : 150,
        hidden      : true,
        sortable    : false,
        rdFilter    : { type: 'string' },
        cell        : { cls: 'mono' }
    }, {
        text        : 'Batch',
        dataIndex   : 'batch',
        flex        : 1,
        minWidth    : 130,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) {
            return v ? '<span class="rd-tag">' + Rd.util.Ui.esc(v) + '</span>' : '<span class="rd-muted">Single voucher</span>';
        }
    }, {
        text        : 'Realm',
        dataIndex   : 'realm',
        flex        : 1,
        minWidth    : 120,
        sortable    : false,
        rdFilter    : { type: 'string', control: 'fRealm' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.common.gridList.realmLink(v, r.get('realm_id')); }
    }, {
        text        : 'Profile',
        dataIndex   : 'profile',
        flex        : 1,
        minWidth    : 120,
        sortable    : false,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.common.gridList.tag(v); }
    }, {
        text        : 'Data used',
        dataIndex   : 'perc_data_used',
        width       : 150,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.common.gridList.usage(v); }
    }, {
        text        : 'Time used',
        dataIndex   : 'perc_time_used',
        width       : 150,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.common.gridList.usage(v); }
    }, {
        text        : 'Status',
        dataIndex   : 'status',
        width       : 120,
        rdFilter    : { type: 'list', control: 'fStatus' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.util.Ui.vpill(v); }
    }, {
        text        : 'Last accepted',
        dataIndex   : 'last_accept_time',
        width       : 150,
        hidden      : true,
        rdFilter    : { type: 'date' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.common.gridList.inWords('last_accept_time')(v, r); }
    }, {
        text        : 'Last accept NAS',
        dataIndex   : 'last_accept_nas',
        width       : 150,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Last rejected',
        dataIndex   : 'last_reject_time',
        width       : 150,
        hidden      : true,
        rdFilter    : { type: 'date' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.common.gridList.inWords('last_reject_time')(v, r); }
    }, {
        text        : 'Last reject NAS',
        dataIndex   : 'last_reject_nas',
        width       : 150,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Last reject message',
        dataIndex   : 'last_reject_message',
        width       : 220,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Last seen',
        dataIndex   : 'last_contact',
        width       : 180,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.common.gridList.lastSeen(v, r); }
    }, {
        text        : 'Framed IP',
        dataIndex   : 'framedipaddress',
        width       : 140,
        hidden      : true,
        sortable    : false,
        cell        : { cls: 'mono' }
    }, {
        text        : 'Extra name',
        dataIndex   : 'extra_name',
        width       : 130,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Extra value',
        dataIndex   : 'extra_value',
        width       : 130,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Created',
        dataIndex   : 'created',
        width       : 140,
        hidden      : true,
        rdFilter    : { type: 'date' },
        renderer    : function (v, r) { return r.get('created_in_words') || Rd.util.Ui.fmtDate(v); }
    }, {
        text        : 'Modified',
        dataIndex   : 'modified',
        width       : 140,
        hidden      : true,
        rdFilter    : { type: 'date' },
        renderer    : function (v, r) { return r.get('modified_in_words') || Rd.util.Ui.fmtDate(v); }
    }, {
        text        : 'Expire',
        dataIndex   : 'expire',
        width       : 140,
        hidden      : true,
        rdFilter    : { type: 'date' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            return v ? Rd.util.Ui.esc(Rd.util.Ui.fmtDate(v)) : '<span class="rd-muted">Never</span>';
        }
    }, {
        text        : 'Valid after first login',
        dataIndex   : 'time_valid',
        width       : 170,
        hidden      : true,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            return v ? Rd.util.Ui.esc(r.get('time_valid_in_words') || v) : '<span class="rd-muted">—</span>';
        }
    }]
});
