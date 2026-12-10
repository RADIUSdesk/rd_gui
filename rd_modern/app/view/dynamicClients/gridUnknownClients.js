/** Unknown RADIUS clients: the Classic grid's columns (NAS-Identifier, Called-Station-Id, Last contact, From IP). */
Ext.define('Rd.view.dynamicClients.gridUnknownClients', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridUnknownClients',

    emptyText   : '<div class="rd-placeholder"><h2>No unknown clients</h2><p>Every NAS that sent a request matches a RADIUS client.</p></div>',

    columns: [{
        text        : 'NAS-Identifier',
        dataIndex   : 'nasidentifier',
        flex        : 1,
        minWidth    : 200,
        hideable    : false,
        rdFilter    : { type: 'string', control: 'q' },
        cell        : { encodeHtml: false },
        renderer    : function (v) {
            var U = Rd.util.Ui;
            return '<div class="rd-ucell"><div class="rd-avatar">' + U.icon('router') + '</div><div class="n mono">' + (v ? U.esc(v) : '<span class="rd-muted">(none)</span>') + '</div></div>';
        }
    }, {
        text        : 'Called-Station-Id',
        dataIndex   : 'calledstationid',
        flex        : 1,
        minWidth    : 180,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v) { return v ? '<span class="mono">' + Rd.util.Ui.esc(v) + '</span>' : '<span class="rd-muted">—</span>'; }
    }, {
        text        : 'Last contact',
        dataIndex   : 'last_contact',
        width       : 160,
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.dynamicClients.gridDynamicClients.contactHtml(v, r.get('last_contact_human')); }
    }, {
        text        : 'From IP',
        dataIndex   : 'last_contact_ip',
        width       : 200,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.dynamicClients.gridDynamicClients.ipHtml(r.getData()); }
    }]
});
