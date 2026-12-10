/**
 * Permanent users list. Has every column of the Classic grid (gridPermanentUsers in rd/classic),
 * hidden by default where Classic hides them. Show or hide them from any column header menu.
 * Header menu and rdFilter: see Rd.view.common.gridList.
 */
Ext.define('Rd.view.permanentUsers.gridPermanentUsers', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridPermanentUsers',

    emptyText   : '<div class="rd-placeholder"><h2>No users match</h2><p>Try a different search or clear the filters.</p></div>',

    columns: [{
        text        : 'Id',
        dataIndex   : 'id',
        width       : 90,
        hidden      : true,
        rdFilter    : { type: 'number' }
    }, {
        text        : 'User',
        dataIndex   : 'username',
        flex        : 2,
        minWidth    : 220,
        hideable    : false,
        rdFilter    : { type: 'string', control: 'q' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui, d = r.getData(), name = U.displayName(d);
            return '<div class="rd-ucell"><div class="rd-avatar">' + U.esc(U.initials(name)) + '</div><div>' +
                '<div class="n">' + U.esc(name) + '</div>' +
                '<div class="e mono">' + U.esc(v) + '</div></div></div>';
        }
    }, {
        text        : 'Auth type',
        dataIndex   : 'auth_type',
        width       : 120,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Status',
        dataIndex   : 'admin_state',
        width       : 140,
        rdFilter    : { type: 'list', control: 'fStatus' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            return Rd.util.Ui.pill(Rd.util.Ui.stateOf(r.getData()));
        }
    }, {
        text        : 'Realm',
        dataIndex   : 'realm',
        flex        : 1,
        minWidth    : 120,
        rdFilter    : { type: 'string', control: 'fRealm' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.common.gridList.realmLink(v, r.get('realm_id')); }
    }, {
        text        : 'Profile',
        dataIndex   : 'profile',
        flex        : 1,
        minWidth    : 140,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.common.gridList.tag(v); }
    }, {
        text        : 'Valid from',
        dataIndex   : 'from_date',
        width       : 120,
        hidden      : true,
        rdFilter    : { type: 'date' },
        renderer    : function (v) { return Rd.util.Ui.fmtDate(v); }
    }, {
        text        : 'Valid until',
        dataIndex   : 'to_date',
        width       : 120,
        hidden      : true,
        rdFilter    : { type: 'date' },
        renderer    : function (v) { return Rd.util.Ui.fmtDate(v); }
    }, {
        text        : 'Name',
        dataIndex   : 'name',
        width       : 130,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Surname',
        dataIndex   : 'surname',
        width       : 130,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Phone',
        dataIndex   : 'phone',
        width       : 130,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Email',
        dataIndex   : 'email',
        width       : 190,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Address',
        dataIndex   : 'address',
        width       : 190,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Data used',
        dataIndex   : 'perc_data_used',
        hidden      : true,
        width       : 170,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) {
            return Rd.util.Ui.usageHtml(v, null);
        }
    }, {
        text        : 'Time used',
        dataIndex   : 'perc_time_used',
        hidden      : true,
        width       : 170,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) {
            return Rd.util.Ui.usageHtml(v, null);
        }
    }, {
        text        : 'Last seen',
        dataIndex   : 'last_contact',
        width       : 190,
        rdFilter    : { type: 'date' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui, ls = r.get('last_seen') || {}, out;
            if (ls.status === 'online') {
                out = '<span class="rd-seen on' + (ls.stale ? ' stale' : '') + '"><span class="rd-dot"></span>Online ' + U.esc(ls.span || '') + '</span>';
            } else if (ls.status === 'offline') {
                out = '<span class="rd-seen"><span class="rd-dot"></span>Offline ' + U.esc(ls.span || '') + '</span>';
            } else {
                out = '<span class="rd-muted">Never</span>';
            }
            return out + (v ? '<div class="rd-sub num">' + U.esc(U.fmtDate(v, 'j M Y H:i')) + '</div>' : '');
        }
    }, {
        text        : 'Last accepted',
        dataIndex   : 'last_accept_time',
        hidden      : true,
        width       : 150,
        rdFilter    : { type: 'date' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var w = r.get('last_accept_time_in_words');
            return v && w ? Rd.util.Ui.esc(w) : '<span class="rd-muted">Never</span>';
        }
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
        renderer    : function (v, r) {
            var w = r.get('last_reject_time_in_words');
            return v && w ? Rd.util.Ui.esc(w) : '<span class="rd-muted">Never</span>';
        }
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
        text        : 'Framed IP',
        dataIndex   : 'framedipaddress',
        width       : 140,
        hidden      : true,
        sortable    : false,
        cell        : { cls: 'mono' }
    }, {
        text        : 'Static IP',
        dataIndex   : 'static_ip',
        width       : 140,
        hidden      : true,
        rdFilter    : { type: 'string' },
        cell        : { cls: 'mono' }
    }, {
        text        : 'MAC address',
        dataIndex   : 'mac_address',
        width       : 160,
        hidden      : true,
        rdFilter    : { type: 'string' },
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
        text        : 'Site',
        dataIndex   : 'site',
        width       : 130,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'PPSK',
        dataIndex   : 'ppsk',
        width       : 160,
        hidden      : true,
        rdFilter    : { type: 'string' },
        cell        : { cls: 'mono' }
    }, {
        text        : 'VLAN',
        dataIndex   : 'vlan',
        width       : 110,
        hidden      : true,
        rdFilter    : { type: 'number' },
        cell        : { encodeHtml: false },
        renderer    : function (v) {
            // The backend sends "Default VLAN" when the user has no VLAN of their own
            return (v === null || v === undefined || v === '' || isNaN(v)) ?
                '<span class="rd-muted">Default</span>' :
                '<span class="num">' + Rd.util.Ui.esc(v) + '</span>';
        }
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
    }]
});
