/**
 * Right-side drawer to add or edit a RADIUS client (an Ext.Sheet). The fields of Classic's
 * winDynamicClientAdd and pnlDynamicClient, as tabs:
 *   General      name, NAS-Identifier, Called-Station-Id, type; Mikrotik API settings (with a
 *                connection test) or Private PSK defaults, for those types
 *   Realms       any realm, or only the realms picked
 *   Monitor      monitor method, heartbeat, active, auto close stale sessions, time zone
 *   Data limits  daily and monthly limit
 *   Location     latitude, longitude, show on public maps
 * Classic's Photo tab is not here yet.
 *
 *   Rd.view.dynamicClients.pnlDynamicClient.open(id, store)   // id null = new client
 *   Rd.view.dynamicClients.pnlDynamicClient.preset = { unknown_dynamic_client_id, nasidentifier, calledstationid }
 *       before open(null, ...) attaches an unknown client
 */
Ext.define('Rd.view.dynamicClients.pnlDynamicClient', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlDynamicClient',

    requires    : [
        'Rd.view.dynamicClients.vcDynamicClient'
    ],

    statics: {
        preset: null,

        open: function (id, store) {
            var d = this.instance, preset = this.preset;
            this.preset = null;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.dynamicClients.pnlDynamicClient');
                Ext.Viewport.add(d);
            }
            d.getController().edit(id, store, id ? null : preset);
            return d;
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.getController().close(true);
            }
        }
    },

    controller  : 'vcDynamicClient',
    side        : 'right',
    cls         : 'rd-drawer rd-dclient',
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
            grid = function (items, ref, extra) { return Ext.apply({ xtype: 'container', reference: ref, cls: 'rd-form2', layout: 'auto', defaults: F, items: items }, extra); },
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
            num = function (name, label, min, max, extra) {
                return Ext.apply({ xtype: 'numberfield', name: name, label: label, minValue: min, maxValue: max, decimals: 0, required: true, requiredMessage: 'Enter ' + min + ' to ' + max }, extra);
            },
            sel = function (name, label, options, extra) {
                return Ext.apply({ xtype: 'selectfield', name: name, label: label, autoSelect: true, options: options }, extra);
            },
            units = [{ text: 'MB', value: 'mb' }, { text: 'GB', value: 'gb' }],
            caps = [{ text: 'Hard: stop at the limit', value: 'hard' }, { text: 'Soft: let it go on', value: 'soft' }];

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
                        reference: 'note',
                        cls     : 'rd-note info',
                        hidden  : true
                    }, {
                        xtype: 'component', cls: 'rd-section-t', html: 'Client'
                    }, grid([{
                        xtype           : 'textfield',
                        name            : 'name',
                        reference       : 'name',
                        label           : 'Name',
                        required        : true,
                        requiredMessage : 'Give the client a name',
                        cls             : 'rd-field full'
                    }, {
                        xtype           : 'textfield',
                        name            : 'nasidentifier',
                        reference       : 'nasid',
                        label           : 'NAS-Identifier',
                        cls             : 'rd-field rd-mono',
                        autoCapitalize  : false
                    }, {
                        xtype           : 'textfield',
                        name            : 'calledstationid',
                        reference       : 'called',
                        label           : 'Called-Station-Id',
                        cls             : 'rd-field rd-mono',
                        autoCapitalize  : false
                    }, sel('type', 'Type', [{ text: 'Other', value: 'other' }], { reference: 'type', cls: 'rd-field full', listeners: { change: 'onTypeChange' } })]), {
                        xtype   : 'component',
                        cls     : 'rd-hint',
                        html    : 'Requests are matched to this client on the NAS-Identifier the NAS sends (and the Called-Station-Id, when given).'
                    }, {
                        xtype   : 'container',
                        reference: 'mtBox',
                        layout  : 'auto',
                        hidden  : true,
                        items: [{
                            xtype: 'component', cls: 'rd-section-t', html: 'Mikrotik API'
                        }, grid([
                            sel('mt_proto', 'Protocol', [{ text: 'HTTP', value: 'http' }, { text: 'HTTPS', value: 'https' }]),
                            { xtype: 'numberfield', name: 'mt_port', label: 'Port', minValue: 1, maxValue: 65535, decimals: 0, value: 8728 },
                            { xtype: 'textfield', name: 'mt_host', label: 'IP address', cls: 'rd-field rd-mono full', required: true, requiredMessage: 'Enter the address of the API' },
                            { xtype: 'textfield', name: 'mt_user', label: 'Username', required: true, requiredMessage: 'Enter the API username' },
                            { xtype: 'passwordfield', name: 'mt_pass', label: 'Password', revealable: true }
                        ]), {
                            xtype   : 'container',
                            layout  : { type: 'hbox', align: 'center' },
                            margin  : '12 0 0 0',
                            items   : [{
                                xtype   : 'button',
                                reference: 'mtTestBtn',
                                cls     : 'rd-btn',
                                iconCls : 'x-fa fa-plug',
                                text    : 'Test API connection',
                                handler : 'onMtTest'
                            }, {
                                xtype   : 'component',
                                reference: 'mtTestHint',
                                cls     : 'rd-hint',
                                flex    : 1,
                                margin  : '0 0 0 12'
                            }]
                        }, {
                            xtype   : 'component',
                            reference: 'mtReply'
                        }]
                    }, {
                        xtype   : 'container',
                        reference: 'pskBox',
                        layout  : 'auto',
                        hidden  : true,
                        items: [{
                            xtype: 'component', cls: 'rd-section-t', html: 'Private PSK'
                        }, grid([
                            { xtype: 'textfield', name: 'ppsk_default_key', label: 'Default key', cls: 'rd-field rd-mono', required: true, requiredMessage: 'Enter a key of 8 or more characters',
                                validators: function (v) { return !v || String(v).length >= 8 ? true : 'At least 8 characters'; } },
                            { xtype: 'numberfield', name: 'ppsk_default_vlan', label: 'Default VLAN', minValue: 0, maxValue: 4094, decimals: 0, value: 0 }
                        ]), sw('pskMac', 'ppsk_record_mac', 'Log client MAC', 'Keep the MAC address of each client that connects')]
                    }]
                }, {
                    title   : 'Realms',
                    itemId  : 'realms',
                    items: [{
                        xtype: 'component', cls: 'rd-section-t', html: 'Realms'
                    }, sw('allRealms', null, 'Any realm', 'Users of every realm may connect through this client'), {
                        xtype   : 'component',
                        reference: 'realmHint',
                        cls     : 'rd-hint'
                    }, {
                        xtype   : 'container',
                        reference: 'realmList',
                        cls     : 'rd-checklist',
                        layout  : 'auto'
                    }]
                }, {
                    title   : 'Monitor',
                    itemId  : 'monitor',
                    items: [{
                        xtype: 'component', cls: 'rd-section-t', html: 'Monitor'
                    }, grid([
                        sel('monitor', 'Monitor method', [{ text: 'Off', value: 'off' }, { text: 'Heartbeat', value: 'heartbeat' }, { text: 'Websocket', value: 'websocket' }], { reference: 'monitor', listeners: { change: 'onMonitorChange' } }),
                        num('heartbeat_dead_after', 'Heartbeat is dead after (seconds)', 300, 21600, { reference: 'deadAfter', value: 300 })
                    ]), sw('active', 'active', 'Active', 'Switched off, requests from this client are not handled'), {
                        xtype: 'component', cls: 'rd-section-t', html: 'Sessions'
                    }, sw('autoClose', 'session_auto_close', 'Auto close stale sessions', 'Close sessions that stopped sending accounting'), grid([
                        num('session_dead_time', 'Close after (seconds)', 300, 172800, { reference: 'deadTime', value: 86400 }),
                        sel('timezone', 'Time zone', [], { reference: 'timezone', autoSelect: false })
                    ])]
                }, {
                    title   : 'Data limits',
                    itemId  : 'limits',
                    items: [{
                        xtype: 'component', cls: 'rd-section-t', html: 'Daily limit'
                    }, sw('dayOn', 'daily_data_limit_active', 'Daily data limit', 'Data allowed through this client each day'), grid([
                        num('daily_data_limit_amount', 'Amount', 1, 1023, { value: 1 }),
                        sel('daily_data_limit_unit', 'Unit', units),
                        sel('daily_data_limit_cap', 'Cap type', caps, { cls: 'rd-field full' }),
                        num('daily_data_limit_reset_hour', 'Reset at hour', 0, 23, { value: 0 }),
                        num('daily_data_limit_reset_minute', 'Minute', 0, 59, { value: 0 })
                    ], 'dayBox'), {
                        xtype: 'component', cls: 'rd-section-t', html: 'Monthly limit'
                    }, sw('monthOn', 'data_limit_active', 'Monthly data limit', 'Data allowed through this client each month'), grid([
                        num('data_limit_amount', 'Amount', 1, 1023, { value: 1 }),
                        sel('data_limit_unit', 'Unit', units),
                        sel('data_limit_cap', 'Cap type', caps, { cls: 'rd-field full' }),
                        num('data_limit_reset_on', 'Reset on day', 1, 31, { value: 1 }),
                        num('data_limit_reset_hour', 'At hour', 0, 23, { value: 0 }),
                        num('data_limit_reset_minute', 'Minute', 0, 59, { value: 0 })
                    ], 'monthBox'), {
                        xtype   : 'component',
                        reference: 'usedInfo',
                        cls     : 'rd-hint'
                    }]
                }, {
                    title   : 'Location',
                    itemId  : 'location',
                    items: [{
                        xtype: 'component', cls: 'rd-section-t', html: 'Position'
                    }, grid([
                        { xtype: 'numberfield', name: 'lat', reference: 'lat', label: 'Latitude', minValue: -90, maxValue: 90, decimals: 14, value: 0 },
                        { xtype: 'numberfield', name: 'lon', reference: 'lon', label: 'Longitude', minValue: -180, maxValue: 180, decimals: 14, value: 0 }
                    ]), {
                        xtype   : 'component',
                        reference: 'mapLink',
                        cls     : 'rd-hint'
                    }, sw('publicMaps', 'on_public_maps', 'Show on public maps', 'Put this client on the public maps')]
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
