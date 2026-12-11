/**
 * Right-side drawer to add or edit one BYOD device (an Ext.Sheet). Classic's winDeviceAdd and
 * the Basic info tab of pnlDevice, plus its Graphs:
 *   Device   owner, MAC address (new devices), description, profile and caps, validity
 *   Status   last accept / reject, usage, enable / disable
 *   Usage    daily / weekly / monthly usage (user_stats by the MAC address)
 * Classic's Private attributes and Tracking tabs are still Classic only.
 *
 *   Rd.view.devices.pnlDevice.open(id, store)   // id null = new device
 */
Ext.define('Rd.view.devices.pnlDevice', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlDevice',

    requires    : [
        'Rd.view.devices.vcDevice',
        'Rd.view.common.pnlUsageGraph'
    ],

    statics: {
        open: function (id, store) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.devices.pnlDevice');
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

    controller  : 'vcDevice',
    side        : 'right',
    cls         : 'rd-drawer rd-device',
    modal       : true,
    hideOnMaskTap: false,
    padding     : 0,
    width       : 560,
    maxWidth    : '100%',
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
                title   : 'Device',
                itemId  : 'device',
                items: [{
                    xtype: 'component', cls: 'rd-section-t', html: 'Device'
                }, {
                    xtype   : 'container',
                    cls     : 'rd-form2',
                    layout  : 'auto',
                    defaults: { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false },
                    items: [{
                        xtype           : 'combobox',
                        reference       : 'owner',
                        cls             : 'rd-field full',
                        label           : 'Owner (permanent user)',
                        valueField      : 'id',
                        displayField    : 'username',
                        queryMode       : 'remote',
                        queryParam      : 'query',   // the backend's combo filter (username LIKE)
                        minChars        : 1,
                        forceSelection  : true,
                        placeholder     : 'Type to search',
                        store           : {
                            fields  : ['id', 'username', 'realm', 'realm_id'],
                            pageSize: 25,
                            proxy   : {
                                type    : 'ajax',
                                url     : '/cake4/rd_cake/permanent-users/index.json',
                                reader  : { type: 'json', rootProperty: 'items', totalProperty: 'totalCount' }
                            }
                        },
                        listeners       : { change: 'onOwnerChange' }
                    }, {
                        xtype           : 'textfield',
                        reference       : 'mac',
                        label           : 'MAC address',
                        cls             : 'rd-field rd-mono',
                        placeholder     : 'e.g. 01-23-45-67-89-ab',
                        autoCapitalize  : false,
                        autoComplete    : false,
                        submitValue     : false
                    }, {
                        xtype           : 'textfield',
                        name            : 'description',
                        reference       : 'description',
                        label           : 'Description',
                        maxLength       : 255
                    }]
                }, {
                    xtype   : 'component',
                    reference: 'ownerHint',
                    cls     : 'rd-hint'
                }, {
                    xtype: 'component', cls: 'rd-section-t', html: 'Plan'
                }, {
                    xtype   : 'container',
                    cls     : 'rd-form2',
                    layout  : 'auto',
                    defaults: { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false },
                    items: [{
                        xtype           : 'selectfield',
                        name            : 'profile_id',
                        reference       : 'profile',
                        label           : 'Profile',
                        displayField    : 'name',
                        valueField      : 'id',
                        autoSelect      : false,
                        store           : { model: 'Rd.model.mProfile' },
                        listeners       : { change: 'onProfileChange' }
                    }, {
                        xtype       : 'selectfield',
                        name        : 'data_cap_type',
                        reference   : 'dataCap',
                        label       : 'Data cap',
                        hidden      : true,
                        value       : 'hard',
                        options     : [{ text: 'Hard', value: 'hard' }, { text: 'Soft', value: 'soft' }]
                    }, {
                        xtype       : 'selectfield',
                        name        : 'time_cap_type',
                        reference   : 'timeCap',
                        label       : 'Time cap',
                        hidden      : true,
                        value       : 'hard',
                        options     : [{ text: 'Hard', value: 'hard' }, { text: 'Soft', value: 'soft' }]
                    }]
                }, {
                    xtype: 'component', cls: 'rd-section-t', html: 'Validity'
                }, {
                    xtype   : 'container',
                    reference: 'activeRow',
                    cls     : 'rd-switch',
                    layout  : { type: 'hbox', align: 'center' },
                    items: [
                        { xtype: 'component', flex: 1, html: '<div class="t">Active</div><div class="s">A disabled device is rejected</div>' },
                        { xtype: 'togglefield', reference: 'active', cls: 'rd-toggle', value: true }
                    ]
                }, {
                    xtype   : 'container',
                    cls     : 'rd-switch',
                    layout  : { type: 'hbox', align: 'center' },
                    items: [
                        { xtype: 'component', flex: 1, html: '<div class="t">Always active</div><div class="s">Switch off to set a from and to date</div>' },
                        { xtype: 'togglefield', reference: 'alwaysActive', cls: 'rd-toggle', value: true, listeners: { change: 'onAlwaysActive' } }
                    ]
                }, {
                    xtype       : 'container',
                    reference   : 'dates',
                    cls         : 'rd-form2',
                    layout      : 'auto',
                    hidden      : true,
                    defaults    : { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false },
                    items: [
                        { xtype: 'datefield', reference: 'fromDate', label: 'Valid from', dateFormat: 'j M Y', submitValue: false },
                        { xtype: 'datefield', reference: 'toDate',   label: 'Valid until', dateFormat: 'j M Y', submitValue: false }
                    ]
                }]
            }, {
                title   : 'Status',
                itemId  : 'status',
                reference: 'statusTab',
                items: [{
                    xtype       : 'component',
                    reference   : 'statusInfo'
                }, {
                    xtype: 'component', cls: 'rd-section-t', html: 'Access'
                }, {
                    xtype   : 'container',
                    reference: 'enableRow',
                    cls     : 'rd-switch',
                    layout  : { type: 'hbox', align: 'center' },
                    items: [
                        { xtype: 'component', flex: 1, html: '<div class="t">Active</div><div class="s">Changes at once: a disabled device is rejected</div>' },
                        { xtype: 'togglefield', reference: 'enabled', cls: 'rd-toggle', listeners: { change: 'onEnabledChange' } }
                    ]
                }]
            }, {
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
