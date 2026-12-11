/**
 * Monitor › Map of one mesh (Classic's pnlMeshEditLeafletMap, with Leaflet and OpenStreetMap):
 * the nodes where they stand, coloured by state, with the mesh links between them. A side list
 * shows every node, the ones not placed yet too. "Place nodes" makes the markers draggable,
 * puts unplaced nodes on the map, and saves the positions in one go.
 */
Ext.define('Rd.view.meshes.pnlMeshMap', {
    extend      : 'Ext.Container',
    xtype       : 'pnlMeshMap',

    requires    : [
        'Rd.view.meshes.vcMeshMap',
        'Rd.view.meshes.vcMeshOverview'
    ],

    config      : {
        meshId  : null
    },

    controller  : 'vcMeshMap',
    cls         : 'rd-panel rd-meshmap',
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
            html        : '<b>Map</b>'
        }, {
            xtype       : 'segmentedbutton',
            reference   : 'mode',
            cls         : 'rd-seg',
            allowDepress: false,
            value       : 'view',
            items       : [
                { text: 'View', value: 'view', iconCls: 'x-fa fa-eye' },
                { text: 'Place nodes', value: 'edit', iconCls: 'x-fa fa-map-pin' }
            ],
            listeners   : { change: 'onMode' }
        }, {
            xtype       : 'button',
            cls         : 'rd-iconbtn',
            iconCls     : 'x-fa fa-sync-alt',
            tooltip     : 'Reload',
            reference   : 'reloadBtn',
            margin      : '0 0 0 8',
            handler     : 'onReload'
        }]
    }, {
        xtype       : 'container',
        reference   : 'editBar',
        cls         : 'rd-mapbar',
        hidden      : true,
        layout      : { type: 'hbox', align: 'center', wrap: true },
        items: [
            { xtype: 'component', reference: 'editInfo', flex: 1, minWidth: 200 },
            { xtype: 'button', cls: 'rd-btn', text: 'Use this view as the default', reference: 'prefBtn', handler: 'onSavePref', iconCls: 'x-fa fa-crosshairs' },
            { xtype: 'button', cls: 'rd-btn', text: 'Undo', reference: 'undoBtn', handler: 'onUndo', disabled: true, margin: '0 0 0 8' },
            { xtype: 'button', cls: 'rd-btn primary', text: 'Save positions', reference: 'saveBtn', handler: 'onSave', disabled: true, margin: '0 0 0 8' }
        ]
    }, {
        xtype   : 'container',
        flex    : 1,
        layout  : { type: 'hbox', align: 'stretch' },
        items: [{
            xtype       : 'component',
            reference   : 'map',
            cls         : 'rd-map',
            flex        : 1
        }, {
            xtype       : 'component',
            reference   : 'side',
            cls         : 'rd-mapside',
            width       : 250,
            scrollable  : 'y'
        }]
    }]
});
