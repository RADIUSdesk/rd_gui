/**
 * Configure › Node settings (Classic's pnlNodeCommonSettings): what every node of the mesh
 * shares: root password, country and time zone, schedule, the mesh radio channels, Ethernet
 * bridge, reporting, gateway behaviour and dynamic VLANs. Nodes pick these up the next time
 * they fetch their configuration.
 */
Ext.define('Rd.view.meshes.pnlMeshNodeSettings', {
    extend      : 'Rd.view.meshes.pnlMeshForm',
    xtype       : 'pnlMeshNodeSettings',

    requires    : [
        'Rd.view.meshes.vcMeshNodeSettings'
    ],

    controller  : 'vcMeshNodeSettings',
    SAVE_TEXT   : 'Save node settings',

    formItems: function (S, F) {
        var P = Rd.view.meshes.pnlMeshForm, T = P.toggle,
            grid = function (items, extra) { return Ext.apply({ xtype: 'container', cls: 'rd-form2', layout: 'auto', defaults: F, items: items }, extra); },
            num = function (name, label, min, max, extra) {
                return Ext.apply({
                    xtype: 'numberfield', name: name, label: label, minValue: min, maxValue: max, decimals: 0,
                    required: true, requiredMessage: 'Enter ' + min + ' to ' + max,
                    validators: function (v) { return v === null || v === '' || v >= min && v <= max ? true : 'Enter ' + min + ' to ' + max; }
                }, extra);
            },
            sel = function (name, label, extra) {
                return Ext.apply({ xtype: 'selectfield', name: name, label: label, autoSelect: false, options: [] }, extra);
            },
            secret = function (name, label, min, extra) {
                return Ext.apply({
                    xtype: 'passwordfield', name: name, label: label, cls: 'rd-field rd-mono', revealable: true,
                    required: true, requiredMessage: 'Enter at least ' + min + ' characters',
                    validators: function (v) { return String(v || '').length >= min ? true : 'At least ' + min + ' characters'; }
                }, extra);
            },
            two = [], five = [['auto', 'Auto']], i;
        for (i = 1; i <= 14; i++) { two.push({ text: String(i) + (i === 1 || i === 6 || i === 11 ? ' (does not overlap)' : i > 13 ? ' (Japan only)' : ''), value: i }); }
        [36, 40, 44, 48].forEach(function (c) { five.push([c, c + ' (low power)']); });
        [52, 56, 60, 64].forEach(function (c) { five.push([c, c + ' (DFS)']); });
        [100, 104, 108, 112, 116, 120, 124, 128, 132, 136, 140, 144].forEach(function (c) { five.push([c, c + ' (DFS)']); });
        [149, 153, 157, 161, 165, 169, 173].forEach(function (c) { five.push([c, c + ' (high power)']); });

        return [{
            xtype   : 'component',
            cls     : 'rd-note info rd-meshnote',
            html    : 'Every node of this mesh uses these settings, from the next time it fetches its configuration.'
        }, S('System', 'Logging in to a node, and where it is', [grid([
            secret('password', 'Root password', 1, { cls: 'rd-field rd-mono full' }),
            sel('country', 'Country', { reference: 'country', required: true, requiredMessage: 'Pick the country' }),
            sel('timezone', 'Time zone', { reference: 'timezone', required: true, requiredMessage: 'Pick the time zone' })
        ]), { xtype: 'component', cls: 'rd-hint', margin: '8 0 0 0', html: 'The country sets the radio channels and power the nodes may use.' },
            T('enable_schedules', 'Schedule', 'Run a schedule of commands on the nodes (like a reboot at night)'),
            grid([sel('schedule_id', 'Schedule', { cls: 'rd-field full', required: true, requiredMessage: 'Pick a schedule' })], { reference: 'scheduleBox', hidden: true, margin: '12 0 0 0' })
        ]), S('Mesh radio', 'The channels the nodes link to each other on', [grid([
            sel('two_chan', '2.4 GHz channel', { options: two, required: true, requiredMessage: 'Pick a channel' }),
            sel('five_chan', '5 GHz channel', { options: five.map(function (c) { return { text: c[1], value: c[0] }; }), required: true, requiredMessage: 'Pick a channel' }),
            secret('client_key', 'Client key', 8, { cls: 'rd-field rd-mono full' })
        ]), { xtype: 'component', cls: 'rd-hint', margin: '8 0 0 0', html: 'Every node needs the same channel to stay in the mesh. DFS channels may go quiet for a minute when the node hears radar. The client key is for nodes that join the mesh as a Wi-Fi client.' }
        ]), S('Ethernet bridge', 'For repeater nodes: their LAN port joins an exit point', [
            T('eth_br_chk', 'Bridge the LAN port of repeaters', 'Devices plugged into a repeater node go out this exit point'),
            grid([sel('eth_br_with', 'Bridge with', { cls: 'rd-field full', reference: 'ethBr', required: true, requiredMessage: 'Pick an exit point' })],
                { reference: 'ethBrBox', hidden: true, margin: '12 0 0 0' }),
            { xtype: 'component', reference: 'ethBrHint', cls: 'rd-hint', margin: '8 0 0 0' }
        ]), S('Reporting', 'How often the nodes report to this server', [grid([
            P.seg('report_adv_proto', 'Protocol', [['http', 'HTTP'], ['https', 'HTTPS']], { cls: 'rd-field rd-segfield full' }),
            num('report_adv_light', 'Light report every (s)', 60, 21600),
            num('report_adv_full', 'Full report every (s)', 300, 21600),
            num('report_adv_sampling', 'Sample every (s)', 60, 21600),
            num('heartbeat_dead_after', 'Offline after no contact for (s)', 300, 21600)
        ]), { xtype: 'component', reference: 'reportHint', cls: 'rd-hint', margin: '8 0 0 0' }
        ]), S('Gateway', 'What a gateway node does when it loses its way out', [grid([
            num('gw_dhcp_timeout', 'Wait for a DHCP address (s)', 30, 600)
        ]),
            T('gw_use_previous', 'Use the last address', 'When DHCP fails, keep using the previous settings'),
            T('gw_auto_reboot', 'Reboot when the gateway is unreachable', null),
            grid([num('gw_auto_reboot_time', 'Reboot after (s)', 240, 3600)], { reference: 'rebootBox', hidden: true, margin: '12 0 0 0' })
        ]), S('Dynamic VLANs', 'RADIUS can put a client on one of these VLANs', [
            T('vlan_enable', 'Dynamic VLANs', 'Needs an SSID with RADIUS (WPA2 Enterprise or PPSK)'),
            {
                xtype   : 'container',
                reference: 'vlanBox',
                hidden  : true,
                layout  : 'auto',
                margin  : '12 0 0 0',
                items   : [grid([
                    P.seg('vlan_range_or_list', 'VLANs', [['range', 'A range'], ['list', 'A list']], { cls: 'rd-field rd-segfield full' }),
                    num('vlan_start', 'First VLAN', 1, 4094, { reference: 'vlanStart' }),
                    num('vlan_end', 'Last VLAN', 2, 4094, { reference: 'vlanEnd' }),
                    {
                        xtype: 'textfield', name: 'vlan_list', reference: 'vlanList', label: 'VLANs', cls: 'rd-field rd-mono full',
                        placeholder: 'e.g. 100,105,200', required: true, requiredMessage: 'Enter the VLANs, separated by commas',
                        validators: function (v) {
                            var bad = String(v || '').split(',').filter(function (x) { x = x.trim(); return !/^\d+$/.test(x) || +x < 1 || +x > 4094; });
                            return bad.length ? 'VLANs of 1 to 4094, separated by commas' : true;
                        }
                    }
                ]), { xtype: 'component', reference: 'vlanHint', cls: 'rd-hint', margin: '8 0 0 0' }]
            }
        ])];
    }
});
