/**
 * Accounting sessions. Every column of the Classic grid (gridRadaccts in rd/classic), shown or
 * hidden by default as Classic does. The four Permanent user columns (Admin state, Site, Extra
 * name, Extra value) only have data with "More info" on, so they are offered only then.
 * Header menu and rdFilter: see Rd.view.common.gridList. Data and time columns get no
 * "Filter…": the backend only filters them as text (Classic offers that, but it matches digits).
 */
Ext.define('Rd.view.activityMonitor.gridRadaccts', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridRadaccts',

    emptyText   : '<div class="rd-placeholder"><h2>No sessions</h2><p>Nobody is online right now with these filters. Switch to <b>All sessions</b> to see earlier ones.</p></div>',

    statics: {
        PU_COLUMNS: ['pu_admin_state', 'pu_site', 'pu_extra_name', 'pu_extra_value'],

        /** Online sessions: how long, with a hollow dot when the NAS stopped sending updates. */
        stopTime: function (v, r) {
            var U = Rd.util.Ui;
            if (r.get('active')) {
                return '<span class="rd-seen on' + (r.get('stale') ? ' stale' : '') + '"' +
                    (r.get('stale') ? ' title="No accounting update for a while: the session may be stale"' : '') +
                    '><span class="rd-dot"></span>Online ' + U.esc(r.get('online_human') || '') + '</span>';
            }
            return v ? '<span class="num">' + U.esc(v) + '</span>' : '';
        },

        /** Opens the user's usage graph (as in Classic); with "More info" an icon also opens the Permanent user. */
        username: function (v, r) {
            var U = Rd.util.Ui, pu = r.get('permanent_user');
            return '<a class="rd-link mono" data-graph="user" data-item="' + U.esc(v) + '" title="Usage graph">' + U.esc(v) + '</a>' +
                (pu && pu.id ? ' <a class="rd-pulink" href="#cloud/' + Rd.util.Session.cloudId + '/users/' + pu.id + '" title="Open this permanent user">' +
                    U.icon('users') + '</a>' : '');
        },

        /** Opens the device's usage graph (as in Classic). */
        mac: function (v, r) {
            var U = Rd.util.Ui;
            return (v ? '<a class="rd-link mono" data-graph="device" data-item="' + U.esc(v) + '" title="Usage graph of this device">' + U.esc(v) + '</a>' : '') +
                (r.get('alias') ? '<div class="rd-sub">' + U.esc(r.get('alias')) + '</div>' : '');
        },

        octets: function (dir) {
            return function (v) {
                return v === null || v === undefined ? '' : '<span class="rd-io"><i class="x-fa fa-arrow-' + dir + '"></i> <span class="num">' + Rd.util.Ui.bytes(v) + '</span></span>';
            };
        }
    },

    columns: [{
        text: 'Session ID', dataIndex: 'acctsessionid', width: 170, hidden: true, rdFilter: { type: 'string' }, cell: { cls: 'mono' }
    }, {
        text: 'Unique ID', dataIndex: 'acctuniqueid', width: 260, hidden: true, rdFilter: { type: 'string' }, cell: { cls: 'mono' }
    }, {
        text        : 'Username',
        dataIndex   : 'username',
        flex        : 2,
        minWidth    : 180,
        hideable    : false,
        rdFilter    : { type: 'string', control: 'q' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.activityMonitor.gridRadaccts.username(v, r); }
    }, {
        text: 'Group name', dataIndex: 'groupname', width: 130, hidden: true, rdFilter: { type: 'string' }
    }, {
        text: 'Realm', dataIndex: 'realm', flex: 1, minWidth: 120, rdFilter: { type: 'string', control: 'fRealm' }
    }, {
        text: 'NAS IP address', dataIndex: 'nasipaddress', width: 140, hidden: true, rdFilter: { type: 'string' }, cell: { cls: 'num' }
    }, {
        text: 'NAS identifier', dataIndex: 'nasidentifier', flex: 1, minWidth: 130, rdFilter: { type: 'string' }
    }, {
        text: 'NAS port ID', dataIndex: 'nasportid', width: 120, hidden: true, rdFilter: { type: 'string' }
    }, {
        text: 'NAS port type', dataIndex: 'nasporttype', width: 120, hidden: true, rdFilter: { type: 'string' }
    }, {
        text        : 'Start time',
        dataIndex   : 'acctstarttime',
        width       : 185,
        rdFilter    : { type: 'date' },
        cell        : { cls: 'num' }
    }, {
        text        : 'Stop time',
        dataIndex   : 'acctstoptime',
        width       : 185,
        rdFilter    : { type: 'date' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.activityMonitor.gridRadaccts.stopTime(v, r); }
    }, {
        text        : 'Session time',
        dataIndex   : 'acctsessiontime',
        width       : 120,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return v === null || v === undefined ? '' : '<span class="num">' + Rd.util.Ui.duration(v) + '</span>'; }
    }, {
        text: 'Account authentic', dataIndex: 'acctauthentic', width: 130, hidden: true, rdFilter: { type: 'string' }
    }, {
        text: 'Connect info start', dataIndex: 'connectinfo_start', width: 150, hidden: true, rdFilter: { type: 'string' }
    }, {
        text: 'Connect info stop', dataIndex: 'connectinfo_stop', width: 150, hidden: true, rdFilter: { type: 'string' }
    }, {
        text        : 'Data in',
        dataIndex   : 'acctinputoctets',
        width       : 120,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.activityMonitor.gridRadaccts.octets('down')(v); }
    }, {
        text        : 'Data out',
        dataIndex   : 'acctoutputoctets',
        width       : 120,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.activityMonitor.gridRadaccts.octets('up')(v); }
    }, {
        text: 'Called station ID', dataIndex: 'calledstationid', width: 170, hidden: true, rdFilter: { type: 'string' }, cell: { cls: 'mono' }
    }, {
        text        : 'Calling station (MAC)',
        dataIndex   : 'callingstationid',
        width       : 180,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.activityMonitor.gridRadaccts.mac(v, r); }
    }, {
        text: 'Terminate cause', dataIndex: 'acctterminatecause', width: 150, hidden: true, rdFilter: { type: 'string' }
    }, {
        text: 'Service type', dataIndex: 'servicetype', width: 130, hidden: true, rdFilter: { type: 'string' }
    }, {
        text: 'Framed protocol', dataIndex: 'framedprotocol', width: 130, hidden: true, rdFilter: { type: 'string' }
    }, {
        text: 'Framed IP address', dataIndex: 'framedipaddress', width: 150, rdFilter: { type: 'string' }, cell: { cls: 'num' }
    }, {
        text: 'Start delay', dataIndex: 'acctstartdelay', width: 110, hidden: true
    }, {
        text: 'Stop delay', dataIndex: 'acctstopdelay', width: 110, hidden: true
    }, {
        text: 'X-Ascend session key', dataIndex: 'xascendsessionsvrkey', width: 170, hidden: true, rdFilter: { type: 'string' }
    }, {
        text: 'Operator name', dataIndex: 'operator_name', width: 140, hidden: true, rdFilter: { type: 'string' }
    }, {
        text        : 'Admin state',
        dataIndex   : 'pu_admin_state',
        width       : 130,
        hidden      : true,
        hideable    : false,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return v ? Rd.util.Ui.pill(String(v).toLowerCase()) : ''; }
    }, {
        text: 'Site', dataIndex: 'pu_site', width: 130, hidden: true, hideable: false, rdFilter: { type: 'string' }
    }, {
        text: 'Extra name', dataIndex: 'pu_extra_name', width: 130, hidden: true, hideable: false, rdFilter: { type: 'string' }
    }, {
        text: 'Extra value', dataIndex: 'pu_extra_value', width: 130, hidden: true, hideable: false, rdFilter: { type: 'string' }
    }]
});
