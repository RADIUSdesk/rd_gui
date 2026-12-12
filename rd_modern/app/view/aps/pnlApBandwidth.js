/**
 * Monitor › Bandwidth of an AP (Classic's pnlViewBandwidth): the traffic of the clients behind
 * the exit points that collect network stats, over the span: the totals, the data over time,
 * then the clients and the protocols with the most data. Tap a client to see its protocols,
 * a protocol to see its clients (Classic's Traffic and Protocols views and their drill down).
 */
Ext.define('Rd.view.aps.pnlApBandwidth', {
    extend      : 'Ext.Container',
    xtype       : 'pnlApBandwidth',

    requires    : [
        'Rd.view.meshes.MeshMonitor',
        'Rd.view.aps.vcApBandwidth',
        'Ext.chart.CartesianChart',
        'Ext.chart.axis.Numeric',
        'Ext.chart.axis.Category',
        'Ext.chart.series.Bar',
        'Ext.chart.interactions.ItemHighlight'
    ],

    config      : { apId: null },

    controller  : 'vcApBandwidth',
    cls         : 'rd-panel rd-mon',
    layout      : { type: 'vbox', align: 'stretch' },

    constructor: function (config) {
        var M = Rd.view.meshes.MeshMonitor;
        config = Ext.apply({}, config);
        config.items = [M.toolbar('Bandwidth', [{
            xtype       : 'selectfield',
            reference   : 'iface',
            cls         : 'rd-chip rd-mon-filter',
            width       : 260,
            options     : [],
            hidden      : true,
            listeners   : { change: 'onIfaceChange' }
        }]), {
            xtype       : 'container',
            flex        : 1,
            scrollable  : 'y',
            cls         : 'rd-mon-body',
            layout      : { type: 'vbox', align: 'stretch' },
            items: [{
                xtype       : 'component',
                reference   : 'filters',
                cls         : 'rd-bw-filters',
                hidden      : true
            }, {
                xtype       : 'component',
                reference   : 'kpis',
                cls         : 'rd-mon-kpis'
            }, {
                xtype       : 'container',
                reference   : 'chartBox',
                cls         : 'rd-mon-card',
                layout      : { type: 'vbox', align: 'stretch' },
                items       : [{ xtype: 'component', reference: 'chartHead', cls: 'rd-mon-cardh' }, M.chart('chart', 220)]
            }, {
                xtype       : 'container',
                reference   : 'tops',
                cls         : 'rd-mon-row',
                layout      : { type: 'hbox', align: 'stretch', wrap: true },
                items: [
                    { xtype: 'component', reference: 'clients', cls: 'rd-mon-card rd-mon-share', flex: 1, minWidth: 300 },
                    { xtype: 'component', reference: 'protocols', cls: 'rd-mon-card rd-mon-share', flex: 1, minWidth: 300 }
                ]
            }, {
                xtype       : 'component',
                reference   : 'empty',
                hidden      : true
            }]
        }];
        this.callParent([config]);
    }
});
