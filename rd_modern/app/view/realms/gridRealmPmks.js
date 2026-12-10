/**
 * PMKs of a realm: the Classic grid's columns (SSID, PPSK, PMK, Created, Modified; ID
 * hidden). PMKs are made by the backend, so rows cannot be selected or opened.
 */
Ext.define('Rd.view.realms.gridRealmPmks', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridRealmPmks',

    emptyText   : '<div class="rd-placeholder"><h2>No PMKs</h2><p>Each SSID gets a PMK for every permanent user of this realm with a PPSK. Add an SSID, or give users a PPSK.</p></div>',

    selectable  : {
        mode    : 'single',
        checkbox: false,
        rows    : false,
        cells   : false,
        columns : false
    },

    columns: [{
        text        : 'ID',
        dataIndex   : 'id',
        width       : 90,
        hidden      : true
    }, {
        text        : 'SSID',
        dataIndex   : 'realm_ssid_name',
        flex        : 1,
        minWidth    : 170,
        hideable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) {
            return '<div class="rd-ucell"><div class="rd-avatar">' + Rd.util.Ui.icon('wifi') + '</div><div class="n">' + Rd.util.Ui.esc(v) + '</div></div>';
        }
    }, {
        text        : 'PPSK',
        dataIndex   : 'ppsk',
        flex        : 1,
        minWidth    : 150,
        rdFilter    : { type: 'string', control: 'q' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return '<span class="mono">' + Rd.util.Ui.esc(v) + '</span>'; }
    }, {
        text        : 'PMK',
        dataIndex   : 'pmk',
        flex        : 2,
        minWidth    : 300,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return '<span class="mono rd-pmk" title="' + Rd.util.Ui.esc(v) + '">' + Rd.util.Ui.esc(v) + '</span>'; }
    }, {
        text        : 'Created',
        dataIndex   : 'created',
        width       : 140,
        rdFilter    : { type: 'date' },
        renderer    : function (v) { return v ? Rd.util.Ui.fmtDate(v) : ''; }
    }, {
        text        : 'Modified',
        dataIndex   : 'modified',
        width       : 140,
        rdFilter    : { type: 'date' },
        renderer    : function (v) { return v ? Rd.util.Ui.fmtDate(v) : ''; }
    }]
});
