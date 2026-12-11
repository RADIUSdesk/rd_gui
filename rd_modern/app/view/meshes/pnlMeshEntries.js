/**
 * Configure › Entry points of one mesh (Classic's gridMeshEntries): the SSIDs the nodes
 * broadcast, with their security, band and options. Tap one to edit it in a drawer
 * (Rd.view.meshes.pnlMeshEntry).
 */
Ext.define('Rd.view.meshes.pnlMeshEntries', {
    extend      : 'Ext.Container',
    xtype       : 'pnlMeshEntries',

    requires    : [
        'Rd.view.meshes.vcMeshEntries',
        'Rd.view.meshes.pnlMeshEntry'
    ],

    config      : {
        meshId  : null
    },

    controller  : 'vcMeshEntries',
    cls         : 'rd-panel rd-meshentries',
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
            html        : '<b>Entry points</b>'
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
            text        : 'New entry point',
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
        BANDS: {
            two         : '2.4 GHz',
            five        : '5 GHz',
            both        : '2.4 & 5 GHz',
            five_lower  : '5 GHz lower',
            five_upper  : '5 GHz upper'
        },

        SECURITY: {
            none            : 'Open',
            wep             : 'WEP',
            psk             : 'WPA Personal',
            psk2            : 'WPA2 Personal',
            ppsk_no_radius  : 'PPSK without RADIUS',
            ppsk            : 'PPSK with RADIUS',
            wpa             : 'WPA Enterprise',
            wpa2            : 'WPA2 Enterprise'
        }
    }
});
