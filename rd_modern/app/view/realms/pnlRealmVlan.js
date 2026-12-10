/**
 * Right-side drawer for the VLANs of a realm (an Ext.Sheet). Classic's winRealmVlanAdd and
 * winRealmVlanEdit in one:
 *   new       Range (start..end, numbers the realm has are skipped) or Single (number, name,
 *             comment)
 *   existing  number, name, comment, and who has it
 *
 *   Rd.view.realms.pnlRealmVlan.open(id, store)   // id null = add
 */
Ext.define('Rd.view.realms.pnlRealmVlan', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlRealmVlan',

    requires    : [
        'Rd.view.realms.vcRealmVlan'
    ],

    statics: {
        open: function (id, store) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.realms.pnlRealmVlan');
                Ext.Viewport.add(d);
            }
            d.getController().edit(id, store);
            return d;
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.getController().close(true);
            }
        }
    },

    controller  : 'vcRealmVlan',
    side        : 'right',
    cls         : 'rd-drawer rd-rvlan',
    modal       : true,
    hideOnMaskTap: false,
    padding     : 0,
    width       : 480,
    layout      : { type: 'vbox', align: 'stretch' },

    constructor: function (config) {
        config = Ext.apply({}, config);
        config.items = this.buildItems();
        this.callParent([config]);
    },

    buildItems: function () {
        var F = { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false, autoComplete: false },
            vnum = function (name, label, ref) {
                return { xtype: 'numberfield', name: name, reference: ref, label: label, minValue: 1, maxValue: 4094, decimals: 0, required: true,
                    requiredMessage: 'Enter 1 to 4094', cls: 'rd-field rd-mono', listeners: { change: 'onNumChange' } };
            };
        return [{
            xtype       : 'component',
            reference   : 'head',
            cls         : 'rd-d-head'
        }, {
            xtype       : 'formpanel',
            reference   : 'form',
            cls         : 'rd-d-form rd-d-body',
            flex        : 1,
            scrollable  : 'y',
            layout      : 'auto',
            items: [{
                xtype       : 'container',
                reference   : 'modeBox',
                cls         : 'rd-segwrap',
                layout      : { type: 'hbox', align: 'center' },
                items: [{
                    xtype       : 'segmentedbutton',
                    reference   : 'mode',
                    cls         : 'rd-seg',
                    allowDepress: false,
                    items: [
                        { text: 'Range', value: 'range', pressed: true },
                        { text: 'Single', value: 'single' }
                    ],
                    listeners   : { change: 'onModeChange' }
                }]
            }, {
                xtype       : 'container',
                reference   : 'rangeBox',
                cls         : 'rd-form2',
                layout      : 'auto',
                defaults    : F,
                items       : [vnum('vlan_start', 'From VLAN', 'start'), vnum('vlan_end', 'To VLAN', 'end')]
            }, {
                xtype       : 'container',
                reference   : 'oneBox',
                cls         : 'rd-form2',
                layout      : 'auto',
                defaults    : F,
                items: [Ext.apply(vnum('vlan', 'VLAN', 'vlan'), { cls: 'rd-field rd-mono full' }), {
                    xtype   : 'textfield',
                    name    : 'name',
                    reference: 'name',
                    label   : 'Name',
                    cls     : 'rd-field full'
                }, {
                    xtype   : 'textfield',
                    name    : 'comment',
                    label   : 'Comment',
                    cls     : 'rd-field full'
                }]
            }, {
                xtype       : 'component',
                reference   : 'hint',
                cls         : 'rd-hint'
            }, {
                xtype       : 'component',
                reference   : 'users'
            }]
        }, {
            xtype       : 'container',
            reference   : 'discard',
            cls         : 'rd-discard',
            hidden      : true,
            layout      : { type: 'hbox', align: 'center', wrap: true },
            items: [
                { xtype: 'component', flex: 1, minWidth: 160, html: 'Discard your unsaved changes?' },
                { xtype: 'button', cls: 'rd-btn', text: 'Keep editing', handler: 'onKeepEditing' },
                { xtype: 'button', cls: 'rd-btn danger', text: 'Discard', handler: 'onDiscard' }
            ]
        }, {
            xtype   : 'container',
            cls     : 'rd-d-foot',
            layout  : { type: 'hbox', align: 'center' },
            items: [
                { xtype: 'button', reference: 'delBtn', cls: 'rd-btn ghost danger', text: 'Delete', handler: 'onDelete' },
                { xtype: 'component', reference: 'dirtyFlag', cls: 'rd-dirty', html: '● Unsaved changes', hidden: true },
                { xtype: 'component', flex: 1 },
                { xtype: 'button', reference: 'cancelBtn', cls: 'rd-btn', text: 'Cancel', handler: 'onCancel' },
                { xtype: 'button', reference: 'saveBtn', cls: 'rd-btn primary', text: 'Save changes', handler: 'onSave' }
            ]
        }];
    }
});
