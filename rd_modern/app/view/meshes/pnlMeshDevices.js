/**
 * Monitor › SSID ↔ Device and Node ↔ Device of one mesh (Classic's pnlMeshViewEntries with
 * gridMeshViewEntries / gridMeshViewNodes). One screen instead of Classic's graph / list
 * toggle: the totals, the data over the span, where it went (per SSID or per node), then
 * every device seen, grouped per SSID (by: 'ssid') or per node (by: 'node'), with a readable
 * signal, its data both ways, its rates and its block / limit / firewall state. Tap a device
 * for its own graph and the alias, limit, block and firewall actions
 * (Rd.view.meshes.pnlMeshDevice).
 */
Ext.define('Rd.view.meshes.pnlMeshDevices', {
    extend      : 'Ext.Container',
    xtype       : 'pnlMeshDevices',

    requires    : [
        'Rd.view.meshes.MeshMonitor',
        'Rd.view.meshes.vcMeshDevices',
        'Rd.view.meshes.pnlMeshDevice',
        'Ext.chart.CartesianChart',
        'Ext.chart.axis.Numeric',
        'Ext.chart.axis.Category',
        'Ext.chart.series.Bar',
        'Ext.chart.interactions.ItemHighlight'
    ],

    config      : {
        meshId  : null,
        by      : 'ssid'
    },

    controller  : 'vcMeshDevices',
    cls         : 'rd-panel rd-mon',
    layout      : { type: 'vbox', align: 'stretch' },

    /** The items need Rd.view.meshes.MeshMonitor, which is only sure to be loaded by now. */
    constructor: function (config) {
        var M = Rd.view.meshes.MeshMonitor, node = (config && config.by || this.config.by) === 'node';
        config = Ext.apply({}, config);
        config.items = [M.toolbar(node ? 'Node ↔ Device' : 'SSID ↔ Device', [{
            xtype       : 'selectfield',
            reference   : 'filter',
            cls         : 'rd-chip rd-mon-filter',
            width       : 210,
            options     : [],
            listeners   : { change: 'onFilterChange' }
        }]), {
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
                xtype       : 'container',
                cls         : 'rd-mon-row',
                layout      : { type: 'hbox', align: 'stretch', wrap: true },
                items: [{
                    xtype       : 'container',
                    cls         : 'rd-mon-card',
                    flex        : 2,
                    minWidth    : 360,
                    layout      : { type: 'vbox', align: 'stretch' },
                    items       : [{ xtype: 'component', reference: 'chartHead', cls: 'rd-mon-cardh' }, M.chart('chart', 220)]
                }, {
                    xtype       : 'component',
                    reference   : 'share',
                    cls         : 'rd-mon-card rd-mon-share',
                    flex        : 1,
                    minWidth    : 260
                }]
            }, {
                xtype       : 'container',
                cls         : 'rd-mon-listbar',
                layout      : { type: 'hbox', align: 'center', wrap: true },
                items: [{
                    xtype       : 'component',
                    reference   : 'listTitle',
                    cls         : 'rd-section-t',
                    flex        : 1
                }, {
                    xtype       : 'textfield',
                    reference   : 'search',
                    cls         : 'rd-search',
                    width       : 230,
                    placeholder : 'MAC, alias or vendor',
                    clearable   : true,
                    autoComplete: false,
                    triggers    : { glass: { side: 'left', cls: 'rd-trig-glass', iconCls: 'x-fa fa-search', focusOnTap: true } },
                    listeners   : { change: { fn: 'renderList', buffer: 200 } }
                }, {
                    xtype       : 'segmentedbutton',
                    reference   : 'sortSeg',
                    cls         : 'rd-seg',
                    allowDepress: false,
                    value       : 'data',
                    items: [
                        { text: 'Most data', value: 'data' },
                        { text: 'Weakest signal', value: 'signal' },
                        { text: 'Last seen', value: 'seen' }
                    ],
                    listeners   : { change: 'renderList' }
                }]
            }, {
                xtype       : 'component',
                reference   : 'list',
                cls         : 'rd-mon-list'
            }]
        }];
        this.callParent([config]);
    }
});
