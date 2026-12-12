/**
 * Right-side drawer to add or edit one access point of a profile (Classic's
 * pnlAccessPointAddEditAp). The node drawer of a mesh (Rd.view.meshes.pnlMeshNode) with what
 * an AP has on top: its group, the profile's SSIDs it adds with their own SSID name, key or
 * VLAN (overrides), a Wi-Fi client with WPA-Enterprise (Passpoint uplink), and the exit a
 * Wi-Fi or LTE uplink bridges its WAN port to. AP radios only serve clients (no mesh).
 *
 *   Rd.view.aps.pnlApDevice.open(profileId, apId | null, onSaved, preset)
 */
Ext.define('Rd.view.aps.pnlApDevice', {
    extend      : 'Rd.view.meshes.pnlMeshNode',
    xtype       : 'pnlApDevice',

    requires    : [
        'Rd.view.meshes.pnlMeshNode',
        'Rd.view.meshes.pnlMeshGroupPick',
        'Rd.view.aps.vcApDevice'
    ],

    statics: {
        /** preset (new AP only): values to start from, e.g. the MAC of an unknown node; rdSub: line under the title. */
        open: function (profileId, apId, onSaved, preset) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.aps.pnlApDevice');
                Ext.Viewport.add(d);
            }
            d.getController().start(profileId, apId, onSaved, preset);
            return d;
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.getController().close();
            }
        },

        /** Uplinks that can bridge the WAN port to an exit of the profile (field prefix → box). */
        BRIDGES: { wbw: 'wifiBox', wifi_static: 'wifi_staticBox', wifi_pppoe: 'wifi_pppoeBox', wifi_ent: 'wifi_entBox', qmi: 'qmiBox' }
    },

    controller  : 'vcApDevice',
    cls         : 'rd-drawer rd-meshentry rd-meshexit rd-meshnode rd-apdevice',

    /** The node drawer's items, with the AP parts put in. */
    buildItems: function () {
        var items = this.callParent(), form = items[1].items, F = { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false, autoComplete: false },
            find = function (list, ref) {
                var i, r;
                for (i = 0; i < list.length; i++) {
                    if (list[i].reference === ref) { return { list: list, i: i, item: list[i] }; }
                    if (Ext.isArray(list[i].items)) {
                        r = find(list[i].items, ref);
                        if (r) { return r; }
                    }
                }
                return null;
            },
            bridge = function (p) {
                return { xtype: 'selectfield', name: p + '_wan_bridge', reference: p + '_wan_bridge', label: 'Bridge the WAN port to', cls: 'rd-field full',
                    autoSelect: true, options: [], labelAlign: 'top', errorTarget: 'under' };
            },
            at;

        // Group (Classic's Grouping), under the name and model
        at = find(form, 'macHint');
        at.list.splice(at.i + 1, 0, {
            xtype   : 'container',
            cls     : 'rd-field',
            margin  : '12 0 0 0',
            layout  : { type: 'hbox', align: 'start' },
            items: [
                { xtype: 'component', reference: 'group', cls: 'rd-meshgroup', flex: 1 },
                { xtype: 'button', cls: 'rd-btn', text: 'Change', iconCls: 'x-fa fa-sitemap', handler: 'onPickGroup' }
            ]
        });

        // Titles, and WPA-Enterprise among the ways to get online
        form[0].html = 'Access point';
        at = find(form, 'link');
        at.item.options = at.item.options.slice();
        at.item.options.splice(at.item.options.length - 2, 0, { text: 'Wi-Fi client, WPA-Enterprise', value: 'wifi_ent' });
        form.forEach(function (c) {
            if (c.html === 'Extra SSIDs') { c.html = 'SSIDs'; }
            if (c.html && /the node/.test(c.html)) { c.html = c.html.replace('the node', 'the access point'); }
            if (c.items && c.items[0] && /node/.test(c.items[0].html || '')) {
                c.items[0].html = c.items[0].html.replace('For nodes that', 'For access points that').replace(/this node/g, 'this access point');
            }
        });

        // The SSIDs' overrides, under the SSID picks
        at = find(form, 'entries');
        at.list.splice(at.i + 1, 0, { xtype: 'container', reference: 'overrides', layout: 'auto' });

        // WPA-Enterprise Wi-Fi client, before LTE
        at = find(form, 'qmiBox');
        at.list.splice(at.i, 0, {
            xtype   : 'container',
            reference: 'wifi_entBox',
            cls     : 'rd-entbox',
            layout  : 'auto',
            hidden  : true,
            margin  : '12 0 0 0',
            items   : [{
                xtype   : 'container',
                cls     : 'rd-form2',
                layout  : 'auto',
                defaults: F,
                items   : [
                    { xtype: 'selectfield', name: 'passpoint_uplink_id', label: 'Passpoint uplink', cls: 'rd-field full', autoSelect: false, options: [],
                        required: true, requiredMessage: 'Pick a Passpoint uplink' },
                    { xtype: 'selectfield', name: 'wifi_ent_device', reference: 'wifi_ent_device', label: 'Radio', autoSelect: false, options: [],
                        required: true, requiredMessage: 'Pick a radio' }
                ]
            }]
        });

        // The exit a Wi-Fi or LTE uplink bridges the WAN port to
        Ext.Object.each(Rd.view.aps.pnlApDevice.BRIDGES, function (p, box) {
            var b = find(form, box).item;
            b.items[0].items.push(bridge(p));
        });

        // The radios only serve clients: no mesh / access point switches
        for (at = 0; at < Rd.view.meshes.pnlMeshNode.RADIOS; at++) {
            ['_mesh', '_ap'].forEach(function (k) {
                var body = find(form, 'radio' + at + 'Body').item, i;
                for (i = 0; i < body.items.length; i++) {
                    if (body.items[i].items && body.items[i].items[1] && body.items[i].items[1].name === 'radio' + at + k) {
                        body.items[i].hidden = true;
                        body.items[i].items[1].disabled = true;
                    }
                }
            });
        }
        return items;
    }
});
