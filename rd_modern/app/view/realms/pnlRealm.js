/**
 * Right-side drawer to add or edit a realm (an Ext.Sheet). The fields of Classic's
 * winRealmAdd / pnlRealmDetail, in the same groups, as tabs:
 *   General   name, suffix and where it is added; what uses the realm; usage graph
 *   Contact   phone, fax, cell, email, URL
 *   Address   street number, street, town / suburb, city, country, longitude, latitude
 *   Social    Twitter, Facebook, Youtube, Google+, LinkedIn
 *   Terms     T&C title and content
 * Classic's Edit logo, VLANs, PMKs and Passpoint are not here yet (Classic only).
 *
 *   Rd.view.realms.pnlRealm.open(id, store)   // id null = new realm
 *   Rd.view.realms.pnlRealm.hideIfOpen()
 */
Ext.define('Rd.view.realms.pnlRealm', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlRealm',

    requires    : [
        'Rd.view.realms.vcRealm'
    ],

    statics: {
        open: function (id, store) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.realms.pnlRealm');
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
        },

        /** Classic's "Numeric" vtype: the value has a digit in it somewhere. */
        hasDigit: function (v) {
            return !v || /[0-9]/.test(v) ? true : 'Only numbers are allowed';
        }
    },

    controller  : 'vcRealm',
    side        : 'right',
    cls         : 'rd-drawer rd-realm',
    modal       : true,
    hideOnMaskTap: false,
    padding     : 0,
    width       : 600,
    layout      : { type: 'vbox', align: 'stretch' },

    constructor: function (config) {
        config = Ext.apply({}, config);
        config.items = this.buildItems();
        this.callParent([config]);
    },

    buildItems: function () {
        var F = { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false, autoComplete: false },
            P = Rd.view.realms.pnlRealm,
            grid = function (items) { return { xtype: 'container', cls: 'rd-form2', layout: 'auto', defaults: F, items: items }; },
            sw = function (ref, name, title, sub) {
                return {
                    xtype   : 'container',
                    cls     : 'rd-switch',
                    layout  : { type: 'hbox', align: 'center' },
                    items   : [
                        { xtype: 'component', flex: 1, html: '<div class="t">' + title + '</div><div class="s">' + sub + '</div>' },
                        { xtype: 'togglefield', reference: ref, name: name, cls: 'rd-toggle' }
                    ]
                };
            },
            url = function (name, label) {
                return { xtype: 'urlfield', name: name, label: label, placeholder: 'https://', validators: 'url', cls: 'rd-field full' };
            };

        return [{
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
                    title   : 'General',
                    itemId  : 'general',
                    items: [{
                        xtype   : 'component',
                        reference: 'roNote',
                        cls     : 'rd-note warn',
                        hidden  : true
                    }, {
                        xtype: 'component', cls: 'rd-section-t', html: 'Realm'
                    }, grid([{
                        xtype           : 'textfield',
                        name            : 'name',
                        reference       : 'name',
                        label           : 'Name',
                        required        : true,
                        requiredMessage : 'Give the realm a name',
                        cls             : 'rd-field full'
                    }, {
                        xtype           : 'textfield',
                        name            : 'suffix',
                        reference       : 'suffix',
                        label           : 'Suffix',
                        placeholder     : 'example.com',
                        cls             : 'rd-field rd-mono full',
                        autoCapitalize  : false,
                        validators      : { type: 'format', matcher: /^[\w\-_\.]+$/, message: 'Only words, underscores, dashes and full stops allowed' }
                    }]), {
                        xtype   : 'component',
                        reference: 'suffixHint',
                        cls     : 'rd-hint'
                    },
                    sw('sufUsers', 'suffix_permanent_users', 'Add to new permanent users', 'Names made in this realm end in the suffix'),
                    sw('sufVouchers', 'suffix_vouchers', 'Add to new vouchers', 'Voucher names made in this realm end in the suffix'),
                    sw('sufDevices', 'suffix_devices', 'Add to new BYOD devices', 'Devices added in this realm end in the suffix'),
                    {
                        xtype   : 'container',
                        reference: 'useBox',
                        layout  : 'auto',
                        items   : [{
                            xtype: 'component', cls: 'rd-section-t', html: 'In use'
                        }, {
                            xtype   : 'component',
                            reference: 'useInfo'
                        }, {
                            xtype   : 'button',
                            reference: 'graphBtn',
                            cls     : 'rd-btn',
                            iconCls : 'x-fa fa-chart-bar',
                            text    : 'Usage graphs',
                            margin  : '12 0 0 0',
                            handler : 'onGraph'
                        }]
                    }]
                }, {
                    title   : 'Contact',
                    itemId  : 'contact',
                    items: [{
                        xtype: 'component', cls: 'rd-section-t', html: 'Contact details'
                    }, grid([
                        { xtype: 'textfield', name: 'phone', label: 'Phone', inputType: 'tel', validators: P.hasDigit },
                        { xtype: 'textfield', name: 'cell',  label: 'Cell',  inputType: 'tel', validators: P.hasDigit },
                        { xtype: 'textfield', name: 'fax',   label: 'Fax',   inputType: 'tel', validators: P.hasDigit },
                        { xtype: 'emailfield', name: 'email', label: 'Email', validators: 'email' },
                        url('url', 'URL')
                    ])]
                }, {
                    title   : 'Address',
                    itemId  : 'address',
                    items: [{
                        xtype: 'component', cls: 'rd-section-t', html: 'Address'
                    }, grid([
                        { xtype: 'textfield', name: 'street_no', label: 'Street number' },
                        { xtype: 'textfield', name: 'street', label: 'Street' },
                        { xtype: 'textfield', name: 'town_suburb', label: 'Town / suburb' },
                        { xtype: 'textfield', name: 'city', label: 'City' },
                        { xtype: 'textfield', name: 'country', label: 'Country', cls: 'rd-field full' }
                    ]), {
                        xtype: 'component', cls: 'rd-section-t', html: 'Position'
                    }, grid([
                        { xtype: 'numberfield', name: 'lat', reference: 'lat', label: 'Latitude', minValue: -90, maxValue: 90, decimals: 14, value: 0 },
                        { xtype: 'numberfield', name: 'lon', reference: 'lon', label: 'Longitude', minValue: -180, maxValue: 180, decimals: 14, value: 0 }
                    ]), {
                        xtype   : 'component',
                        reference: 'mapLink',
                        cls     : 'rd-hint'
                    }]
                }, {
                    title   : 'Social media',
                    itemId  : 'social',
                    items: [{
                        xtype: 'component', cls: 'rd-section-t', html: 'Social media'
                    }, grid([
                        url('twitter', 'Twitter'),
                        url('facebook', 'Facebook'),
                        url('youtube', 'Youtube'),
                        url('google_plus', 'Google+'),
                        url('linkedin', 'LinkedIn')
                    ])]
                }, {
                    title   : 'Terms',
                    itemId  : 'terms',
                    items: [{
                        xtype: 'component', cls: 'rd-section-t', html: 'Terms & conditions'
                    }, grid([
                        { xtype: 'textfield', name: 't_c_title', label: 'Title', cls: 'rd-field full' },
                        { xtype: 'textareafield', name: 't_c_content', label: 'Content', cls: 'rd-field full', minHeight: 220 }
                    ]), {
                        xtype   : 'component',
                        cls     : 'rd-hint',
                        html    : 'Shown where the realm\'s terms are used (for example a captive portal\'s sign-up).'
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
                { xtype: 'button', reference: 'cancelBtn', cls: 'rd-btn', text: 'Cancel', handler: 'onCancel' },
                { xtype: 'button', reference: 'saveBtn', cls: 'rd-btn primary', text: 'Save changes', handler: 'onSave' }
            ]
        }];
    }
});
