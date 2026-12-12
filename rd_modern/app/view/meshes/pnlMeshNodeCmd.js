/**
 * Right-side drawer to run a command on one or more nodes (Classic's winMeshAddNodeAction) and,
 * for one node, see the commands sent to it with their replies (Classic's
 * gridMeshViewNodeActions, which opened as another tab).
 *
 *   Rd.view.meshes.pnlMeshNodeCmd.open({ nodes: [{ id, name }], history: bool, sent: fn })
 */
Ext.define('Rd.view.meshes.pnlMeshNodeCmd', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlMeshNodeCmd',

    requires    : [
        'Rd.view.meshes.vcMeshNodeCmd'
    ],

    statics: {
        open: function (o) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.meshes.pnlMeshNodeCmd');
                Ext.Viewport.add(d);
            }
            d.getController().start(o);
            return d;
        },

        /** The form to run a command and the history (also on an AP's Monitor › Commands). */
        bodyItems: function () {
            return [{
                xtype       : 'component',
                cls         : 'rd-section-t',
                html        : 'Run a command'
            }, {
                xtype       : 'segmentedbutton',
                reference   : 'kind',
                cls         : 'rd-seg',
                allowDepress: false,
                value       : 'predefined_command',
                items: [
                    { text: 'Predefined', value: 'predefined_command' },
                    { text: 'Command', value: 'execute' },
                    { text: 'Command with reply', value: 'execute_and_reply' }
                ],
                listeners   : { change: 'onKindChange' }
            }, {
                xtype       : 'selectfield',
                reference   : 'predefined',
                cls         : 'rd-field',
                labelAlign  : 'top',
                label       : 'Command',
                errorTarget : 'under',
                options     : [],
                placeholder : 'Pick a command'
            }, {
                xtype       : 'textfield',
                reference   : 'command',
                cls         : 'rd-field rd-mono-field',
                labelAlign  : 'top',
                label       : 'Command',
                errorTarget : 'under',
                placeholder : 'A shell command, like uptime',
                autoComplete: false,
                autoCapitalize: false,
                autoCorrect : false,
                hidden      : true
            }, {
                xtype       : 'component',
                reference   : 'kindHint',
                cls         : 'rd-hint'
            }, {
                xtype       : 'container',
                cls         : 'rd-meshdev-btns',
                layout      : { type: 'hbox', align: 'center' },
                items: [
                    { xtype: 'component', flex: 1 },
                    { xtype: 'button', reference: 'sendBtn', cls: 'rd-btn primary', iconCls: 'x-fa fa-paper-plane', text: 'Send', handler: 'onSend' }
                ]
            }, {
                xtype       : 'container',
                reference   : 'histBox',
                layout      : { type: 'vbox', align: 'stretch' },
                items: [{
                    xtype       : 'container',
                    layout      : { type: 'hbox', align: 'center' },
                    items: [
                        { xtype: 'component', reference: 'histTitle', cls: 'rd-section-t', flex: 1 },
                        { xtype: 'button', reference: 'histReload', cls: 'rd-iconbtn', iconCls: 'x-fa fa-sync-alt', tooltip: 'Reload', handler: 'loadHistory' }
                    ]
                }, {
                    xtype       : 'component',
                    reference   : 'history',
                    cls         : 'rd-meshcmd-hist'
                }]
            }];
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.getController().close();
            }
        }
    },

    controller  : 'vcMeshNodeCmd',
    side        : 'right',
    cls         : 'rd-drawer rd-meshcmd',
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

    buildItems: function () { return [{
        xtype       : 'component',
        reference   : 'head',
        cls         : 'rd-d-head'
    }, {
        xtype       : 'container',
        cls         : 'rd-d-body rd-meshcmd-body',
        flex        : 1,
        scrollable  : 'y',
        layout      : { type: 'vbox', align: 'stretch' },
        items: Rd.view.meshes.pnlMeshNodeCmd.bodyItems()
    }, {
        xtype   : 'container',
        cls     : 'rd-d-foot',
        layout  : { type: 'hbox', align: 'center' },
        items: [
            { xtype: 'component', flex: 1 },
            { xtype: 'button', cls: 'rd-btn', text: 'Close', handler: 'close' }
        ]
    }]; }
});
