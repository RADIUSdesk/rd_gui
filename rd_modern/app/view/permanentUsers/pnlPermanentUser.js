/**
 * Right-side drawer to add or edit one permanent user (an Ext.Sheet, never a modal window).
 * Tabs: Account, Personal, Advanced, Status. Tracks unsaved changes and asks before discarding.
 *
 * Open through the static helpers:
 *   Rd.view.permanentUsers.pnlPermanentUser.open(id, store)   // id null = new user
 *   Rd.view.permanentUsers.pnlPermanentUser.hideIfOpen()
 */
Ext.define('Rd.view.permanentUsers.pnlPermanentUser', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlPermanentUser',

    requires    : [
        'Rd.view.permanentUsers.vcPermanentUser',
        'Rd.view.common.pnlUsageGraph'
    ],

    statics: {
        open: function (id, store) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.permanentUsers.pnlPermanentUser');
                Ext.Viewport.add(d);
            }
            d.getController().edit(id, store, this.openTab || null);
            this.openTab = null;
            return d;
        },
        /** Set before routing to a user to open the drawer on that tab (e.g. 'status' for the password). */
        openTab: null,

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.getController().close(true);
            }
        }
    },

    controller  : 'vcPermanentUser',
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
            layout      : { type: 'card', animation: false },   // no slide: fast tab clicks never leave a blank tab
            cls         : 'rd-tabs',
            tabBar      : { cls: 'rd-tabbar', layout: { pack: 'start' }, scrollable: 'x' },
            defaults    : { scrollable: 'y', cls: 'rd-d-body', layout: 'auto' },
            items: [{
                title   : 'Account',
                itemId  : 'account',
                items: [{
                    xtype       : 'container',
                    reference   : 'newOnly',
                    layout      : 'auto',
                    items: [{
                        xtype: 'component', cls: 'rd-section-t', html: 'Sign-in'
                    }, {
                        xtype   : 'container',
                        cls     : 'rd-form2',
                        layout  : 'auto',
                        defaults: { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false },
                        items: [{
                            xtype           : 'textfield',
                            name            : 'username',
                            reference       : 'username',
                            label           : 'Username',
                            required        : true,
                            requiredMessage : 'Enter a username',
                            cls             : 'rd-field rd-mono',
                            autoCapitalize  : false,
                            autoComplete    : false
                        }, {
                            xtype           : 'textfield',
                            name            : 'password',
                            reference       : 'password',
                            label           : 'Password',
                            required        : true,
                            requiredMessage : 'Enter a password',
                            cls             : 'rd-field rd-mono',
                            autoComplete    : false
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
                        requiredMessage : 'Pick a realm',
                        displayField    : 'name',
                        valueField      : 'id',
                        autoSelect      : false,
                        store           : { model: 'Rd.model.mRealm' },
                        listeners       : { change: 'onRealmChange' }
                    }, {
                        xtype           : 'selectfield',
                        name            : 'profile_id',
                        reference       : 'profile',
                        label           : 'Profile',
                        required        : true,
                        requiredMessage : 'Pick a profile',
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
                        { xtype: 'datefield', name: 'from_date', reference: 'fromDate', label: 'Valid from', dateFormat: 'j M Y' },
                        { xtype: 'datefield', name: 'to_date',   reference: 'toDate',   label: 'Valid until', dateFormat: 'j M Y' }
                    ]
                }]
            }, {
                title   : 'Personal',
                itemId  : 'personal',
                items: [{
                    xtype: 'component', cls: 'rd-section-t', html: 'Contact details'
                }, {
                    xtype   : 'container',
                    cls     : 'rd-form2',
                    layout  : 'auto',
                    defaults: { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false },
                    items: [
                        { xtype: 'textfield',  name: 'name',    label: 'Name' },
                        { xtype: 'textfield',  name: 'surname', label: 'Surname' },
                        { xtype: 'emailfield', name: 'email',   label: 'Email', validators: { type: 'email', message: 'Not a valid email address' } },
                        { xtype: 'textfield',  name: 'phone',   label: 'Phone', inputType: 'tel' },
                        { xtype: 'textareafield', name: 'address', label: 'Address', cls: 'rd-field full', maxRows: 3 }
                    ]
                }]
            }, {
                title   : 'Advanced',
                itemId  : 'advanced',
                items: [{
                    xtype: 'component', cls: 'rd-section-t', html: 'Network'
                }, {
                    xtype   : 'container',
                    cls     : 'rd-form2',
                    layout  : 'auto',
                    defaults: { labelAlign: 'top', cls: 'rd-field rd-mono', errorTarget: 'under', clearable: false },
                    items: [
                        { xtype: 'textfield', name: 'static_ip',   label: 'Static IP' },
                        { xtype: 'textfield', name: 'mac_address', label: 'MAC address' },
                        { xtype: 'textfield', name: 'site',        label: 'Site' },
                        { xtype: 'textfield', name: 'ppsk',        label: 'PPSK' },
                        {
                            xtype       : 'selectfield',
                            name        : 'realm_vlan_id',
                            reference   : 'vlan',
                            label       : 'VLAN',
                            cls         : 'rd-field',
                            displayField: 'vlan',
                            valueField  : 'id',
                            autoSelect  : false,
                            store       : { fields: ['id', 'vlan'], data: [{ id: 0, vlan: 'Default VLAN' }] },
                            value       : 0
                        }, {
                            xtype       : 'selectfield',
                            name        : 'session_limit',
                            reference   : 'sessionLimit',
                            label       : 'Active devices limit',
                            cls         : 'rd-field',
                            displayField: 'name',
                            valueField  : 'id',
                            autoSelect  : false,
                            store       : { fields: ['id', 'name'], data: [{ id: 0, name: 'No Limit' }] },
                            value       : 0
                        }
                    ]
                }, {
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
                    // Admin state, as Classic's "Change Admin State" (expired is set by the system)
                    xtype   : 'container',
                    reference: 'adminStateRow',
                    cls     : 'rd-switch',
                    layout  : { type: 'hbox', align: 'center', wrap: true },
                    items: [
                        { xtype: 'component', flex: 1, minWidth: 160, reference: 'adminStateText', html: '<div class="t">Admin state</div><div class="s">Suspended and terminated users are rejected</div>' },
                        {
                            xtype       : 'segmentedbutton',
                            reference   : 'adminState',
                            cls         : 'rd-seg',
                            allowDepress: false,
                            items       : [
                                { text: 'Active',     value: 'active' },
                                { text: 'Suspended',  value: 'suspended' },
                                { text: 'Terminated', value: 'terminated' }
                            ],
                            listeners   : { change: 'onAdminState' }
                        }
                    ]
                }, {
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
