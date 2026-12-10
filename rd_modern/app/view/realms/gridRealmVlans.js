/**
 * VLANs of a realm: the Classic grid's columns (VLAN, Name, Comment, Assigned to shown;
 * ID, Created, Modified hidden).
 */
Ext.define('Rd.view.realms.gridRealmVlans', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridRealmVlans',

    emptyText   : '<div class="rd-placeholder"><h2>No VLANs</h2><p>Add a range or a single VLAN, then give permanent users of this realm one.</p></div>',

    columns: [{
        text        : 'ID',
        dataIndex   : 'id',
        width       : 90,
        hidden      : true
    }, {
        text        : 'VLAN',
        dataIndex   : 'vlan',
        width       : 140,
        hideable    : false,
        rdFilter    : { type: 'number' },
        cell        : { encodeHtml: false },
        renderer    : function (v) {
            return '<div class="rd-ucell"><div class="rd-avatar">' + Rd.util.Ui.icon('tag') + '</div><div class="n mono">' + Rd.util.Ui.esc(v) + '</div></div>';
        }
    }, {
        text        : 'Name',
        dataIndex   : 'name',
        flex        : 1,
        minWidth    : 160,
        rdFilter    : { type: 'string', control: 'q' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return v ? Rd.util.Ui.esc(v) : '<span class="rd-muted">—</span>'; }
    }, {
        text        : 'Comment',
        dataIndex   : 'comment',
        flex        : 1,
        minWidth    : 160,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return v ? Rd.util.Ui.esc(v) : '<span class="rd-muted">—</span>'; }
    }, {
        text        : 'Assigned to',
        dataIndex   : 'permanent_users',
        flex        : 1,
        minWidth    : 180,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) { return Rd.view.realms.gridRealmVlans.usersHtml(v); }
    }, {
        text        : 'Created',
        dataIndex   : 'created',
        width       : 140,
        hidden      : true,
        rdFilter    : { type: 'date' },
        renderer    : function (v) { return v ? Rd.util.Ui.fmtDate(v) : ''; }
    }, {
        text        : 'Modified',
        dataIndex   : 'modified',
        width       : 140,
        hidden      : true,
        rdFilter    : { type: 'date' },
        renderer    : function (v) { return v ? Rd.util.Ui.fmtDate(v) : ''; }
    }],

    statics: {
        /** Users that have the VLAN (links to them), or "Available". */
        usersHtml: function (list, all) {
            var U = Rd.util.Ui, max = all ? 1000 : 3;
            list = list || [];
            if (!list.length) {
                return '<span class="rd-pill ok"><span class="rd-dot"></span>Available</span>';
            }
            return list.slice(0, max).map(function (u) {
                return '<a class="rd-link mono" role="link" tabindex="0" data-username="' + U.esc(u.username) + '">' + U.esc(u.username) + '</a>';
            }).join(', ') + (list.length > max ? ' <span class="rd-tag">+' + (list.length - max) + '</span>' : '');
        }
    }
});
