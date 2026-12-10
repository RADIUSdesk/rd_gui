/**
 * Right-side drawer to add or edit a NAS (an Ext.Sheet). The fields of Classic's winNasAdd
 * and pnlNasNas, as tabs:
 *   General   IP address, name, secret, type, NAS-Identifier, ports, retries and timeout,
 *             description, system wide (root); Mikrotik API settings (with a connection
 *             test) for those types
 *   Realms    any realm, or only the realms picked
 *   Monitor   monitor method (ping interval / heartbeat), auto close stale sessions
 *   Location  latitude, longitude, show on public maps
 * Classic's time zone is left out: the nas table has no timezone column any more.
 *
 *   Rd.view.nas.pnlNas.open(id, store)   // id null = new NAS
 */
Ext.define('Rd.view.nas.pnlNas', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlNas',

    requires    : [
        'Rd.view.nas.vcNas'
    ],

    statics: {
        open: function (id, store) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.nas.pnlNas');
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

        /** A random secret: 16 letters and digits (no look-alikes). */
        makeSecret: function () {
            var abc = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = '', buf = new Uint32Array(16), i;
            window.crypto.getRandomValues(buf);
            for (i = 0; i < buf.length; i++) { out += abc[buf[i] % abc.length]; }
            return out;
        },

        IP_RE: /^((25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(25[0-5]|2[0-4]\d|1?\d?\d)(\/(3[0-2]|[12]?\d))?$/,
        IP6_RE: /^[0-9a-f:]+(\/\d{1,3})?$/i,
        HOST_RE: /^(?=.{1,128}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/i,

        /** FreeRADIUS takes an IPv4 / IPv6 address (with an optional /prefix) or a host name. */
        address: function (v) {
            var P = Rd.view.nas.pnlNas;
            v = String(v || '').trim();
            if (!v) { return true; }
            if (/^[\d./]+$/.test(v)) { return P.IP_RE.test(v) ? true : 'Not a valid IPv4 address (e.g. 10.0.0.1 or 10.0.0.0/24)'; }
            if (v.indexOf(':') !== -1) { return P.IP6_RE.test(v) && v.split(':').length >= 3 ? true : 'Not a valid IPv6 address'; }
            return P.HOST_RE.test(v) ? true : 'An IP address or a host name';
        }
    },

    controller  : 'vcNas',
    side        : 'right',
    cls         : 'rd-drawer rd-dclient rd-nas',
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
        var P = Rd.view.nas.pnlNas,
            F = { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false, autoComplete: false },
            grid = function (items, ref, extra) { return Ext.apply({ xtype: 'container', reference: ref, cls: 'rd-form2', layout: 'auto', defaults: F, items: items }, extra); },
            sw = function (ref, name, title, sub, extra) {
                return Ext.apply({
                    xtype   : 'container',
                    cls     : 'rd-switch',
                    reference: ref + 'Row',
                    layout  : { type: 'hbox', align: 'center' },
                    items   : [
                        { xtype: 'component', flex: 1, html: '<div class="t">' + title + '</div><div class="s">' + sub + '</div>' },
                        { xtype: 'togglefield', reference: ref, name: name, cls: 'rd-toggle' }
                    ]
                }, extra);
            },
            num = function (name, label, min, max, extra) {
                return Ext.apply({ xtype: 'numberfield', name: name, label: label, minValue: min, maxValue: max, decimals: 0, required: true, requiredMessage: 'Enter ' + min + ' to ' + max }, extra);
            },
            sel = function (name, label, options, extra) {
                return Ext.apply({ xtype: 'selectfield', name: name, label: label, autoSelect: true, options: options }, extra);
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
                        reference: 'note',
                        cls     : 'rd-note info',
                        hidden  : true
                    }, {
                        xtype: 'component', cls: 'rd-section-t', html: 'NAS'
                    }, grid([{
                        xtype           : 'textfield',
                        name            : 'nasname',
                        reference       : 'nasname',
                        label           : 'IP address',
                        cls             : 'rd-field rd-mono',
                        required        : true,
                        requiredMessage : 'Enter the address requests come from',
                        maxLength       : 128,
                        autoCapitalize  : false,
                        placeholder     : 'e.g. 10.1.2.3',
                        validators      : P.address
                    }, {
                        xtype           : 'textfield',
                        name            : 'shortname',
                        reference       : 'name',
                        label           : 'Name',
                        required        : true,
                        requiredMessage : 'Give the NAS a name',
                        maxLength       : 32
                    }, {
                        xtype           : 'container',
                        cls             : 'full rd-secret',
                        layout          : { type: 'hbox', align: 'end' },
                        items: [{
                            xtype           : 'passwordfield',
                            name            : 'secret',
                            reference       : 'secret',
                            label           : 'Shared secret',
                            labelAlign      : 'top',
                            cls             : 'rd-field rd-mono',
                            errorTarget     : 'under',
                            flex            : 1,
                            revealable      : true,
                            clearable       : false,
                            autoComplete    : false,
                            autoCapitalize  : false,
                            required        : true,
                            requiredMessage : 'Enter the RADIUS secret the NAS uses',
                            maxLength       : 60
                        }, {
                            xtype   : 'button',
                            reference: 'genBtn',
                            cls     : 'rd-btn',
                            iconCls : 'x-fa fa-random',
                            text    : 'Generate',
                            margin  : '0 0 0 8',
                            handler : 'onGenerate'
                        }]
                    }, sel('type', 'Type', [{ text: 'Other', value: 'other' }], { reference: 'type', listeners: { change: 'onTypeChange' } }), {
                        xtype           : 'textfield',
                        name            : 'nasidentifier',
                        label           : 'NAS-Identifier',
                        cls             : 'rd-field rd-mono',
                        maxLength       : 64,
                        autoCapitalize  : false
                    }]), {
                        xtype   : 'component',
                        cls     : 'rd-hint',
                        reference: 'secretHint'
                    }, {
                        xtype: 'component', cls: 'rd-section-t', html: 'Ports and timing'
                    }, grid([
                        num('auth_port', 'Auth port', 1, 65535, { value: 1812 }),
                        num('acct_port', 'Acct port', 1, 65535, { value: 1813 }),
                        num('coa_port', 'CoA port', 1, 65535, { value: 3799 }),
                        num('retries', 'Retries', 0, 10, { value: 0 }),
                        num('timeout', 'Timeout (seconds)', 0, 60, { value: 1 })
                    ]), {
                        xtype   : 'component',
                        cls     : 'rd-hint',
                        html    : 'The CoA port, retries and timeout are used when RADIUSdesk sends this NAS a disconnect or change of authorization.'
                    }, {
                        xtype: 'component', cls: 'rd-section-t', html: 'More'
                    }, grid([{
                        xtype       : 'textareafield',
                        name        : 'description',
                        label       : 'Description',
                        cls         : 'rd-field full',
                        maxLength   : 200,
                        maxRows     : 3
                    }]), sw('forSystem', 'for_system', 'System wide', 'Every cloud gets this NAS; only root may change it', { hidden: true }), {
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
                    }]
                }, {
                    title   : 'Realms',
                    itemId  : 'realms',
                    items: [{
                        xtype: 'component', cls: 'rd-section-t', html: 'Realms'
                    }, sw('allRealms', null, 'Any realm', 'Users of every realm may connect through this NAS'), {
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
                        sel('monitor', 'Monitor method', [{ text: 'Off', value: 'off' }, { text: 'Ping', value: 'ping' }, { text: 'Heartbeat', value: 'heartbeat' }], { reference: 'monitor', listeners: { change: 'onMonitorChange' } }),
                        num('ping_interval', 'Ping every (seconds)', 300, 21600, { reference: 'pingInt', value: 300 }),
                        num('heartbeat_dead_after', 'Heartbeat is dead after (seconds)', 300, 172800, { reference: 'deadAfter', value: 86400 })
                    ]), {
                        xtype   : 'component',
                        reference: 'monHint',
                        cls     : 'rd-hint'
                    }, {
                        xtype: 'component', cls: 'rd-section-t', html: 'Sessions'
                    }, sw('autoClose', 'session_auto_close', 'Auto close stale sessions', 'Close sessions that stopped sending accounting'), grid([
                        num('session_dead_time', 'Close after (seconds)', 300, 21600, { reference: 'deadTime', value: 300 })
                    ])]
                }, {
                    title   : 'Location',
                    itemId  : 'location',
                    items: [{
                        xtype: 'component', cls: 'rd-section-t', html: 'Position'
                    }, grid([
                        { xtype: 'numberfield', name: 'lat', reference: 'lat', label: 'Latitude', minValue: -90, maxValue: 90, decimals: 14 },
                        { xtype: 'numberfield', name: 'lon', reference: 'lon', label: 'Longitude', minValue: -180, maxValue: 180, decimals: 14 }
                    ]), {
                        xtype   : 'component',
                        reference: 'mapLink',
                        cls     : 'rd-hint'
                    }, sw('publicMaps', 'on_public_maps', 'Show on public maps', 'Put this NAS on the public maps')]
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
