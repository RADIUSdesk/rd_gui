/**
 * Right-side drawer to add or edit one exit point of a mesh: Classic's winMeshAddExit and
 * winMeshEditExit in one form. The type is picked from cards when adding (it is fixed after);
 * then only the fields of that type show: what it serves, VLAN / OpenVPN / PPPoE, NAT and DHCP,
 * the captive portal, firewall and SQM profiles.
 *
 *   Rd.view.meshes.pnlMeshExit.open(meshId, exitId | null, onSaved)
 */
Ext.define('Rd.view.meshes.pnlMeshExit', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlMeshExit',

    requires    : [
        'Rd.view.meshes.vcMeshExit',
        'Rd.view.meshes.pnlMeshEntry'
    ],

    statics: {
        open: function (meshId, exitId, onSaved) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.meshes.pnlMeshExit');
                Ext.Viewport.add(d);
            }
            d.getController().start(meshId, exitId, onSaved);
            return d;
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.getController().close();
            }
        },

        IP: function (v) {
            v = String(v || '').trim();
            return !v || /^(\d{1,3})(\.\d{1,3}){3}$/.test(v) && v.split('.').every(function (p) { return +p <= 255; }) ? true : 'An IPv4 address, like 10.0.0.1';
        }
    },

    controller  : 'vcMeshExit',
    side        : 'right',
    cls         : 'rd-drawer rd-meshentry rd-meshexit',
    modal       : true,
    hideOnMaskTap: false,
    padding     : 0,
    width       : 560,
    layout      : { type: 'vbox', align: 'stretch' },

    constructor: function (config) {
        config = Ext.apply({}, config);
        config.items = this.buildItems();
        this.callParent([config]);
    },

    buildItems: function () {
        var P = Rd.view.meshes.pnlMeshExit, T = Rd.view.meshes.pnlMeshEntry.toggle, IP = P.IP,
            F = { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false, autoComplete: false, autoCapitalize: false },
            grid = function (items, extra) { return Ext.apply({ xtype: 'container', cls: 'rd-form2', layout: 'auto', defaults: F, items: items }, extra); },
            title = function (t, extra) { return Ext.apply({ xtype: 'component', cls: 'rd-section-t', html: t }, extra); },
            box = function (ref, items) { return { xtype: 'container', reference: ref, cls: 'rd-entbox', layout: 'auto', hidden: true, items: items }; },
            txt = function (name, label, extra) { return Ext.apply({ xtype: 'textfield', name: name, label: label }, extra); },
            ip = function (name, label, extra) { return txt(name, label, Ext.apply({ cls: 'rd-field rd-mono', validators: IP }, extra)); },
            sel = function (name, label, msg, extra) {
                return Ext.apply({ xtype: 'selectfield', name: name, label: label, cls: 'rd-field full', autoSelect: false, options: [], required: !!msg, requiredMessage: msg }, extra);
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
            items: [
                title('Type', { reference: 'typeTitle' }),
                { xtype: 'component', reference: 'types', cls: 'rd-exittypes' },

                title('Serves', { reference: 'servesTitle' }),
                { xtype: 'component', reference: 'serves', cls: 'rd-exitserves' },

                { xtype: 'container', reference: 'settingsBox', layout: 'auto', hidden: true, items: [
                title('Settings'),
                grid([txt('name', 'Name', { cls: 'rd-field full', placeholder: 'Optional, shown in this list only', maxLength: 64 })]),
                box('vlanBox', [grid([{
                    xtype: 'numberfield', name: 'vlan', label: 'VLAN', minValue: 1, maxValue: 4094, decimals: 0,
                    required: true, requiredMessage: 'Enter a VLAN of 1 to 4094'
                }])]),
                box('vpnBox', [grid([sel('openvpn_server_id', 'OpenVPN server', 'Pick an OpenVPN server')]),
                    { xtype: 'component', reference: 'vpnHint', cls: 'rd-hint' }]),
                box('pppoeBox', [grid([sel('accel_profile_id', 'PPPoE server profile', 'Pick a PPPoE server profile')]),
                    { xtype: 'component', reference: 'pppoeHint', cls: 'rd-hint' }]),
                box('l3Box', [{
                    xtype       : 'segmentedbutton',
                    reference   : 'proto',
                    cls         : 'rd-seg',
                    allowDepress: false,
                    value       : 'dhcp',
                    margin      : '4 0 12 0',
                    items       : [{ text: 'Address by DHCP', value: 'dhcp' }, { text: 'Static address', value: 'static' }],
                    listeners   : { change: 'onFieldChange' }
                }, grid([
                    ip('ipaddr', 'IP address', { required: true, requiredMessage: 'Enter the address' }),
                    ip('netmask', 'Netmask', { required: true, requiredMessage: 'Enter the netmask' }),
                    ip('gateway', 'Gateway', { required: true, requiredMessage: 'Enter the gateway' }),
                    { xtype: 'component' },
                    ip('dns_1', 'DNS primary'),
                    ip('dns_2', 'DNS secondary')
                ], { reference: 'staticBox', hidden: true })]),
                T('auto_detect', 'Auto detect', 'The node finds its way out on any of its Ethernet ports'),
                box('statsBox', [T('collect_network_stats', 'Collect network stats', 'Report the traffic of the clients behind this exit')]),
                T('apply_firewall_profile', 'Firewall profile', 'Apply a firewall profile to the clients'),
                grid([sel('firewall_profile_id', 'Firewall profile', 'Pick a firewall profile')], { reference: 'fwBox', hidden: true, margin: '12 0 0 0' }),
                T('apply_sqm_profile', 'SQM profile', 'Shape the traffic with a smart queue profile'),
                grid([sel('sqm_profile_id', 'SQM profile', 'Pick an SQM profile')], { reference: 'sqmBox', hidden: true, margin: '12 0 0 0' })
                ] },

                box('natBox', [
                    title('NAT and DHCP'),
                    {
                        xtype       : 'segmentedbutton',
                        reference   : 'natConfig',
                        cls         : 'rd-seg',
                        allowDepress: false,
                        value       : 'auto',
                        margin      : '0 0 6 0',
                        items       : [{ text: 'Automatic', value: 'auto' }, { text: 'Choose the network', value: 'manual' }],
                        listeners   : { change: 'onFieldChange' }
                    },
                    { xtype: 'component', reference: 'natHint', cls: 'rd-hint' },
                    grid([
                        ip('nat_ipaddr', 'Gateway address', { required: true, requiredMessage: 'Enter the address' }),
                        ip('nat_netmask', 'Netmask', { required: true, requiredMessage: 'Enter the netmask' }),
                        { xtype: 'numberfield', name: 'nat_pool_start', label: 'Pool starts at', minValue: 1, maxValue: 65000, decimals: 0, required: true, requiredMessage: 'Enter where the pool starts' },
                        { xtype: 'numberfield', name: 'nat_pool_limit', label: 'Pool size', minValue: 1, maxValue: 65000, decimals: 0, required: true, requiredMessage: 'Enter how many addresses' },
                        { xtype: 'numberfield', name: 'nat_leasetime', label: 'Lease time (hours)', minValue: 1, maxValue: 8760, decimals: 0, required: true, requiredMessage: 'Enter the lease time' },
                        { xtype: 'component' },
                        ip('nat_dns_1', 'DNS primary'),
                        ip('nat_dns_2', 'DNS secondary')
                    ], { reference: 'natManual', hidden: true, margin: '12 0 0 0' }),
                    box('natIgnoreBox', [T('nat_ignore', 'No DHCP server', 'Clients need a static address in this network')])
                ]),

                box('cpBox', [
                    title('Captive portal'),
                    box('cpAutoBox', [
                        T('auto_dynamic_client', 'Add a dynamic RADIUS client', 'So RADIUS knows this portal; its NAS ID is made for you'),
                        { xtype: 'component', reference: 'realms', cls: 'rd-exitserves', hidden: true },
                        T('auto_login_page', 'Link a login page', 'Show this login page on the portal'),
                        grid([sel('dynamic_detail_id', 'Login page', 'Pick a login page')], { reference: 'pageBox', hidden: true, margin: '12 0 0 0' })
                    ]),
                    grid([
                        txt('radius_1', 'RADIUS server', { cls: 'rd-field rd-mono', required: true, requiredMessage: 'Enter the RADIUS server' }),
                        txt('radius_2', 'Second RADIUS server', { cls: 'rd-field rd-mono' }),
                        txt('radius_secret', 'RADIUS secret', { cls: 'rd-field rd-mono', required: true, requiredMessage: 'Enter the shared secret' }),
                        txt('radius_nasid', 'NAS ID', { reference: 'nasid', cls: 'rd-field rd-mono', required: true, requiredMessage: 'Enter the NAS ID' }),
                        txt('uam_url', 'Login page URL', { cls: 'rd-field rd-mono full', required: true, requiredMessage: 'Enter the URL of the login page' }),
                        txt('uam_secret', 'UAM secret', { cls: 'rd-field rd-mono', required: true, requiredMessage: 'Enter the UAM secret' }),
                        sel('mesh_exit_upstream_id', 'Upstream', null, { cls: 'rd-field', autoSelect: true }),
                        { xtype: 'textareafield', name: 'walled_garden', label: 'Walled garden', cls: 'rd-field rd-mono full', maxRows: 4,
                            placeholder: 'Sites clients reach before they log in, separated by commas' }
                    ], { margin: '12 0 0 0' }),
                    T('swap_octets', 'Swap octets', 'Swap the input and output counters (some RADIUS servers expect it)'),
                    T('mac_auth', 'MAC authentication', 'Try to log devices in by their MAC address first'),
                    T('softflowd_enabled', 'Softflowd', 'Export the clients\' traffic flows'),
                    title('Captive portal DNS'),
                    T('dns_manual', 'Own DNS servers', 'Give clients these DNS servers'),
                    grid([ip('dns1', 'DNS primary', { required: true, requiredMessage: 'Enter a DNS server' }), ip('dns2', 'DNS secondary')],
                        { reference: 'cpDnsBox', hidden: true, margin: '12 0 0 0' }),
                    T('uamanydns', 'Allow any DNS', 'Clients may use any DNS server before they log in'),
                    T('dnsparanoia', 'DNS paranoia', 'Drop DNS replies that carry other records'),
                    title('Upstream proxy'),
                    T('proxy_enable', 'Use an upstream proxy', null),
                    grid([
                        txt('proxy_ip', 'Proxy address', { cls: 'rd-field rd-mono', required: true, requiredMessage: 'Enter the proxy address' }),
                        { xtype: 'numberfield', name: 'proxy_port', label: 'Proxy port', minValue: 1, maxValue: 65535, decimals: 0, required: true, requiredMessage: 'Enter the port' },
                        txt('proxy_auth_username', 'Username'),
                        txt('proxy_auth_password', 'Password', { inputType: 'password' })
                    ], { reference: 'proxyBox', hidden: true, margin: '12 0 0 0' }),
                    title('Coova options'),
                    grid([{ xtype: 'textareafield', name: 'coova_optional', label: 'Extra settings', cls: 'rd-field rd-mono full', maxRows: 5,
                        placeholder: 'One Coova Chilli setting per line' }])
                ])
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
