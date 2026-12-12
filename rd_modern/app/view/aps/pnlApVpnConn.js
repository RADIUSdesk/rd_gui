/**
 * Right-side drawer for one VPN connection of an AP (Classic's cntApVpnEntry): name, type and
 * the settings of that type (WireGuard, OpenVPN, IKEv2 + IPsec, ZeroTier), then what goes
 * through it: exit points (split tunnel) and devices by MAC.
 *
 *   Rd.view.aps.pnlApVpnConn.open({ apId, conn (null for a new one), all, exits, saved })
 */
Ext.define('Rd.view.aps.pnlApVpnConn', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlApVpnConn',

    requires    : ['Rd.view.aps.vcApVpnConn'],

    statics: {
        open: function (o) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.aps.pnlApVpnConn');
                Ext.Viewport.add(d);
            }
            d.getController().start(o);
            return d;
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) { d.getController().close(); }
        }
    },

    controller  : 'vcApVpnConn',
    side        : 'right',
    cls         : 'rd-drawer rd-meshentry rd-vpnconn',
    modal       : true,
    hideOnMaskTap: true,
    padding     : 0,
    width       : 560,
    layout      : { type: 'vbox', align: 'stretch' },

    constructor: function (config) {
        var F = { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', autoComplete: false, autoCapitalize: false, autoCorrect: false },
            req = function (v) { return String(v === null || v === undefined ? '' : v).trim() ? true : 'Required'; },
            mk = function (base, extra) { return Ext.apply(Ext.apply(Ext.apply({}, F), base), extra || {}); },
            text = function (ref, label, extra) { return mk({ xtype: 'textfield', reference: ref, label: label, validators: req }, extra); },
            area = function (ref, label, extra) { return mk({ xtype: 'textareafield', reference: ref, label: label, cls: 'rd-field rd-mono', maxRows: 6 }, extra); },
            port = function (ref, label, min) {
                return mk({ xtype: 'numberfield', reference: ref, label: label, minValue: min, maxValue: 65535, decimals: 0,
                    validators: function (v) { return v >= min && v <= 65535 ? true : min + ' to 65535'; } });
            },
            section = function (t) { return { xtype: 'component', cls: 'rd-section-t', html: t }; };
        config = Ext.apply({}, config);
        config.items = [{
            xtype       : 'component',
            reference   : 'head',
            cls         : 'rd-d-head'
        }, {
            xtype       : 'container',
            cls         : 'rd-d-body rd-vpnconn-body',
            flex        : 1,
            scrollable  : 'y',
            layout      : { type: 'vbox', align: 'stretch' },
            items: [
                section('Connection'),
                text('name', 'Name', { placeholder: 'Like Office tunnel' }),
                {
                    xtype   : 'container',
                    cls     : 'rd-field rd-segfield',
                    layout  : 'auto',
                    items   : [{ xtype: 'component', cls: 'rd-lbl', html: 'Type' }, {
                        xtype       : 'segmentedbutton',
                        reference   : 'vpnType',
                        cls         : 'rd-seg',
                        allowDepress: false,
                        value       : 'wg',
                        items       : [{ text: 'WireGuard', value: 'wg' }, { text: 'OpenVPN', value: 'ovpn' }, { text: 'IKEv2 + IPsec', value: 'ipsec' }, { text: 'ZeroTier', value: 'zt' }],
                        listeners   : { change: 'onType' }
                    }]
                },
                {
                    xtype: 'container', reference: 'box_wg', layout: { type: 'vbox', align: 'stretch' },
                    items: [section('WireGuard'), text('wg_private_key', 'Private key', { cls: 'rd-field rd-mono' }), text('wg_public_key', 'Public key of the server', { cls: 'rd-field rd-mono' }),
                        text('wg_address', 'Address', { placeholder: 'Like 10.5.0.4/32', cls: 'rd-field rd-mono' }),
                        { xtype: 'container', layout: { type: 'hbox', align: 'start' }, items: [text('wg_endpoint', 'Endpoint', { flex: 2, placeholder: 'Server IP or name' }),
                            Ext.apply(port('wg_port', 'Port', 49152), { flex: 1, margin: '0 0 0 12' })] }]
                },
                {
                    xtype: 'container', reference: 'box_ovpn', layout: { type: 'vbox', align: 'stretch' }, hidden: true,
                    items: [section('OpenVPN'),
                        { xtype: 'container', layout: { type: 'hbox', align: 'start' }, items: [text('ovpn_server', 'Server', { flex: 2, placeholder: 'Server IP or name' }),
                            Ext.apply(port('ovpn_port', 'Port', 1024), { flex: 1, margin: '0 0 0 12' })] },
                        area('ovpn_ca', 'CA'), area('ovpn_cert', 'Certificate'), area('ovpn_key', 'Key'),
                        mk({ xtype: 'selectfield', reference: 'ovpn_tls', label: 'Control channel', value: 'none', listeners: { change: 'onTls' },
                            options: [{ text: 'No protection', value: 'none' }, { text: 'tls-auth', value: 'tls-auth' }, { text: 'tls-crypt', value: 'tls-crypt' },
                                { text: 'tls-crypt-v2 (recommended)', value: 'tls-crypt-v2' }] }),
                        area('ovpn_tls_value', 'TLS key', { hidden: true })]
                },
                {
                    xtype: 'container', reference: 'box_ipsec', layout: { type: 'vbox', align: 'stretch' }, hidden: true,
                    items: [section('IKEv2 + IPsec'), text('ipsec_server', 'Server'), text('ipsec_server_id', 'Server ID'),
                        mk({ xtype: 'numberfield', reference: 'ipsec_if_id', label: 'XFRM interface ID', minValue: 1, maxValue: 4294967295, decimals: 0,
                            validators: function (v) { return v >= 1 && v <= 4294967295 ? true : '1 to 4294967295'; } }),
                        { xtype: 'container', layout: { type: 'hbox', align: 'start' }, items: [text('ipsec_xfrm_ip', 'Endpoint IP', { flex: 1 }),
                            text('ipsec_xfrm_gw', 'Gateway IP', { flex: 1, margin: '0 0 0 12' })] },
                        text('ipsec_client_id', 'Client ID'),
                        area('ipsec_ca', 'CA'), area('ipsec_cert', 'Certificate'), area('ipsec_key', 'Key'),
                        text('ipsec_proposals', 'Proposals', { placeholder: 'Like aes256-sha256-modp2048' }), text('ipsec_esp_proposals', 'ESP proposals')]
                },
                {
                    xtype: 'container', reference: 'box_zt', layout: { type: 'vbox', align: 'stretch' }, hidden: true,
                    items: [section('ZeroTier'), text('zt_network_id', 'Network ID', { cls: 'rd-field rd-mono', placeholder: '16 hexadecimal characters' }),
                        { xtype: 'component', reference: 'ztIf', cls: 'rd-hint' }]
                },
                section('What goes through it'),
                { xtype: 'component', reference: 'exits' },
                mk({ xtype: 'textareafield', reference: 'ap_vpn_macs', label: 'Devices (MAC addresses, one a line)', cls: 'rd-field rd-mono', maxRows: 8,
                    placeholder: 'Like aa:bb:cc:dd:ee:ff', validators: function (v) {
                        var bad = String(v || '').split('\n').map(function (m) { return m.trim(); }).filter(function (m) {
                            return m && !/^([0-9a-f]{2}[:-]){5}[0-9a-f]{2}$/i.test(m);
                        });
                        return bad.length ? 'Not a MAC address: ' + bad[0] : true;
                    } })
            ]
        }, {
            xtype   : 'container',
            cls     : 'rd-d-foot',
            layout  : { type: 'hbox', align: 'center' },
            items: [
                { xtype: 'button', reference: 'delBtn', cls: 'rd-btn danger', iconCls: 'x-fa fa-trash', text: 'Delete', handler: 'onDelete' },
                { xtype: 'component', flex: 1 },
                { xtype: 'button', cls: 'rd-btn', text: 'Cancel', handler: 'close', margin: '0 8 0 0' },
                { xtype: 'button', reference: 'saveBtn', cls: 'rd-btn primary', text: 'Save', handler: 'onSave' }
            ]
        }];
        this.callParent([config]);
    }
});
