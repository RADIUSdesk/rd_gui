/**
 * Configure › Exit points of one mesh (Classic's gridMeshExits): how the clients of its
 * entry points get out (bridge, NAT, captive portal, VLAN, OpenVPN, PPPoE). Tap one to edit
 * it in a drawer (Rd.view.meshes.pnlMeshExit).
 */
Ext.define('Rd.view.meshes.pnlMeshExits', {
    extend      : 'Ext.Container',
    xtype       : 'pnlMeshExits',

    requires    : [
        'Rd.view.meshes.vcMeshExits',
        'Rd.view.meshes.pnlMeshExit'
    ],

    config      : {
        meshId  : null
    },

    controller  : 'vcMeshExits',
    cls         : 'rd-panel rd-meshexits',
    layout      : { type: 'vbox', align: 'stretch' },

    items: [{
        xtype   : 'container',
        cls     : 'rd-toolbar',
        layout  : { type: 'hbox', align: 'center' },
        items: [{
            xtype       : 'component',
            reference   : 'title',
            cls         : 'rd-topo-title',
            flex        : 1,
            html        : '<b>Exit points</b>'
        }, {
            xtype       : 'button',
            cls         : 'rd-iconbtn',
            iconCls     : 'x-fa fa-sync-alt',
            tooltip     : 'Reload',
            reference   : 'reloadBtn',
            handler     : 'reload'
        }, {
            xtype       : 'button',
            cls         : 'rd-btn primary',
            iconCls     : 'x-fa fa-plus',
            text        : 'New exit point',
            margin      : '0 0 0 8',
            handler     : 'onAdd'
        }]
    }, {
        xtype       : 'component',
        reference   : 'list',
        cls         : 'rd-entries',
        flex        : 1,
        scrollable  : 'y'
    }],

    statics: {
        /** Exit point types: [id, label, icon, what it does]. */
        TYPES: [
            ['bridge', 'Ethernet bridge', 'fa-bars', 'Clients join the LAN of the gateway node'],
            ['nat', 'NAT + DHCP', 'fa-arrows-alt', 'The gateway node gives clients addresses and NATs them out'],
            ['captive_portal', 'Captive portal', 'fa-key', 'Clients log in on a Coova captive portal first'],
            ['tagged_bridge', 'Layer 2 tagged bridge', 'fa-tag', 'Clients join a VLAN on the gateway node\'s LAN'],
            ['tagged_bridge_l3', 'Layer 3 tagged bridge', 'fa-tag', 'A VLAN interface with its own address (for a captive portal upstream)'],
            ['openvpn_bridge', 'OpenVPN bridge', 'fa-quote-right', 'Clients are bridged over an OpenVPN tunnel'],
            ['pppoe_server', 'PPPoE server', 'fa-link', 'Clients dial in with PPPoE']
        ],

        type: function (id) {
            return Ext.Array.findBy(Rd.view.meshes.pnlMeshExits.TYPES, function (t) { return t[0] === id; }) || [id, id, 'fa-sign-out-alt', ''];
        }
    }
});
