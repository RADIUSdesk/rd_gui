/**
 * Right-side drawer for one device seen on a mesh (SSID ↔ Device, Node ↔ Device): its signal,
 * rates and where it is, its own data graph over the span (Classic showed it in place of the
 * mesh graph after a tap in the top ten), and the actions of Classic's winMeshEditMacAlias,
 * winMeshEditMacLimit, winMeshEditMacBlock and winMeshEditMacFirewall in one place.
 *
 *   Rd.view.meshes.pnlMeshDevice.open({ meshId, by, span, device, changed })
 */
Ext.define('Rd.view.meshes.pnlMeshDevice', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlMeshDevice',

    requires    : [
        'Rd.view.meshes.MeshMonitor',
        'Rd.view.meshes.vcMeshDevice'
    ],

    statics: {
        open: function (o) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.meshes.pnlMeshDevice');
                Ext.Viewport.add(d);
            }
            d.getController().start(o);
            return d;
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.getController().close();
            }
        }
    },

    controller  : 'vcMeshDevice',
    side        : 'right',
    cls         : 'rd-drawer rd-meshdev',
    modal       : true,
    hideOnMaskTap: true,
    padding     : 0,
    width       : 560,
    layout      : { type: 'vbox', align: 'stretch' },

    constructor: function (config) {
        config = Ext.apply({}, config);
        config.items = this.buildItems();
        this.callParent([config]);
    },

    buildItems: function () {
        var M = Rd.view.meshes.MeshMonitor,
            F = { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false, autoComplete: false, autoCapitalize: false },
            units = [{ text: 'Kb/s', value: 'kbps' }, { text: 'Mb/s', value: 'mbps' }],
            speed = function (name, label) {
                return {
                    xtype   : 'container',
                    layout  : { type: 'hbox', align: 'end' },
                    items   : [Ext.apply({ xtype: 'numberfield', reference: name + '_amount', label: label, flex: 1, minValue: 1, maxValue: 1023, decimals: 0, value: 1,
                        validators: function (v) { return v >= 1 && v <= 1023 ? true : '1 to 1023'; } }, F),
                        Ext.apply({ xtype: 'selectfield', reference: name + '_unit', width: 110, margin: '0 0 0 8', options: units, value: 'mbps', label: ' ' }, F)]
                };
            },
            actions = function (ref, apply, remove) {
                return {
                    xtype   : 'container',
                    cls     : 'rd-meshdev-btns',
                    layout  : { type: 'hbox', align: 'center' },
                    items   : [
                        { xtype: 'component', flex: 1 },
                        { xtype: 'button', reference: ref + 'Remove', cls: 'rd-btn', text: remove[0], handler: remove[1], hidden: true },
                        { xtype: 'button', reference: ref + 'Apply', cls: 'rd-btn primary', text: apply[0], handler: apply[1] }
                    ]
                };
            };

        return [{
            xtype       : 'component',
            reference   : 'head',
            cls         : 'rd-d-head'
        }, {
            xtype       : 'container',
            cls         : 'rd-d-body rd-meshdev-body',
            flex        : 1,
            scrollable  : 'y',
            layout      : { type: 'vbox', align: 'stretch' },
            items: [{
                xtype       : 'component',
                reference   : 'facts'
            }, {
                xtype       : 'component',
                reference   : 'chartHead',
                cls         : 'rd-mon-cardh'
            }, M.chart('chart', 180), {
                xtype       : 'component',
                cls         : 'rd-section-t',
                html        : 'Actions'
            }, {
                xtype       : 'segmentedbutton',
                reference   : 'actSeg',
                cls         : 'rd-seg rd-meshdev-seg',
                allowDepress: false,
                value       : 'alias',
                items: [
                    { text: 'Alias', value: 'alias', iconCls: 'x-fa fa-tag' },
                    { text: 'Speed limit', value: 'limit', iconCls: 'x-fa fa-tachometer-alt' },
                    { text: 'Block', value: 'block', iconCls: 'x-fa fa-ban' },
                    { text: 'Firewall', value: 'firewall', iconCls: 'x-fa fa-fire' }
                ],
                listeners   : { change: 'onActChange' }
            }, {
                xtype       : 'container',
                reference   : 'scopeBox',
                cls         : 'rd-meshdev-scope',
                hidden      : true,
                items: [{
                    xtype       : 'segmentedbutton',
                    reference   : 'scope',
                    cls         : 'rd-seg',
                    allowDepress: false,
                    value       : 'network_only',
                    items: [
                        { text: 'This mesh', value: 'network_only' },
                        { text: 'Whole cloud', value: 'cloud_wide' }
                    ],
                    listeners   : { change: 'onScopeChange' }
                }, {
                    xtype       : 'component',
                    reference   : 'scopeHint',
                    cls         : 'rd-hint'
                }]
            }, {
                xtype       : 'container',
                reference   : 'acts',
                cls         : 'rd-meshdev-acts',
                items: [{
                    xtype   : 'container',
                    itemId  : 'alias',
                    items   : [Ext.apply({ xtype: 'textfield', reference: 'alias', label: 'Alias', placeholder: 'A name people know this device by', maxLength: 64,
                        validators: function (v) { return String(v || '').trim() ? true : 'Type an alias'; } }, F),
                        { xtype: 'component', cls: 'rd-hint', html: 'Shown instead of the MAC address on every mesh and AP profile of this cloud.' },
                        actions('alias', ['Save alias', 'onAlias'], ['Remove alias', 'onAliasRemove'])]
                }, {
                    xtype   : 'container',
                    itemId  : 'limit',
                    hidden  : true,
                    items   : [{ xtype: 'container', cls: 'rd-form2', layout: 'auto', items: [speed('limit_upload', '↑ Upload'), speed('limit_download', '↓ Download')] },
                        { xtype: 'component', cls: 'rd-hint', html: 'Upload is what the device sends, download what it gets. 1 to 1023 Kb/s or Mb/s.' },
                        actions('limit', ['Apply limit', 'onLimit'], ['Remove limit', 'onLimitRemove'])]
                }, {
                    xtype   : 'container',
                    itemId  : 'block',
                    hidden  : true,
                    items   : [{ xtype: 'component', reference: 'blockText', cls: 'rd-meshdev-text' },
                        actions('block', ['Block device', 'onBlock'], ['Unblock', 'onBlockRemove'])]
                }, {
                    xtype   : 'container',
                    itemId  : 'firewall',
                    hidden  : true,
                    items   : [Ext.apply({ xtype: 'selectfield', reference: 'fwProfile', label: 'Firewall profile', options: [], placeholder: 'Pick a profile' }, F),
                        actions('fw', ['Apply profile', 'onFirewall'], ['Remove profile', 'onFirewallRemove'])]
                }]
            }]
        }, {
            xtype   : 'container',
            cls     : 'rd-d-foot',
            layout  : { type: 'hbox', align: 'center' },
            items: [
                { xtype: 'component', reference: 'note', cls: 'rd-muted rd-meshdev-note', flex: 1 },
                { xtype: 'button', cls: 'rd-btn', text: 'Close', handler: 'close' }
            ]
        }];
    }
});
