/**
 * Base of an AP's SQM, WAN and VPN screens (Classic's pnlApViewSqm, pnlApViewWan,
 * pnlApViewVpn): a card per item (exit with SQM, WAN interface, VPN connection) to pick one,
 * then the picked one's traffic over the span and its details. A subclass sets the title, may
 * add toolbar items (extra) or hide the shared span (noSpan), and pairs with a vcApStats subclass.
 */
Ext.define('Rd.view.aps.pnlApStats', {
    extend      : 'Ext.Container',
    xtype       : 'pnlApStats',

    requires    : [
        'Rd.view.meshes.MeshMonitor',
        'Ext.chart.CartesianChart',
        'Ext.chart.axis.Numeric',
        'Ext.chart.axis.Category',
        'Ext.chart.series.Bar',
        'Ext.chart.interactions.ItemHighlight'
    ],

    config      : { apId: null },

    cls         : 'rd-panel rd-mon',
    layout      : { type: 'vbox', align: 'stretch' },

    TITLE       : '',
    CHART_TITLES: null,

    extraTools: function () { return []; },

    noSpan: false,

    constructor: function (config) {
        var M = Rd.view.meshes.MeshMonitor;
        config = Ext.apply({}, config);
        config.items = [M.toolbar(this.TITLE, this.extraTools(), this.noSpan), {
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
                cls         : 'rd-apstat-cards'
            }, {
                xtype       : 'container',
                reference   : 'pickedBox',
                cls         : 'rd-mon-row',
                layout      : { type: 'hbox', align: 'stretch', wrap: true },
                items: [{
                    xtype       : 'container',
                    cls         : 'rd-mon-card',
                    flex        : 2,
                    minWidth    : 360,
                    layout      : { type: 'vbox', align: 'stretch' },
                    items       : [{ xtype: 'component', reference: 'chartHead', cls: 'rd-mon-cardh' }, M.chart('chart', 220, this.CHART_TITLES)]
                }, {
                    xtype       : 'component',
                    reference   : 'detail',
                    cls         : 'rd-mon-card rd-apstat-detail',
                    flex        : 1,
                    minWidth    : 260
                }]
            }]
        }];
        this.callParent([config]);
    }
});
