/**
 * Monitor › Nodes of one mesh (Classic's gridMeshViewNodeDetails): a card per node with what
 * matters first (online or not, gateway, uptime, the last 24 hours, memory and load), then how it
 * reaches the internet (a Wi-Fi client or LTE uplink's signal opens its detail), its
 * addresses, firmware, radio and last command. Select nodes to restart them or run a command
 * on them; a node's menu also opens its command history (Rd.view.meshes.pnlMeshNodeCmd).
 */
Ext.define('Rd.view.meshes.pnlMeshNodeDetails', {
    extend      : 'Ext.Container',
    xtype       : 'pnlMeshNodeDetails',

    requires    : [
        'Rd.view.meshes.MeshMonitor',
        'Rd.view.meshes.vcMeshNodeDetails',
        'Rd.view.meshes.pnlMeshNodeCmd'
    ],

    config      : {
        meshId  : null
    },

    controller  : 'vcMeshNodeDetails',
    cls         : 'rd-panel rd-mon',
    layout      : { type: 'vbox', align: 'stretch' },

    constructor: function (config) {
        config = Ext.apply({}, config);
        config.items = [Rd.view.meshes.MeshMonitor.toolbar('Nodes', [{
            xtype       : 'component',
            reference   : 'selInfo',
            cls         : 'rd-muted rd-mon-sel'
        }, {
            xtype       : 'button',
            reference   : 'restartBtn',
            cls         : 'rd-btn ghost',
            iconCls     : 'x-fa fa-power-off',
            text        : 'Restart',
            disabled    : true,
            handler     : 'onRestartSelected'
        }, {
            xtype       : 'button',
            reference   : 'cmdBtn',
            cls         : 'rd-btn ghost',
            iconCls     : 'x-fa fa-terminal',
            text        : 'Run command',
            disabled    : true,
            handler     : 'onCommandSelected'
        }], true), {
            xtype       : 'container',
            flex        : 1,
            scrollable  : 'y',
            cls         : 'rd-mon-body',
            layout      : { type: 'vbox', align: 'stretch' },
            items: [{
                xtype       : 'component',
                reference   : 'kpis',
                cls         : 'rd-mon-kpis'
            }, {
                xtype       : 'component',
                reference   : 'cards',
                cls         : 'rd-mon-nodes'
            }]
        }];
        this.callParent([config]);
    }
});
