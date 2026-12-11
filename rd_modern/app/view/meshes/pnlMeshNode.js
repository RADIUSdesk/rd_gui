/**
 * Right-side drawer to add or edit one node of a mesh (Classic's pnlMeshAddEditNode): name,
 * MAC and model; the extra SSIDs it broadcasts; how it reaches the internet (with only the
 * fields of that way); reboot, schedule, alerts; and a card per radio of the model (mesh or
 * access point, channel, power, width, cell density and the rarer settings folded away).
 *
 *   Rd.view.meshes.pnlMeshNode.open(meshId, nodeId | null, onSaved)
 */
Ext.define('Rd.view.meshes.pnlMeshNode', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlMeshNode',

    requires    : [
        'Rd.view.meshes.vcMeshNode',
        'Rd.view.meshes.pnlMeshEntry',
        'Rd.view.meshes.pnlMeshExit'
    ],

    statics: {
        /** preset (new node only): values to start from, e.g. the MAC of an unknown node; rdSub: line under the title. */
        open: function (meshId, nodeId, onSaved, preset) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.meshes.pnlMeshNode');
                Ext.Viewport.add(d);
            }
            d.getController().start(meshId, nodeId, onSaved, preset);
            return d;
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.getController().close();
            }
        },

        RADIOS: 3,

        TWO: ['auto', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14'],
        FIVE: ['auto', '36', '40', '44', '48', '52', '56', '60', '64', '100', '104', '108', '112', '116', '120', '124', '128', '132', '136', '140', '144',
            '149', '153', '157', '161', '165', '169', '173']
    },

    controller  : 'vcMeshNode',
    side        : 'right',
    cls         : 'rd-drawer rd-meshentry rd-meshexit rd-meshnode',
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
        var P = Rd.view.meshes.pnlMeshNode, T = Rd.view.meshes.pnlMeshEntry.toggle, IP = Rd.view.meshes.pnlMeshExit.IP,
            F = { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false, autoComplete: false, autoCapitalize: false },
            grid = function (items, extra) { return Ext.apply({ xtype: 'container', cls: 'rd-form2', layout: 'auto', defaults: F, items: items }, extra); },
            title = function (t, extra) { return Ext.apply({ xtype: 'component', cls: 'rd-section-t', html: t }, extra); },
            box = function (ref, items, extra) { return Ext.apply({ xtype: 'container', reference: ref, cls: 'rd-entbox', layout: 'auto', hidden: true, items: items }, extra); },
            txt = function (name, label, extra) { return Ext.apply({ xtype: 'textfield', name: name, label: label }, extra); },
            req = function (msg) { return { required: true, requiredMessage: msg }; },
            ip = function (name, label, extra) { return txt(name, label, Ext.apply({ cls: 'rd-field rd-mono', validators: IP }, extra)); },
            pwd = function (name, label, extra) { return Ext.apply({ xtype: 'passwordfield', name: name, label: label, cls: 'rd-field rd-mono', revealable: true }, extra); },
            sel = function (name, label, options, extra) {
                return Ext.apply({ xtype: 'selectfield', name: name, label: label, autoSelect: false, options: options || [] }, extra);
            },
            ENC = [{ text: 'None', value: 'none' }, { text: 'WEP', value: 'wep' }, { text: 'WPA Personal', value: 'psk' }, { text: 'WPA2 Personal', value: 'psk2' }],
            radioPick = function (name) { return sel(name, 'Radio', [], { reference: name, cls: 'rd-field', required: true, requiredMessage: 'Pick a radio' }); },
            wifi = function (p) {
                return [
                    txt(p + '_ssid', 'SSID to join', Ext.apply({ cls: 'rd-field full' }, req('Enter the SSID of the network to join'))),
                    sel(p + '_encryption', 'Security', ENC, { reference: p + '_encryption', autoSelect: true }),
                    pwd(p + '_key', 'Passphrase', Ext.apply({ reference: p + '_key' }, req('Enter the passphrase'))),
                    radioPick(p + '_device')
                ];
            },
            staticIp = function (p) {
                return [
                    ip(p + '_ipaddr', 'IP address', req('Enter the address')),
                    ip(p + '_netmask', 'Netmask', req('Enter the netmask')),
                    ip(p + '_gateway', 'Gateway', req('Enter the gateway')),
                    { xtype: 'component' },
                    ip(p + '_dns_1', 'DNS primary'),
                    ip(p + '_dns_2', 'DNS secondary')
                ];
            },
            pppoe = function (p) {
                return [
                    txt(p + '_username', 'Username', req('Enter the PPPoE username')),
                    pwd(p + '_password', 'Password', req('Enter the PPPoE password')),
                    ip(p + '_dns_1', 'DNS primary'),
                    ip(p + '_dns_2', 'DNS secondary'),
                    txt(p + '_mac', 'Own MAC address', { cls: 'rd-field rd-mono', placeholder: 'Optional',
                        validators: function (v) { return !v || Rd.view.meshes.pnlMeshNodes.mac(v) ? true : 'A MAC address, like 02-00-00-00-00-01'; } }),
                    { xtype: 'numberfield', name: p + '_mtu', label: 'MTU', minValue: 576, maxValue: 9000, decimals: 0, placeholder: 'Optional' }
                ];
            },
            radios = [], i;

        for (i = 0; i < P.RADIOS; i++) { radios.push(this.radio(i, F, T, grid, sel)); }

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
            items: [
                title('Node'),
                grid([
                    txt('name', 'Name', Ext.apply({ maxLength: 64 }, req('Give the node a name'))),
                    txt('mac', 'MAC address', Ext.apply({ cls: 'rd-field rd-mono', placeholder: '80-AF-CA-53-B2-B4',
                        validators: function (v) { return !v || Rd.view.meshes.pnlMeshNodes.mac(v) ? true : 'A MAC address, like 80-AF-CA-53-B2-B4'; } }, req('Enter the MAC address'))),
                    {
                        xtype           : 'combobox',
                        name            : 'hardware',
                        reference       : 'hardware',
                        label           : 'Model',
                        cls             : 'rd-field full',
                        queryMode       : 'local',
                        valueField      : 'id',
                        displayField    : 'name',
                        anyMatch        : true,
                        forceSelection  : true,
                        typeAhead       : false,
                        required        : true,
                        requiredMessage : 'Pick the model',
                        placeholder     : 'Type to search',
                        store           : { fields: ['id', 'name', 'radios', 'photo_file_name'], data: [] },
                        itemTpl         : '<div class="rd-hwopt"><img src="/cake4/rd_cake/img/hardwares/{photo_file_name:htmlEncode}" alt="" loading="lazy"><span>{name:htmlEncode}</span></div>'
                    },
                    txt('description', 'Description', { cls: 'rd-field full', placeholder: 'Optional, like where it hangs', maxLength: 255 })
                ]),
                { xtype: 'component', reference: 'macHint', cls: 'rd-hint', margin: '6 0 0 0' },

                title('Extra SSIDs'),
                { xtype: 'component', reference: 'entries', cls: 'rd-exitserves' },

                title('Internet connection'),
                grid([sel('internet_connection', 'How it gets online', Object.keys(Rd.view.meshes.pnlMeshNodes.LINKS).map(function (k) {
                    return { text: Rd.view.meshes.pnlMeshNodes.LINKS[k][0], value: k };
                }), { reference: 'link', cls: 'rd-field full', autoSelect: true })]),
                { xtype: 'component', reference: 'linkHint', cls: 'rd-hint', margin: '6 0 0 0' },
                box('wan_staticBox', [grid(staticIp('wan_static'))], { margin: '12 0 0 0' }),
                box('wan_pppoeBox', [grid(pppoe('wan_pppoe'))], { margin: '12 0 0 0' }),
                box('wifiBox', [grid(wifi('wbw'))], { margin: '12 0 0 0' }),
                box('wifi_staticBox', [grid(wifi('wifi_static').concat(staticIp('wifi_static')))], { margin: '12 0 0 0' }),
                box('wifi_pppoeBox', [grid(wifi('wifi_pppoe').concat(pppoe('wifi_pppoe')))], { margin: '12 0 0 0' }),
                box('qmiBox', [grid([
                    txt('qmi_apn', 'APN', Ext.apply({ cls: 'rd-field' }, req('Enter the APN of the mobile network'))),
                    txt('qmi_pincode', 'SIM PIN', { cls: 'rd-field rd-mono', placeholder: 'Optional' }),
                    sel('qmi_auth', 'Authentication', [{ text: 'None', value: 'none' }, { text: 'PAP', value: 'pap' }, { text: 'CHAP', value: 'chap' }, { text: 'PAP or CHAP', value: 'both' }],
                        { reference: 'qmi_auth', autoSelect: true }),
                    { xtype: 'component' },
                    txt('qmi_username', 'Username', Ext.apply({ reference: 'qmi_username' }, req('Enter the username'))),
                    pwd('qmi_password', 'Password', Ext.apply({ reference: 'qmi_password' }, req('Enter the password')))
                ])], { margin: '12 0 0 0' }),
                box('mwanBox', [grid([sel('multi_wan_profile_id', 'Multi-WAN profile', [], Ext.apply({ cls: 'rd-field full' }, req('Pick a multi-WAN profile')))])], { margin: '12 0 0 0' }),
                grid([{ xtype: 'numberfield', name: 'vlan_admin', label: 'Admin VLAN', minValue: 1, maxValue: 4094, decimals: 0, placeholder: 'None' }], { margin: '12 0 0 0' }),
                { xtype: 'component', cls: 'rd-hint', margin: '6 0 0 0', html: 'Leave empty unless the node is managed over a tagged VLAN.' },

                title('Other'),
                T('chk_no_controller', 'Reboot when the server is out of reach', 'For nodes that may get stuck'),
                grid([{ xtype: 'numberfield', name: 'controller_reboot_time', label: 'Reboot after (s)', minValue: 240, maxValue: 3600, decimals: 0,
                    required: true, requiredMessage: 'Enter 240 to 3600' }], { reference: 'rebootBox', hidden: true, margin: '12 0 0 0' }),
                T('enable_schedules', 'Schedule', 'Run a schedule of commands on this node'),
                grid([sel('schedule_id', 'Schedule', [], Ext.apply({ cls: 'rd-field full' }, req('Pick a schedule')))], { reference: 'scheduleBox', hidden: true, margin: '12 0 0 0' }),
                T('enable_alerts', 'Alerts', 'Send an alert when this node goes down'),
                T('enable_overviews', 'In overviews', 'Count this node in the overview screens'),

                title('Radios', { reference: 'radiosTitle' }),
                { xtype: 'component', reference: 'radiosHint', cls: 'rd-hint' }
            ].concat(radios)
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
    },

    /** The card of radio i: fields named radio<i>_*, as the backend stores them. */
    radio: function (i, F, T, grid, sel) {
        var P = Rd.view.meshes.pnlMeshNode, r = 'radio' + i,
            opts = function (list) { return list.map(function (v) { return { text: v === 'auto' ? 'Auto' : v, value: v }; }); },
            num = function (name, label, min, max) {
                return { xtype: 'numberfield', name: name, label: label, minValue: min, maxValue: max, decimals: 0, required: true, requiredMessage: 'Enter ' + min + ' to ' + max };
            };
        return {
            xtype       : 'container',
            reference   : r,
            cls         : 'rd-radiocard',
            layout      : 'auto',
            hidden      : true,
            items: [{
                xtype   : 'container',
                cls     : 'rd-switch rd-radiohead',
                layout  : { type: 'hbox', align: 'center' },
                items   : [
                    { xtype: 'component', flex: 1, reference: r + 'Head' },
                    { xtype: 'togglefield', name: r + '_enabled', reference: r + '_enabled', cls: 'rd-toggle' }
                ]
            }, {
                xtype       : 'container',
                reference   : r + 'Body',
                layout      : 'auto',
                items: [
                    T(r + '_mesh', 'Mesh', 'Links to the other nodes on this radio'),
                    T(r + '_ap', 'Access point', 'Broadcasts the SSIDs on this radio'),
                    grid([
                        sel(r + '_channel_two', 'Channel', opts(P.TWO), { reference: r + '_channel_two', autoSelect: true }),
                        sel(r + '_channel_five', 'Channel', opts(P.FIVE), { reference: r + '_channel_five', autoSelect: true }),
                        num(r + '_txpower', 'Transmit power (dBm)', 0, 30),
                        sel(r + '_width', 'Channel width', [], { reference: r + '_width', autoSelect: true }),
                        sel(r + '_cell_density', 'Cell density', [
                            { text: 'Off', value: '0' }, { text: 'Normal', value: '1' }, { text: 'High', value: '2' }, { text: 'Very high', value: '3' }
                        ], { autoSelect: true })
                    ], { margin: '12 0 0 0' }),
                    { xtype: 'component', reference: r + 'ChanHint', cls: 'rd-hint', margin: '6 0 0 0' },
                    {
                        xtype       : 'button',
                        reference   : r + 'More',
                        cls         : 'rd-btn link',
                        text        : 'More radio settings',
                        iconCls     : 'x-fa fa-chevron-down',
                        margin      : '8 0 0 0',
                        radio       : i,
                        handler     : 'onMore'
                    }, {
                        xtype       : 'container',
                        reference   : r + 'Adv',
                        layout      : 'auto',
                        hidden      : true,
                        items: [
                            T(r + '_noscan', 'No scan', 'Use 40 MHz even when neighbouring networks overlap'),
                            T(r + '_include_beacon_int', 'Beacon interval', null),
                            grid([num(r + '_beacon_int', 'Beacon interval (TU)', 15, 65535)], { reference: r + 'BeaconBox', hidden: true, margin: '12 0 0 0' }),
                            T(r + '_include_distance', 'Distance', 'For long links: the furthest client or node'),
                            grid([num(r + '_distance', 'Distance (m)', 1, 3000)], { reference: r + 'DistBox', hidden: true, margin: '12 0 0 0' }),
                            grid([{ xtype: 'textareafield', name: r + '_ht_capab', label: 'HT capabilities', cls: 'rd-field rd-mono full', maxRows: 4,
                                placeholder: 'One per line; leave empty for the defaults' }], { margin: '12 0 0 0' })
                        ]
                    }
                ]
            }]
        };
    }
});
