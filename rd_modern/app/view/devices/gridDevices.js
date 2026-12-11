/**
 * BYOD list. The Classic grid's columns (gridDevices in rd/classic): Owner, MAC address,
 * Description, Realm, Profile, Active, Last accept / reject (time, NAS, message), Data and
 * Time used, Created, Modified; hidden here where Classic hides them.
 */
Ext.define('Rd.view.devices.gridDevices', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridDevices',

    emptyText   : '<div class="rd-placeholder"><h2>No devices match</h2><p>Try a different search or clear the filters.</p></div>',

    columns: [{
        text        : 'Id',
        dataIndex   : 'id',
        width       : 90,
        hidden      : true,
        rdFilter    : { type: 'number' }
    }, {
        text        : 'Device',
        dataIndex   : 'name',
        flex        : 2,
        minWidth    : 230,
        hideable    : false,
        rdFilter    : { type: 'string', control: 'q' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui, d = r.get('description');
            return '<div class="rd-ucell"><div class="rd-avatar"><i class="x-fa fa-tablet-alt"></i></div><div>' +
                '<div class="n mono">' + U.esc(v) + '</div><div class="e">' + (d ? U.esc(d) : '<span class="rd-muted">No description</span>') + '</div></div></div>';
        }
    }, {
        text        : 'Owner',
        dataIndex   : 'permanent_user',
        flex        : 1,
        minWidth    : 150,
        rdFilter    : { type: 'string', control: 'fOwner' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui;
            return v ? '<a class="rd-link rd-owner mono" href="#cloud/' + Rd.util.Session.cloudId + '/users/' + encodeURIComponent(r.get('permanent_user_id')) + '">' + U.esc(v) + '</a>' : '<span class="rd-muted">—</span>';
        }
    }, {
        text        : 'Description',
        dataIndex   : 'description',
        width       : 180,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Status',
        dataIndex   : 'active',
        width       : 130,
        rdFilter    : { type: 'list', control: 'fActive' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.devices.gridDevices.activeHtml(v); }
    }, {
        text        : 'Realm',
        dataIndex   : 'realm',
        flex        : 1,
        minWidth    : 120,
        sortable    : false,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.common.gridList.realmLink(v, r.get('realm_id')); }
    }, {
        text        : 'Profile',
        dataIndex   : 'profile',
        flex        : 1,
        minWidth    : 140,
        sortable    : false,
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
        text        : 'Last accepted',
        dataIndex   : 'last_accept_time',
        width       : 170,
        rdFilter    : { type: 'date' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui, nas = r.get('last_accept_nas');
            return v ? U.esc(r.get('last_accept_time_in_words') || U.fmtDate(v, 'j M Y H:i')) + (nas ? '<div class="rd-sub">' + U.esc(nas) + '</div>' : '') :
                '<span class="rd-muted">Never</span>';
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
        text        : 'Data used',
        dataIndex   : 'perc_data_used',
        hidden      : true,
        width       : 170,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.util.Ui.usageHtml(v, null); }
    }, {
        text        : 'Time used',
        dataIndex   : 'perc_time_used',
        hidden      : true,
        width       : 170,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.util.Ui.usageHtml(v, null); }
    }, {
        text        : 'Created',
        dataIndex   : 'created',
        width       : 140,
        hidden      : true,
        rdFilter    : { type: 'date' },
        renderer    : function (v) { return v ? Rd.util.Ui.fmtDate(v, 'j M Y H:i') : ''; }
    }, {
        text        : 'Modified',
        dataIndex   : 'modified',
        width       : 140,
        hidden      : true,
        rdFilter    : { type: 'date' },
        renderer    : function (v) { return v ? Rd.util.Ui.fmtDate(v, 'j M Y H:i') : ''; }
    }],

    statics: {
        activeHtml: function (v) {
            return v ? '<span class="rd-pill ok"><span class="rd-dot"></span>Active</span>' :
                '<span class="rd-pill bad"><span class="rd-dot"></span>Disabled</span>';
        }
    }
});
