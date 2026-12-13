/**
 * Overview of one mesh: its nodes and the links between them as a graph (Classic's
 * pnlMeshViewNodes, drawn with Cytoscape and the same "avsdf" circle layout), with a node
 * list and the details of the node or link picked beside it. Reload with auto reload, as on
 * the lists. Data: mesh-reports/overview (see Rd.controller.cMeshes).
 */
Ext.define('Rd.view.meshes.pnlMeshOverview', {
    extend      : 'Ext.Container',
    xtype       : 'pnlMeshOverview',

    requires    : [
        'Rd.view.meshes.vcMeshOverview'
    ],

    config      : {
        meshId  : null
    },

    controller  : 'vcMeshOverview',
    cls         : 'rd-panel rd-meshov',
    layout      : { type: 'vbox', align: 'stretch' },

    items: [{
        xtype   : 'container',
        cls     : 'rd-toolbar',
        layout  : { type: 'hbox', align: 'center', wrap: true },
        items: [{
            xtype       : 'component',
            cls         : 'rd-topo-title',
            html        : '<b>Topology</b>'
        }, {
            xtype       : 'segmentedbutton',
            reference   : 'layoutSeg',
            cls         : 'rd-seg',
            allowDepress: false,
            items: [
                { text: 'Circle', value: 'avsdf', tooltip: 'Nodes on a circle (as in Classic)' },
                { text: 'Spread', value: 'cose', tooltip: 'Nodes that link well are drawn close together' }
            ],
            listeners   : { change: 'onLayoutChange' }
        }, {
            xtype       : 'button',
            cls         : 'rd-btn ghost',
            iconCls     : 'x-fa fa-expand',
            text        : 'Fit',
            tooltip     : 'Fit the whole mesh in view',
            handler     : 'onFit'
        }, {
            xtype       : 'component',
            reference   : 'legend',
            cls         : 'rd-topo-legend',
            flex        : 1,
            minWidth    : 0
        }, {
            xtype       : 'component',
            reference   : 'autoInfo',
            cls         : 'rd-autoinfo',
            hidden      : true
        }, {
            xtype       : 'button',
            reference   : 'autoBtn',
            cls         : 'rd-iconbtn rd-autobtn',
            iconCls     : 'x-fa fa-clock',
            tooltip     : 'Auto reload',
            arrow       : true
        }, {
            xtype       : 'button',
            reference   : 'reloadBtn',
            cls         : 'rd-iconbtn',
            iconCls     : 'x-fa fa-sync-alt',
            tooltip     : 'Reload',
            handler     : 'onReload'
        }]
    }, {
        xtype   : 'container',
        flex    : 1,
        layout  : { type: 'hbox', align: 'stretch' },
        cls     : 'rd-topo-body',
        items: [{
            xtype       : 'component',
            reference   : 'graph',
            cls         : 'rd-topo',
            flex        : 1,
            html        : '<div class="rd-topo-cy"></div><div class="rd-topo-msg"></div>'
        }, {
            xtype       : 'component',
            reference   : 'side',
            cls         : 'rd-topo-side',
            width       : 300,
            scrollable  : 'y'
        }]
    }]
});
