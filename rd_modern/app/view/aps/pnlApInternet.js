/**
 * Monitor › Internet speed of an AP (Classic's pnlIperfTests, the Internet link of its AP
 * view): run an iperf3 test from the AP to a test server and see the results. The test is a
 * command the AP runs at its next check-in; the screen waits for it and then shows the result.
 */
Ext.define('Rd.view.aps.pnlApInternet', {
    extend      : 'Ext.Container',
    xtype       : 'pnlApInternet',

    requires    : ['Rd.view.meshes.MeshMonitor', 'Rd.view.meshes.pnlMeshEntry', 'Rd.view.aps.vcApInternet'],

    config      : { apId: null },

    controller  : 'vcApInternet',
    cls         : 'rd-panel rd-mon',
    layout      : { type: 'vbox', align: 'stretch' },

    constructor: function (config) {
        var M = Rd.view.meshes.MeshMonitor, F = { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', autoComplete: false };
        config = Ext.apply({}, config);
        config.items = [M.toolbar('Internet speed', [], true), {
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
                layout      : { type: 'hbox', align: 'start', wrap: true },
                items: [{
                    xtype       : 'container',
                    cls         : 'rd-mon-card rd-speed-form',
                    flex        : 1,
                    minWidth    : 300,
                    maxWidth    : 420,
                    layout      : { type: 'vbox', align: 'stretch' },
                    items: [
                        { xtype: 'component', cls: 'rd-mon-cardh', html: '<b>Run a test</b>' },
                        Ext.apply({ xtype: 'selectfield', reference: 'server', label: 'Test server', options: [] }, F),
                        {
                            xtype   : 'container',
                            layout  : { type: 'hbox', align: 'end' },
                            items   : [
                                Ext.apply({ xtype: 'numberfield', reference: 'port', label: 'Port', flex: 1, minValue: 1, maxValue: 65535, decimals: 0,
                                    validators: function (v) { return v >= 1 && v <= 65535 ? true : '1 to 65535'; } }, F),
                                {
                                    xtype   : 'container',
                                    cls     : 'rd-field',
                                    margin  : '0 0 0 12',
                                    items   : [{ xtype: 'component', cls: 'rd-lbl', html: 'Protocol' }, {
                                        xtype: 'segmentedbutton', reference: 'protocol', cls: 'rd-seg', allowDepress: false, value: 'tcp',
                                        items: [{ text: 'TCP', value: 'tcp' }, { text: 'UDP', value: 'udp' }]
                                    }]
                                }
                            ]
                        },
                        {
                            xtype   : 'container',
                            layout  : { type: 'hbox', align: 'start' },
                            items   : [
                                Ext.apply({ xtype: 'numberfield', reference: 'duration', label: 'Duration (seconds)', flex: 1, minValue: 1, maxValue: 60, decimals: 0,
                                    validators: function (v) { return v >= 1 && v <= 60 ? true : '1 to 60'; } }, F),
                                Ext.apply({ xtype: 'numberfield', reference: 'streams', label: 'Streams', flex: 1, margin: '0 0 0 12', minValue: 1, maxValue: 16, decimals: 0,
                                    validators: function (v) { return v >= 1 && v <= 16 ? true : '1 to 16'; } }, F)
                            ]
                        },
                        Ext.apply(Rd.view.meshes.pnlMeshEntry.toggle('ping', 'Ping test too', 'Also measure the round trip to the server'), { margin: '4 0 0 0' }),
                        { xtype: 'component', reference: 'status', cls: 'rd-hint', margin: '6 0 0 0' },
                        {
                            xtype   : 'container',
                            cls     : 'rd-meshdev-btns',
                            layout  : { type: 'hbox', align: 'center' },
                            items   : [{ xtype: 'component', flex: 1 },
                                { xtype: 'button', reference: 'startBtn', cls: 'rd-btn primary', iconCls: 'x-fa fa-play', text: 'Start test', handler: 'onStart' }]
                        }
                    ]
                }, {
                    xtype       : 'component',
                    reference   : 'results',
                    cls         : 'rd-mon-card rd-speed-results',
                    flex        : 2,
                    minWidth    : 340
                }]
            }]
        }];
        this.callParent([config]);
    }
});
