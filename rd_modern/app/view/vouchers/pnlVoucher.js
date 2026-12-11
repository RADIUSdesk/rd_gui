/**
 * Right-side drawer to add vouchers (one or a batch) or edit one voucher (an Ext.Sheet).
 * Tabs: Voucher, Validity, Extra field, and Status when editing. Same fields and rules as
 * Classic's winVoucherAdd / pnlVoucherBasic.
 *
 *   Rd.view.vouchers.pnlVoucher.open(id, store)   // id null = add vouchers
 *   Rd.view.vouchers.pnlVoucher.hideIfOpen()
 */
Ext.define('Rd.view.vouchers.pnlVoucher', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlVoucher',

    requires    : [
        'Rd.view.vouchers.vcVoucher',
        'Rd.view.common.pnlUsageGraph'
    ],

    statics: {
        open: function (id, store) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.vouchers.pnlVoucher');
                Ext.Viewport.add(d);
            }
            d.getController().edit(id, store, this.openTab || null);
            this.openTab = null;
            return d;
        },
        /** Set before routing to a voucher to open the drawer on that tab ('status'). */
        openTab: null,

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.getController().close(true);
            }
        }
    },

    controller  : 'vcVoucher',
    side        : 'right',
    cls         : 'rd-drawer',
    modal       : true,
    hideOnMaskTap: false,
    padding     : 0,
    width       : 560,
    layout      : { type: 'vbox', align: 'stretch' },

    items: [{
        xtype       : 'component',
        reference   : 'head',
        cls         : 'rd-d-head'
    }, {
        xtype       : 'formpanel',
        reference   : 'form',
        cls         : 'rd-d-form',
        flex        : 1,
        layout      : 'fit',
        padding     : 0,
        scrollable  : false,
        items: [{
            xtype       : 'tabpanel',
            reference   : 'tabs',
            layout      : { type: 'card', animation: false },
            cls         : 'rd-tabs',
            tabBar      : { cls: 'rd-tabbar', layout: { pack: 'start' }, scrollable: 'x' },
            defaults    : { scrollable: 'y', cls: 'rd-d-body', layout: 'auto' },
            items: [{
                title   : 'Voucher',
                itemId  : 'voucher',
                items: [{
                    // Only when adding: what kind of voucher, how many
                    xtype       : 'container',
                    reference   : 'newOnly',
                    layout      : 'auto',
                    items: [{
                        xtype: 'component', cls: 'rd-section-t', html: 'Type'
                    }, {
                        xtype   : 'container',
                        cls     : 'rd-switch rd-typebox',
                        layout  : { type: 'vbox', align: 'start' },
                        items: [{
                            xtype       : 'segmentedbutton',
                            reference   : 'vType',
                            cls         : 'rd-seg',
                            allowDepress: false,
                            value       : 'single',
                            items       : [
                                { text: 'Single field', value: 'single' },
                                { text: 'Username and password', value: 'double' }
                            ],
                            listeners   : { change: 'onTypeChange' }
                        }, {
                            xtype       : 'component',
                            reference   : 'typeText',
                            cls         : 'rd-hint'
                        }]
                    }, {
                        xtype   : 'container',
                        cls     : 'rd-form2',
                        layout  : 'auto',
                        defaults: { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false },
                        items: [{
                            xtype       : 'numberfield',
                            name        : 'quantity',
                            reference   : 'quantity',
                            label       : 'How many',
                            value       : 1,
                            minValue    : 1,
                            maxValue    : 5000,
                            decimals    : 0,
                            required    : true,
                            listeners   : { change: 'onQuantityChange' }
                        }, {
                            xtype       : 'textfield',
                            name        : 'batch',
                            reference   : 'batch',
                            label       : 'Batch name',
                            hidden      : true
                        }, {
                            xtype       : 'textfield',
                            name        : 'precede',
                            reference   : 'precede',
                            label       : 'Username prefix',
                            placeholder : 'Optional',
                            cls         : 'rd-field rd-mono',
                            hidden      : true,
                            autoCapitalize: false
                        }]
                    }]
                }, {
                    xtype: 'component', cls: 'rd-section-t', html: 'Plan'
                }, {
                    xtype   : 'container',
                    cls     : 'rd-form2',
                    layout  : 'auto',
                    defaults: { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false },
                    items: [{
                        xtype           : 'selectfield',
                        name            : 'realm_id',
                        reference       : 'realm',
                        label           : 'Realm',
                        required        : true,
                        displayField    : 'name',
                        valueField      : 'id',
                        autoSelect      : false,
                        store           : { model: 'Rd.model.mRealm' }
                    }, {
                        xtype           : 'selectfield',
                        name            : 'profile_id',
                        reference       : 'profile',
                        label           : 'Profile',
                        required        : true,
                        displayField    : 'name',
                        valueField      : 'id',
                        autoSelect      : false,
                        store           : { model: 'Rd.model.mProfile' }
                    }]
                }, {
                    xtype       : 'component',
                    reference   : 'editHint',
                    cls         : 'rd-hint',
                    hidden      : true,
                    html        : 'Saving sets the voucher\'s status back to New, as the Classic GUI does.'
                }]
            }, {
                title   : 'Validity',
                itemId  : 'validity',
                items: [{
                    xtype: 'component', cls: 'rd-section-t', html: 'After first login'
                }, {
                    xtype   : 'container',
                    cls     : 'rd-switch',
                    layout  : { type: 'hbox', align: 'center' },
                    items: [
                        { xtype: 'component', flex: 1, html: '<div class="t">Activate on first login</div><div class="s">Valid for a set time from the first login</div>' },
                        { xtype: 'togglefield', reference: 'activate', cls: 'rd-toggle', value: false, listeners: { change: 'onActivateChange' } }
                    ]
                }, {
                    xtype       : 'container',
                    reference   : 'validFor',
                    cls         : 'rd-form3',
                    layout      : 'auto',
                    hidden      : true,
                    defaults    : { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false, decimals: 0, value: 0, minValue: 0 },
                    items: [
                        { xtype: 'numberfield', name: 'days_valid',    reference: 'days',    label: 'Days',    maxValue: 366 },
                        { xtype: 'numberfield', name: 'hours_valid',   reference: 'hours',   label: 'Hours',   maxValue: 23 },
                        { xtype: 'numberfield', name: 'minutes_valid', reference: 'minutes', label: 'Minutes', maxValue: 59 }
                    ]
                }, {
                    xtype: 'component', cls: 'rd-section-t', html: 'Expiry'
                }, {
                    xtype   : 'container',
                    cls     : 'rd-switch',
                    layout  : { type: 'hbox', align: 'center' },
                    items: [
                        { xtype: 'component', flex: 1, html: '<div class="t">Never expire</div><div class="s">Switch off to set an expiry date</div>' },
                        { xtype: 'togglefield', reference: 'neverExpire', cls: 'rd-toggle', value: true, listeners: { change: 'onNeverExpire' } }
                    ]
                }, {
                    xtype       : 'container',
                    reference   : 'expireRow',
                    cls         : 'rd-form2',
                    layout      : 'auto',
                    hidden      : true,
                    defaults    : { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false },
                    items: [
                        { xtype: 'datefield', name: 'expire', reference: 'expire', label: 'Expires on', dateFormat: 'j M Y' }
                    ]
                }]
            }, {
                title   : 'Extra field',
                itemId  : 'extra',
                items: [{
                    xtype: 'component', cls: 'rd-section-t', html: 'Extra field'
                }, {
                    xtype   : 'container',
                    cls     : 'rd-form2',
                    layout  : 'auto',
                    defaults: { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false },
                    items: [
                        { xtype: 'textfield', name: 'extra_name',  label: 'Name' },
                        { xtype: 'textfield', name: 'extra_value', label: 'Value' }
                    ]
                }, {
                    xtype   : 'component',
                    cls     : 'rd-hint',
                    html    : 'Printed on the PDF vouchers when "Extra field" is included.'
                }]
            }, {
                title   : 'Status',
                itemId  : 'status',
                reference: 'statusTab',
                items: [{
                    xtype       : 'component',
                    reference   : 'statusInfo'
                }, {
                    xtype       : 'container',
                    reference   : 'pwBox',
                    layout      : 'auto',
                    items: [{
                        xtype: 'component', cls: 'rd-section-t', html: 'Change password'
                    }, {
                        xtype   : 'container',
                        cls     : 'rd-pwrow rd-fieldbtn',
                        layout  : { type: 'hbox', align: 'start' },
                        items: [{
                            xtype       : 'textfield',
                            reference   : 'newPassword',
                            cls         : 'rd-field rd-mono',
                            flex        : 1,
                            label       : 'New password',
                            labelAlign  : 'top',
                            clearable   : false,
                            autoComplete: false,
                            submitValue : false
                        }, {
                            xtype   : 'button',
                            cls     : 'rd-btn',
                            text    : 'Set password',
                            handler : 'onSetPassword'
                        }]
                    }]
                }]
            }, {
                // Classic's Graphs (daily / weekly / monthly usage), loaded when the tab is opened
                title   : 'Usage',
                itemId  : 'usage',
                reference: 'usageTab',
                layout  : 'fit',
                scrollable: false,
                cls     : 'rd-d-body rd-d-usage',
                listeners: { activate: 'onUsageTab' },
                items: [{
                    xtype       : 'pnlUsageGraph',
                    reference   : 'usage'
                }]
            }]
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
            { xtype: 'button', cls: 'rd-btn', text: 'Cancel', handler: 'onCancel' },
            { xtype: 'button', reference: 'saveBtn', cls: 'rd-btn primary', text: 'Save changes', handler: 'onSave' }
        ]
    }]
});
