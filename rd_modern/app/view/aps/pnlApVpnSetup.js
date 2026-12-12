/**
 * Configure › VPN connections of an AP (Classic's pnlApVpnConnections, one form with a block
 * per connection): the connections as a list, each opening in a drawer (Rd.view.aps.pnlApVpnConn).
 */
Ext.define('Rd.view.aps.pnlApVpnSetup', {
    extend      : 'Ext.Container',
    xtype       : 'pnlApVpnSetup',

    requires    : ['Rd.view.aps.vcApVpnSetup', 'Rd.view.aps.pnlApVpnConn'],

    config      : { apId: null },

    controller  : 'vcApVpnSetup',
    cls         : 'rd-panel',
    layout      : { type: 'vbox', align: 'stretch' },

    items: [{
        xtype   : 'container',
        cls     : 'rd-toolbar',
        layout  : { type: 'hbox', align: 'center' },
        items   : [
            { xtype: 'component', reference: 'title', cls: 'rd-topo-title', html: '<b>VPN connections</b>', flex: 1 },
            { xtype: 'button', cls: 'rd-iconbtn', iconCls: 'x-fa fa-sync-alt', tooltip: 'Reload', handler: 'load', margin: '0 8 0 0' },
            { xtype: 'button', cls: 'rd-btn primary', iconCls: 'x-fa fa-plus', text: 'New VPN connection', handler: 'onAdd' }
        ]
    }, {
        xtype       : 'component',
        reference   : 'list',
        flex        : 1,
        scrollable  : 'y',
        cls         : 'rd-entries'
    }]
});
