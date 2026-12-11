/**
 * Configure › Nodes of one mesh (Classic's gridNodes): the nodes with their model (and its
 * photo), MAC, mesh IP, extra SSIDs and how they reach the internet. Tap one to edit it in a
 * drawer (Rd.view.meshes.pnlMeshNode); add or delete nodes here.
 */
Ext.define('Rd.view.meshes.pnlMeshNodes', {
    extend      : 'Ext.Container',
    xtype       : 'pnlMeshNodes',

    requires    : [
        'Rd.view.meshes.vcMeshNodes',
        'Rd.view.meshes.pnlMeshNode'
    ],

    config      : {
        meshId  : null
    },

    controller  : 'vcMeshNodes',
    cls         : 'rd-panel rd-meshexits rd-meshnodes',
    layout      : { type: 'vbox', align: 'stretch' },

    items: [{
        xtype   : 'container',
        cls     : 'rd-toolbar',
        layout  : { type: 'hbox', align: 'center' },
        items: [{
            xtype       : 'component',
            reference   : 'title',
            cls         : 'rd-topo-title',
            html        : '<b>Nodes</b>'
        }, {
            xtype       : 'textfield',
            reference   : 'search',
            cls         : 'rd-search',
            placeholder : 'Name, MAC, model or IP',
            clearable   : true,
            margin      : '0 0 0 12',
            flex        : 1,
            maxWidth    : 280,
            listeners   : { change: { fn: 'render', buffer: 150 } }
        }, {
            xtype       : 'component',
            flex        : 1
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
            text        : 'Add node',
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
        /** How a node reaches the internet: [label, icon] per internet_connection. */
        LINKS: {
            auto_detect : ['Auto detect', 'fa-magic'],
            wan_static  : ['WAN, static address', 'fa-ethernet'],
            wan_pppoe   : ['WAN, PPPoE', 'fa-ethernet'],
            wifi        : ['Wi-Fi client', 'fa-wifi'],
            wifi_static : ['Wi-Fi client, static address', 'fa-wifi'],
            wifi_pppoe  : ['Wi-Fi client, PPPoE', 'fa-wifi'],
            qmi         : ['LTE / 4G', 'fa-signal'],
            mwan        : ['Multi-WAN', 'fa-random']
        },

        photo: function (file) {
            return '/cake4/rd_cake/img/hardwares/' + encodeURIComponent(file || 'hardware.png');
        },

        /** "80:af:ca:53:b2:b4", "80afca53b2b4" → "80-AF-CA-53-B2-B4" (as the nodes report it); null when it is not a MAC. */
        mac: function (v) {
            var h = String(v || '').replace(/[^0-9a-f]/gi, '');
            return h.length === 12 && /^[0-9a-f:.\- ]+$/i.test(String(v).trim()) ? h.toUpperCase().match(/../g).join('-') : null;
        }
    }
});
