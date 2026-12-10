/**
 * Right-side drawer with the signed-in user's own settings: the Classic "Settings" window
 * (winDashboardSettings) with the same tabs and fields.
 *
 *   Rd.view.settings.pnlSettings.open()
 */
Ext.define('Rd.view.settings.pnlSettings', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlSettings',

    requires    : [
        'Rd.view.settings.vcSettings',
        'Ext.field.File'
    ],

    statics: {
        open: function () {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.settings.pnlSettings');
                Ext.Viewport.add(d);
            }
            d.getController().start();
            return d;
        }
    },

    controller  : 'vcSettings',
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
                title   : 'Overviews',
                itemId  : 'overviews',
                items: [{
                    xtype: 'component', cls: 'rd-section-t', html: 'Start'
                }, {
                    xtype   : 'container',
                    cls     : 'rd-form2',
                    layout  : 'auto',
                    defaults: { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false },
                    items: [{
                        xtype           : 'selectfield',
                        name            : 'cloud_id',
                        reference       : 'cloud',
                        label           : 'Default cloud',
                        required        : true,
                        requiredMessage : 'Pick a cloud',
                        autoSelect      : false,
                        listeners       : { change: 'onCloudChange' }
                    }, {
                        xtype           : 'combobox',
                        name            : 'timezone_id',
                        reference       : 'timezone',
                        label           : 'Timezone',
                        required        : true,
                        requiredMessage : 'Pick a timezone',
                        queryMode       : 'local',
                        valueField      : 'id',
                        displayField    : 'name',
                        forceSelection  : true,
                        anyMatch        : true,
                        typeAhead       : false,
                        store           : { fields: ['id', 'name'], data: [] }
                    }]
                }, {
                    xtype   : 'component',
                    cls     : 'rd-hint',
                    html    : 'The default cloud opens after you sign in (unless a link names another cloud). ' +
                              'The timezone is used for usage graphs and reports.'
                }, {
                    xtype: 'component', cls: 'rd-section-t', html: 'Overview page'
                }, {
                    xtype   : 'container',
                    cls     : 'rd-switch',
                    layout  : { type: 'hbox', align: 'center' },
                    items: [
                        { xtype: 'component', flex: 1, html: '<div class="t">Networks</div><div class="s">Show the networks overview</div>' },
                        { xtype: 'togglefield', reference: 'ovMesh', cls: 'rd-toggle' }
                    ]
                }, {
                    xtype   : 'container',
                    cls     : 'rd-switch',
                    layout  : { type: 'hbox', align: 'center' },
                    items: [
                        { xtype: 'component', flex: 1, html: '<div class="t">Data usage (RADIUS)</div><div class="s">Show RADIUS data usage for a realm</div>' },
                        { xtype: 'togglefield', reference: 'ovRadius', cls: 'rd-toggle', listeners: { change: 'onRadiusToggle' } }
                    ]
                }, {
                    xtype   : 'container',
                    reference: 'realmRow',
                    cls     : 'rd-form2',
                    layout  : 'auto',
                    hidden  : true,
                    margin  : '10 0 0 0',
                    defaults: { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false },
                    items: [{
                        xtype       : 'selectfield',
                        name        : 'realm_id',
                        reference   : 'realm',
                        label       : 'Default realm',
                        autoSelect  : false,
                        options     : []
                    }]
                }, {
                    xtype   : 'container',
                    cls     : 'rd-switch',
                    layout  : { type: 'hbox', align: 'center' },
                    items: [
                        { xtype: 'component', flex: 1, html: '<div class="t">Compact view</div><div class="s">Start with the side menu folded to icons, wherever you sign in (Classic too)</div>' },
                        { xtype: 'togglefield', reference: 'compact', cls: 'rd-toggle' }
                    ]
                }, {
                    xtype   : 'component',
                    cls     : 'rd-hint',
                    html    : 'The overview page is not in the Modern GUI yet: its settings are saved now and used by the Classic GUI. ' +
                              'The ☰ button folds or opens the side menu for this browser tab, without changing Compact view.'
                }]
            }, {
                title   : 'White labeling',
                itemId  : 'wl',
                items: [{
                    xtype   : 'container',
                    cls     : 'rd-switch',
                    layout  : { type: 'hbox', align: 'center' },
                    items: [
                        { xtype: 'component', flex: 1, html: '<div class="t">Activate</div><div class="s">Use your own name, colours and logo</div>' },
                        { xtype: 'togglefield', reference: 'wlActive', cls: 'rd-toggle', listeners: { change: 'onWlActive' } }
                    ]
                }, {
                    xtype   : 'container',
                    reference: 'wlBody',
                    layout  : 'auto',
                    items: [{
                        xtype: 'component', cls: 'rd-section-t', html: 'Header and footer'
                    }, {
                        xtype   : 'container',
                        cls     : 'rd-form2',
                        layout  : 'auto',
                        defaults: { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false },
                        items: [{
                            xtype       : 'textfield',
                            name        : 'wl_header',
                            reference   : 'wlHeader',
                            label       : 'Header text',
                            cls         : 'rd-field full'
                        }, {
                            xtype       : 'textfield',
                            name        : 'wl_h_bg',
                            reference   : 'wlBg',
                            label       : 'Header background',
                            inputType   : 'color',
                            cls         : 'rd-field rd-color'
                        }, {
                            xtype       : 'textfield',
                            name        : 'wl_h_fg',
                            reference   : 'wlFg',
                            label       : 'Header text colour',
                            inputType   : 'color',
                            cls         : 'rd-field rd-color'
                        }, {
                            xtype       : 'component',
                            reference   : 'wlPreview',
                            cls         : 'rd-wl-preview full'
                        }, {
                            xtype       : 'textfield',
                            name        : 'wl_footer',
                            reference   : 'wlFooter',
                            label       : 'Footer text',
                            cls         : 'rd-field full'
                        }]
                    }, {
                        xtype: 'component', cls: 'rd-section-t', html: 'Logo'
                    }, {
                        xtype   : 'container',
                        cls     : 'rd-switch',
                        layout  : { type: 'hbox', align: 'center' },
                        items: [
                            { xtype: 'component', flex: 1, html: '<div class="t">Include logo</div><div class="s">Show the logo in the header and on the sign-in page</div>' },
                            { xtype: 'togglefield', reference: 'wlImgActive', cls: 'rd-toggle', listeners: { change: 'onWlImgActive' } }
                        ]
                    }, {
                        xtype   : 'container',
                        reference: 'logoRow',
                        cls     : 'rd-logo-row',
                        layout  : { type: 'hbox', align: 'center' },
                        margin  : '12 0 0 0',
                        items: [{
                            xtype       : 'component',
                            reference   : 'logoImg',
                            cls         : 'rd-logo-cur'
                        }, {
                            xtype       : 'filefield',
                            reference   : 'logoFile',
                            cls         : 'rd-field',
                            flex        : 1,
                            label       : 'New logo file',
                            labelAlign  : 'top',
                            accept      : 'image',
                            listeners   : { change: 'onLogoPick' }
                        }]
                    }, {
                        xtype   : 'component',
                        cls     : 'rd-hint',
                        html    : 'An image about 48px high. The new logo is uploaded when you save.'
                    }]
                }]
            }, {
                title   : 'Alerts',
                itemId  : 'alerts',
                items: [{
                    xtype   : 'container',
                    cls     : 'rd-form2',
                    layout  : 'auto',
                    defaults: { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false },
                    items: [{
                        xtype       : 'emailfield',
                        name        : 'email',
                        reference   : 'email',
                        label       : 'Email',
                        cls         : 'rd-field full',
                        validators  : 'email',
                        listeners   : { change: 'onEmailChange' }
                    }]
                }, {
                    xtype   : 'container',
                    reference: 'alertRow',
                    cls     : 'rd-switch',
                    margin  : '14 0 0 0',
                    layout  : { type: 'hbox', align: 'center' },
                    items: [
                        { xtype: 'component', flex: 1, html: '<div class="t">Get email alerts</div><div class="s">Needs an email address</div>' },
                        { xtype: 'togglefield', reference: 'alertActive', cls: 'rd-toggle', listeners: { change: 'onAlertToggle' } }
                    ]
                }, {
                    xtype   : 'container',
                    cls     : 'rd-form2',
                    layout  : 'auto',
                    margin  : '14 0 0 0',
                    defaults: { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false },
                    items: [{
                        xtype       : 'spinnerfield',
                        name        : 'alert_frequency',
                        reference   : 'alertFreq',
                        label       : 'Frequency (every N hours)',
                        minValue    : 1,
                        maxValue    : 12,
                        stepValue   : 1,
                        decimals    : 0,
                        value       : 1,
                        required    : true,
                        requiredMessage: 'Enter 1 to 12'
                    }]
                }]
            }, {
                title   : 'API',
                itemId  : 'api',
                items: [{
                    xtype: 'component', cls: 'rd-section-t', html: 'API key'
                }, {
                    xtype   : 'container',
                    cls     : 'rd-pwrow',
                    layout  : { type: 'hbox', align: 'center' },
                    items: [{
                        xtype       : 'component',
                        reference   : 'apiKey',
                        cls         : 'rd-apikey mono',
                        flex        : 1
                    }, {
                        xtype       : 'button',
                        cls         : 'rd-btn',
                        iconCls     : 'x-fa fa-copy',
                        text        : 'Copy',
                        handler     : 'onCopyKey'
                    }]
                }, {
                    xtype   : 'component',
                    cls     : 'rd-hint',
                    html    : 'This is your sign-in token. Treat it like a password. It changes when you change your password.'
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
            { xtype: 'component', reference: 'dirtyFlag', cls: 'rd-dirty', html: '● Unsaved changes', hidden: true },
            { xtype: 'component', flex: 1 },
            { xtype: 'button', cls: 'rd-btn', text: 'Cancel', handler: 'onCancel' },
            { xtype: 'button', reference: 'saveBtn', cls: 'rd-btn primary', text: 'Save changes', handler: 'onSave' }
        ]
    }]
});
