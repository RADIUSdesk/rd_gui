/**
 * Usage graph: data in and out per hour (Day), per day (Week, Month), with totals. The Modern
 * version of Classic's pnlUsageGraph, which every graph screen in Classic reuses: the only thing
 * that changes per caller is what the backend filters on, given here as
 *
 *   graphType  Classic's "type": permanent, voucher, device, activity_viewer, realm, nas,
 *              dynamic_client, nas_id
 *   item       Classic's "username": the username, voucher name, MAC, or realm / NAS id
 *   params     anything else to send (optional)
 *
 * Endpoint: user-stats/index.json?type=&username=&span=daily|weekly|monthly&day=d/m/Y&timezone_id=
 * (token and cloud_id come from the Ajax extra params). Use setTarget(graphType, item) to point an
 * existing graph at something else, e.g. when a drawer opens another user.
 */
Ext.define('Rd.view.common.pnlUsageGraph', {
    extend      : 'Ext.Container',
    xtype       : 'pnlUsageGraph',

    requires    : [
        'Rd.view.common.vcUsageGraph',
        'Rd.model.mUserStat',
        'Ext.chart.CartesianChart',
        'Ext.chart.axis.Numeric',
        'Ext.chart.axis.Category',
        'Ext.chart.series.Bar',
        'Ext.chart.interactions.ItemHighlight'
    ],

    controller  : 'vcUsageGraph',
    cls         : 'rd-usage-graph',
    layout      : { type: 'vbox', align: 'stretch' },

    config: {
        graphType   : 'permanent',
        item        : null,
        params      : null
    },

    items: [{
        xtype   : 'container',
        cls     : 'rd-ug-bar',
        layout  : { type: 'hbox', align: 'center', wrap: true },
        items: [{
            xtype       : 'segmentedbutton',
            reference   : 'span',
            cls         : 'rd-seg',
            allowDepress: false,
            value       : 'daily',
            items       : [
                { text: 'Day',   value: 'daily' },
                { text: 'Week',  value: 'weekly' },
                { text: 'Month', value: 'monthly' }
            ],
            listeners   : { change: 'onSpanChange' }
        }, {
            xtype       : 'container',
            cls         : 'rd-ug-nav',
            layout      : { type: 'hbox', align: 'center' },
            items: [{
                xtype       : 'button',
                reference   : 'back',
                cls         : 'rd-iconbtn',
                iconCls     : 'x-fa fa-chevron-left',
                handler     : 'onBack'
            }, {
                xtype       : 'datefield',
                reference   : 'day',
                cls         : 'rd-field rd-ug-day',
                width       : 140,
                dateFormat  : 'j M Y',
                clearable   : false,
                editable    : false,
                listeners   : { change: 'onDayChange' }
            }, {
                xtype       : 'button',
                reference   : 'fwd',
                cls         : 'rd-iconbtn',
                iconCls     : 'x-fa fa-chevron-right',
                handler     : 'onForward'
            }]
        }, {
            xtype       : 'combobox',
            reference   : 'tz',
            cls         : 'rd-chip rd-tz',
            width       : 250,
            label       : 'Time zone',
            labelAlign  : 'left',
            labelWidth  : 'auto',
            queryMode   : 'local',
            displayField: 'name',
            valueField  : 'id',
            forceSelection: true,
            anyMatch    : true,
            clearable   : false,
            store       : { fields: ['id', 'name'], data: [] },
            listeners   : { select: 'onTzChange' }
        }, {
            xtype       : 'component',
            flex        : 1
        }, {
            xtype       : 'button',
            cls         : 'rd-iconbtn',
            iconCls     : 'x-fa fa-sync-alt',
            tooltip     : 'Reload',
            handler     : 'load'
        }]
    }, {
        xtype       : 'component',
        reference   : 'totals',
        cls         : 'rd-ug-totals'
    }, {
        xtype       : 'container',
        flex        : 1,
        minHeight   : 260,
        layout      : 'fit',
        cls         : 'rd-ug-chartwrap',
        items: [{
            xtype       : 'cartesian',
            downloadServerUrl: 'about:blank',     // never downloaded; avoids Sencha's server (and its warning)
            reference   : 'chart',
            insetPadding: { top: 16, left: 8, right: 16, bottom: 8 },
            innerPadding: { left: 4, right: 4 },
            store       : { model: 'Rd.model.mUserStat', data: [] },
            // The legend is the swatches in the totals line (a sprite legend has its own white box)
            background  : { type: 'rect', fillStyle: 'rgba(0,0,0,0)' },
            interactions: ['itemhighlight'],
            axes: [{
                type        : 'numeric',
                position    : 'left',
                fields      : ['data_in', 'data_out'],
                minimum     : 0,
                majorTickSteps: 4,
                renderer    : function (axis, label) { return Rd.util.Ui.bytes(label); }
            }, {
                type        : 'category',
                position    : 'bottom',
                fields      : ['time_unit']
            }],
            series: [{
                type        : 'bar',
                title       : ['Data in', 'Data out'],
                xField      : 'time_unit',
                yField      : ['data_in', 'data_out'],
                stacked     : true,
                style       : { minGapWidth: 4, maxBarWidth: 48 },
                highlight   : { fillStyle: '#1647a3', strokeStyle: 'none' },     // vcUsageGraph.applyColors follows the theme
                tooltip     : {
                    cls         : 'rd-chart-tip',
                    trackMouse  : true,
                    showDelay   : 0,
                    hideDelay   : 0,
                    renderer    : function (tooltip, record) {
                        var U = Rd.util.Ui;
                        tooltip.setHtml('<b>' + U.esc(record.get('label') || record.get('time_unit')) + '</b><br>' +
                            'Data in <b>' + U.bytes(record.get('data_in')) + '</b><br>' +
                            'Data out <b>' + U.bytes(record.get('data_out')) + '</b>');
                    }
                }
            }]
        }, {
            xtype       : 'component',
            reference   : 'empty',
            cls         : 'rd-ug-empty',
            hidden      : true,
            html        : '<div><b>No usage in this period</b><br>Pick another day, or switch to Week or Month.</div>'
        }]
    }],

    /** Point the graph at another user / voucher / device (and load it). */
    setTarget: function (graphType, item, params) {
        // Something else: start again on Day / today, as a new Classic graph tab does
        if ((graphType !== this.getGraphType() || item !== this.getItem()) && this.getController()) {
            this.getController().reset();
        }
        this.setGraphType(graphType);
        this.setItem(item);
        this.setParams(params || null);
        if (this.getController()) {
            this.getController().load();
        }
    }
});
