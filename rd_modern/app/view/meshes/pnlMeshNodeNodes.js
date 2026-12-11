/**
 * Monitor › Node ↔ Nodes of one mesh (Classic's gridMeshViewNodeNodes): how well the nodes
 * hear each other over the span. First a matrix, node by node, coloured by the average
 * signal, so a weak or one-sided link shows at a glance (Classic only had a long grid);
 * then every link with its signal, rates, retries and data. Tap a cell for its link.
 */
Ext.define('Rd.view.meshes.pnlMeshNodeNodes', {
    extend      : 'Ext.Container',
    xtype       : 'pnlMeshNodeNodes',

    requires    : [
        'Rd.view.meshes.MeshMonitor',
        'Rd.view.meshes.vcMeshNodeNodes'
    ],

    config      : {
        meshId  : null
    },

    controller  : 'vcMeshNodeNodes',
    cls         : 'rd-panel rd-mon',
    layout      : { type: 'vbox', align: 'stretch' },

    constructor: function (config) {
        config = Ext.apply({}, config);
        config.items = [Rd.view.meshes.MeshMonitor.toolbar('Node ↔ Nodes'), {
            xtype       : 'container',
            flex        : 1,
            scrollable  : 'y',
            cls         : 'rd-mon-body',
            layout      : { type: 'vbox', align: 'stretch' },
            items: [{
                xtype       : 'component',
                reference   : 'matrix',
                cls         : 'rd-mon-card rd-mon-matrixcard'
            }, {
                xtype       : 'component',
                reference   : 'list',
                cls         : 'rd-mon-list'
            }]
        }];
        this.callParent([config]);
    }
});
