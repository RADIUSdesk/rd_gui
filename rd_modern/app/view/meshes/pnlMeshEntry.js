/**
 * Right-side drawer to add or edit one entry point (SSID) of a mesh: Classic's
 * frmWifiEntryPoint in winMeshAddEntry / winMeshEditEntry. Sections: SSID, Security (the
 * fields follow the encryption), Clients. Schedules are still edited in the Classic GUI;
 * an existing schedule is kept when saving here.
 *
 *   Rd.view.meshes.pnlMeshEntry.open(meshId, entryId | null, onSaved)
 */
Ext.define('Rd.view.meshes.pnlMeshEntry', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlMeshEntry',

    requires    : [
        'Rd.view.meshes.vcMeshEntry'
    ],

    statics: {
        open: function (meshId, entryId, onSaved) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.meshes.pnlMeshEntry');
                Ext.Viewport.add(d);
            }
            d.getController().start(meshId, entryId, onSaved);
            return d;
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.getController().close();
            }
        },

        /** A switch row; name is the field's name and reference. */
        toggle: function (name, title, sub, extra) {
            return Ext.apply({
                xtype   : 'container',
                cls     : 'rd-switch',
                layout  : { type: 'hbox', align: 'center' },
                items   : [
                    { xtype: 'component', flex: 1, html: '<div class="t">' + title + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') },
                    { xtype: 'togglefield', name: name, reference: name, cls: 'rd-toggle' }
                ]
            }, extra);
        },

        HEX4: function (v) {
            v = String(v || '').trim();
            return !v || /^[0-9a-f]{4}$/i.test(v) ? true : '4 hexadecimal characters, like abba';
        },

        KEY: function (v) {
            v = String(v || '');
            return v.length >= 8 && v.length <= 63 ? true : '8 to 63 characters';
        }
    },

    controller  : 'vcMeshEntry',
    side        : 'right',
    cls         : 'rd-drawer rd-meshentry',
    modal       : true,
    hideOnMaskTap: false,
    padding     : 0,
    width       : 520,
    layout      : { type: 'vbox', align: 'stretch' },

    constructor: function (config) {
        config = Ext.apply({}, config);
        config.items = this.buildItems();
        this.callParent([config]);
    },

    buildItems: function () {
        var P = Rd.view.meshes.pnlMeshEntry, T = P.toggle,
            F = { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false, autoComplete: false, autoCapitalize: false },
            grid = function (items, extra) { return Ext.apply({ xtype: 'container', cls: 'rd-form2', layout: 'auto', defaults: F, items: items }, extra); },
            title = function (t) { return { xtype: 'component', cls: 'rd-section-t', html: t }; },
            box = function (ref, items) { return { xtype: 'container', reference: ref, cls: 'rd-entbox', layout: 'auto', hidden: true, items: items }; };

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
            items: [title('SSID'), grid([{
                xtype           : 'textfield',
                name            : 'name',
                label           : 'SSID',
                cls             : 'rd-field full',
                required        : true,
                requiredMessage : 'Give the SSID a name',
                maxLength       : 32,
                validators      : function (v) { return String(v || '').length <= 32 ? true : 'At most 32 characters'; }
            }, {
                xtype           : 'selectfield',
                name            : 'frequency_band',
                label           : 'Band',
                cls             : 'rd-field full',
                autoSelect      : true,
                options         : [
                    { text: '2.4 GHz and 5 GHz', value: 'both' },
                    { text: '2.4 GHz', value: 'two' },
                    { text: '5 GHz', value: 'five' },
                    { text: '5 GHz, lower radio', value: 'five_lower' },
                    { text: '5 GHz, upper radio', value: 'five_upper' }
                ]
            }]),
                T('hidden', 'Hidden', 'Do not broadcast the SSID'),
                T('isolate', 'Client isolation', 'Clients on this SSID cannot reach each other'),
                T('apply_to_all', 'On all nodes', 'Off: only on the nodes that pick it in their node settings'),

                title('Security'), grid([{
                    xtype       : 'selectfield',
                    name        : 'encryption',
                    reference   : 'encryption',
                    label       : 'Encryption',
                    cls         : 'rd-field full',
                    autoSelect  : true,
                    options     : [{ text: 'Open (no encryption)', value: 'none' }]
                }]),
                box('keyBox', [grid([{
                    xtype: 'textfield', name: 'special_key', label: 'Key', cls: 'rd-field rd-mono full',
                    required: true, requiredMessage: 'Enter a key of 8 to 63 characters', validators: P.KEY
                }])]),
                box('ppskBox', [grid([{
                    xtype: 'selectfield', name: 'private_psk_id', label: 'PPSK group', cls: 'rd-field full',
                    required: true, requiredMessage: 'Pick a PPSK group', autoSelect: false, options: []
                }]), { xtype: 'component', reference: 'ppskHint', cls: 'rd-hint' }]),
                box('radiusBox', [grid([{
                    xtype: 'textfield', name: 'auth_server', label: 'RADIUS server', cls: 'rd-field rd-mono',
                    required: true, requiredMessage: 'Enter the RADIUS server'
                }, {
                    xtype: 'textfield', name: 'auth_secret', label: 'Shared secret', cls: 'rd-field rd-mono',
                    required: true, requiredMessage: 'Enter the shared secret'
                }]), T('accounting', 'Accounting', 'Send RADIUS accounting')]),
                box('ppskRadiusBox', [grid([{
                    xtype: 'numberfield', name: 'default_vlan', label: 'Default VLAN', minValue: 0, maxValue: 4094, decimals: 0,
                    required: true, requiredMessage: 'Enter 0 to 4094'
                }, {
                    xtype: 'textfield', name: 'default_key', label: 'Default key', cls: 'rd-field rd-mono',
                    required: true, requiredMessage: 'Enter a key of 8 to 63 characters', validators: P.KEY
                }, {
                    xtype: 'selectfield', name: 'realm_id', label: 'Realm for PPSK', cls: 'rd-field full',
                    required: true, requiredMessage: 'Pick a realm', autoSelect: false, options: []
                }])]),
                box('hs2Box', [T('hotspot2_enable', 'Hotspot 2.0', 'Advertise a Passpoint profile'), grid([{
                    xtype: 'selectfield', name: 'passpoint_profile_id', reference: 'passpoint', label: 'Passpoint profile', cls: 'rd-field full',
                    required: true, requiredMessage: 'Pick a Passpoint profile', autoSelect: false, options: []
                }], { reference: 'hs2Profile', hidden: true })]),
                box('ftBox', [T('ieee802r', '802.11r Fast Transition', 'Faster roaming between nodes'), grid([{
                    xtype: 'selectfield', name: 'ft_over_ds', label: 'FT protocol', autoSelect: true,
                    options: [{ text: 'Over the air', value: 0 }, { text: 'Over DS', value: 1 }]
                }, {
                    xtype: 'textfield', name: 'mobility_domain', label: 'Mobility domain', cls: 'rd-field rd-mono',
                    placeholder: 'e.g. abba', maxLength: 4, validators: P.HEX4
                }], { reference: 'ftFields', hidden: true }), T('ft_pskgenerate_local', 'Generate PMK locally', null, { reference: 'pmkRow', hidden: true })]),
                box('nasBox', [T('auto_nasid', 'Generate NAS ID', 'Made from the mesh name and the entry point'), grid([{
                    xtype: 'textfield', name: 'nasid', reference: 'nasid', label: 'NAS ID', cls: 'rd-field rd-mono full',
                    required: true, requiredMessage: 'Enter the NAS ID'
                }], { reference: 'nasField', hidden: true })]),

                title('Clients'),
                T('chk_maxassoc', 'Limit clients', 'At most this many clients per radio'),
                grid([{
                    xtype: 'numberfield', name: 'maxassoc', label: 'Maximum clients', minValue: 1, maxValue: 1000, decimals: 0,
                    required: true, requiredMessage: 'Enter 1 to 1000'
                }], { reference: 'maxBox', hidden: true, margin: '12 0 0 0' }),
                grid([{
                    xtype       : 'selectfield',
                    name        : 'macfilter',
                    reference   : 'macfilter',
                    label       : 'MAC filter',
                    cls         : 'rd-field full',
                    autoSelect  : true,
                    options     : [
                        { text: 'Off', value: 'disable' },
                        { text: 'Allow only the user\'s devices', value: 'allow' },
                        { text: 'Block the user\'s devices', value: 'deny' }
                    ]
                }, {
                    xtype       : 'combobox',
                    name        : 'permanent_user_id',
                    reference   : 'puser',
                    label       : 'Devices (BYOD) of',
                    cls         : 'rd-field full',
                    valueField  : 'id',
                    displayField: 'username',
                    queryMode   : 'remote',
                    queryParam  : 'query',
                    minChars    : 1,
                    forceSelection: true,
                    required    : true,
                    requiredMessage: 'Pick a permanent user',
                    placeholder : 'Type to search',
                    hidden      : true,
                    store       : {
                        fields  : ['id', 'username'],
                        pageSize: 25,
                        proxy   : {
                            type    : 'ajax',
                            url     : '/cake4/rd_cake/permanent-users/index.json',
                            reader  : { type: 'json', rootProperty: 'items', totalProperty: 'totalCount' }
                        }
                    }
                }], { margin: '14 0 0 0' }),

                title('Schedule'),
                { xtype: 'component', reference: 'schedule', cls: 'rd-hint' }
            ]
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
                { xtype: 'button', reference: 'saveBtn', cls: 'rd-btn primary', text: 'Save', handler: 'onSave' }
            ]
        }];
    }
});
