/**
 * AP drawer (Rd.view.aps.pnlApDevice): the node drawer's controller (Rd.view.meshes.vcMeshNode)
 * on the AP endpoints of cApProfiles, plus the group, the SSID overrides, the WPA-Enterprise
 * client and the WAN bridge.
 */
Ext.define('Rd.view.aps.vcApDevice', {
    extend  : 'Rd.view.meshes.vcMeshNode',
    alias   : 'controller.vcApDevice',

    requires: [
        'Rd.view.meshes.vcMeshNode',
        'Rd.view.meshes.vcMeshGeneral'
    ],

    DEFAULTS: {
        name: '', description: '', mac: '', hardware: null, internet_connection: 'auto_detect', vlan_admin: null,
        chk_no_controller: false, controller_reboot_time: 600, enable_schedules: false, schedule_id: null,
        enable_alerts: true, enable_overviews: true, static_entries: [], passpoint_uplink_id: null,
        wbw_encryption: 'psk2', wifi_static_encryption: 'psk2', wifi_pppoe_encryption: 'psk2', qmi_auth: 'none',
        wbw_wan_bridge: 0, wifi_static_wan_bridge: 0, wifi_pppoe_wan_bridge: 0, wifi_ent_wan_bridge: 0, qmi_wan_bridge: 0
    },

    /** The cApProfiles calls under the names the node drawer uses. */
    api: function () {
        var P = Rd.getApplication().getController('cApProfiles');
        return {
            nodeLists   : function (id) { return P.apLists(id); },
            node        : function (id) { return P.ap(id); },
            nodes       : function (id) { return P.aps(id); },
            modelRadios : function (model, id) { return P.modelRadios(model, id); },
            saveNode    : function (d) { return P.saveAp(d); },
            apOverride  : function (apId, entryId) { return P.apOverride(apId, entryId); }
        };
    },

    start: function (profileId, apId, onSaved, preset) {
        this.pending = {};
        this.network = null;
        this.lookup('overrides').removeAll(true, true);
        this.callParent([profileId, apId, onSaved, preset]);
        var sc = this.lookup('form').getScrollable();
        if (sc) { sc.scrollTo(0, 0); }
        this.lookup('saveBtn').setText(apId ? 'Save' : 'Add access point');
    },

    renderHead: function (title, sub, photo) {
        var U = Rd.util.Ui;
        this.lookup('head').setHtml('<div class="row">' + (photo ?
            '<div class="rd-nodepic lg"><img src="' + Rd.view.meshes.pnlMeshNodes.photo(photo) + '" alt="" onerror="this.style.visibility=\'hidden\'"></div>' :
            '<div class="rd-avatar lg">' + U.icon('ap') + '</div>') + '<div class="who"><h3>' + U.esc(title === 'Node' ? 'Access point' : title === 'New node' ? 'New access point' : title) + '</h3>' +
            (sub ? '<div class="s">' + U.esc(sub) + '</div>' : '') + '</div>' +
            '<button class="rd-iconbtn-raw close" aria-label="Close" onclick="Rd.view.aps.pnlApDevice.hideIfOpen()"><i class="x-fa fa-times"></i></button></div>');
    },

    setLists: function (l) {
        var me = this, U = Rd.util.Ui;
        me.callParent([l]);
        me.field('passpoint_uplink_id').setOptions(l.passpoint.map(function (i) { return { text: i.name, value: i.id }; }));
        Ext.Object.getKeys(Rd.view.aps.pnlApDevice.BRIDGES).forEach(function (p) {
            me.field(p + '_wan_bridge').setOptions(l.exits.map(function (x) {
                var to = (x.connects_with || []).map(function (c) { return c.name; }).join(', ');
                return { text: x.id === 0 || x.id === '0' ? 'Nothing (no bridge)' : Ext.String.capitalize(String(x.type || '').replace(/_/g, ' ')) + (to ? ' · ' + to : ''), value: parseInt(x.id, 10) };
            }));
        });
    },

    fill: function (d, radios) {
        var me = this, hw, U = Rd.util.Ui;
        ['passpoint_uplink_id'].concat(Ext.Object.getKeys(Rd.view.aps.pnlApDevice.BRIDGES).map(function (p) { return p + '_wan_bridge'; })).forEach(function (k) {
            if (d[k] !== undefined && d[k] !== null && d[k] !== '') { d[k] = parseInt(d[k], 10); } else if (/_wan_bridge$/.test(k)) { d[k] = 0; }
        });
        me.callParent([d, radios]);
        me.renderGroup(Rd.view.meshes.vcMeshGeneral.groupText(d.tag_path));
        hw = me.model(d.hardware);
        me.renderHead(me.nodeId ? d.name : 'New access point', me.nodeId ? (hw ? hw.name : d.hardware) + (d.lan_ip ? ' · ' + d.lan_ip : '') :
            (me.preset && me.preset.rdSub) || 'Add an access point by its MAC address', hw && hw.photo_file_name);
    },

    renderGroup: function (text, changed) {
        var U = Rd.util.Ui;
        this.lookup('group').setHtml('<div class="lbl">Group</div><div class="v">' + (text ? U.esc(text) : '<span class="rd-muted">Not in a group</span>') +
            (changed ? ' <span class="rd-tag">Changed</span>' : '') + '</div>');
    },

    onPickGroup: function () {
        var me = this;
        Rd.view.meshes.pnlMeshGroupPick.pick(me.network ? me.network.id : ((me.loaded && me.loaded.network_id) || ''), function (n) {
            me.network = n;
            me.renderGroup(Rd.util.Session.cloudName + ' › ' + n.site + ' › ' + n.name, true);
            me.onFieldChange();
        });
    },

    setRadios: function (r) {
        var me = this, count = r ? r.radio_count || 0 : 0, k, f, v, opts = [];
        me.callParent([r]);
        me.lookup('radiosHint').setHtml(!r ? 'Pick the model first: its radios show here.' : !count ? 'This model has no radios.' :
            'Each radio broadcasts the SSIDs of the profile that use its band.');
        for (k = 0; k < count; k++) { opts.push({ text: me.radioName(k), value: 'radio' + k }); }
        f = me.field('wifi_ent_device');
        v = f.getValue() || (me.loaded && me.loaded.wifi_ent_device);
        f.setOptions(opts);
        f.setValue(v && opts.some(function (o) { return o.value === v; }) ? v : opts.length ? opts[0].value : null);
    },

    // ------------------------------------------------------------ SSIDs and their overrides

    renderEntries: function () {
        var me = this, U = Rd.util.Ui, list = me.lists ? me.lists.entries : [];
        me.lookup('entries').setHtml('<div class="rd-hint">SSIDs set to "Apply to all" are always on. Pick the others this access point broadcasts too; each can get its own SSID name, key or VLAN here.</div>' +
            (list.length ? list.map(function (e) {
                var on = me.picked.indexOf(e.id) !== -1;
                return '<span class="rd-pick' + (on ? ' on' : '') + '" data-v="' + e.id + '" tabindex="0" role="checkbox" aria-checked="' + on + '">' +
                    '<i class="x-fa ' + (on ? 'fa-check' : 'fa-plus') + '"></i>' + U.esc(e.name) + '</span>';
            }).join('') : '<div class="rd-hint">Every SSID of this profile is on all its access points.</div>'));
        me.renderOverrides();
    },

    /** One card per picked SSID, with the AP's override of it (loaded once per SSID). */
    renderOverrides: function () {
        var me = this, box = me.lookup('overrides'), want = me.picked.slice();
        box.items.each(function (c) {
            if (want.indexOf(c.rdEntry) === -1) { Ext.defer(function () { box.remove(c, true); me.sync(); }, 1); }
        });
        want.forEach(function (id) {
            if (box.child('#ovr_' + id) || me.overridePending(id)) { return; }
            me.pending = me.pending || {};
            me.pending[id] = true;
            me.api().apOverride(me.nodeId, id).then(function (d) {
                delete me.pending[id];
                if (me.destroyed || me.picked.indexOf(id) === -1 || box.child('#ovr_' + id)) { return; }
                me.addOverride(id, d);
            }, function () {
                delete me.pending[id];
            });
        });
    },

    overridePending: function (id) {
        return !!(this.pending && this.pending[id]);
    },

    addOverride: function (id, d) {
        var me = this, T = Rd.view.meshes.pnlMeshEntry.toggle, F = { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false, autoComplete: false },
            p = 'ent_override_' + id + '_', was = me.filling, c, order, at;
        me.filling = true;
        // In the order of the SSID list, whichever answered first
        order = (me.lists ? me.lists.entries : []).map(function (e) { return e.id; });
        at = 0;
        me.lookup('overrides').items.each(function (x) { if (order.indexOf(x.rdEntry) < order.indexOf(id)) { at++; } });
        c = me.lookup('overrides').insert(at, {
            xtype   : 'container',
            itemId  : 'ovr_' + id,
            rdEntry : id,
            cls     : 'rd-entbox',
            margin  : '10 0 0 0',
            layout  : 'auto',
            items: [T(p + 'check', 'Own settings for ' + Ext.String.htmlEncode(d.entry_name || 'SSID ' + id), 'Broadcast this SSID with its own name' + (d.show_key ? ', key' : '') + (d.show_vlan ? ', VLAN' : '') + ' on this access point'), {
                xtype   : 'container',
                itemId  : 'fields',
                cls     : 'rd-form2',
                layout  : 'auto',
                margin  : '12 0 0 0',
                hidden  : true,
                defaults: F,
                items   : [
                    { xtype: 'textfield', name: p + 'ssid', label: 'SSID', required: true, requiredMessage: 'Enter the SSID', maxLength: 32 },
                    d.show_key ? { xtype: 'passwordfield', name: p + 'key', label: 'Key', cls: 'rd-field rd-mono', revealable: true, required: true, requiredMessage: 'Enter the key',
                        validators: function (v) { return String(v || '').length >= 8 ? true : 'At least 8 characters'; } } : { xtype: 'component' },
                    d.show_vlan ? { xtype: 'numberfield', name: p + 'vlan', label: 'VLAN', minValue: 1, maxValue: 4094, decimals: 0, required: true, requiredMessage: 'Enter 1 to 4094' } : null
                ].filter(Boolean)
            }]
        });
        c.down('field[name=' + p + 'check]').setValue(!!d.check);
        c.down('field[name=' + p + 'ssid]').setValue(d.ssid || '');
        if (d.show_key) { c.down('field[name=' + p + 'key]').setValue(d.key || ''); }
        if (d.show_vlan) { c.down('field[name=' + p + 'vlan]').setValue(d.vlan ? parseInt(d.vlan, 10) : null); }
        me.sync();
        me.filling = was;
    },

    // ------------------------------------------------------------ Showing what applies

    doSync: function () {
        var me = this, link = me.field('internet_connection').getValue();
        me.callParent();
        me.box('wifi_entBox', link === 'wifi_ent');
        if (link === 'wifi_ent') { me.lookup('wifi_ent_device').setHidden(!me.radios || (me.radios.radio_count || 0) < 2); }
        me.lookup('linkHint').setHtml({
            auto_detect : 'The access point gets online on its WAN port.',
            wifi        : 'The access point joins another Wi-Fi network on one of its radios to get online.',
            wifi_ent    : 'The access point joins a WPA-Enterprise (Passpoint) network with the credentials of the uplink.',
            qmi         : 'The access point gets online over its LTE modem.',
            mwan        : 'The access point uses the links and failover order of a multi-WAN profile.'
        }[link] || '');
        me.lookup('overrides').items.each(function (c) {
            var on = c.down('togglefield').getValue(), f = c.down('#fields');
            f.setHidden(!on);
            f.query('field').forEach(function (x) { me.enable(x, on); });
        });
        // The node drawer's MAC check looks among the profile's access points
        if (me.lookup('macHint').getHtml()) {
            me.lookup('macHint').setHtml(me.lookup('macHint').getHtml().replace(' in this mesh ', ' in this profile '));
        }
    },

    // ------------------------------------------------------------ Saving

    values: function () {
        var me = this, out = me.callParent();
        out.ap_profile_id = me.meshId;
        delete out.mesh_id;
        // An override goes only when its switch is on (the backend takes any _check as on)
        Ext.Object.getKeys(out).forEach(function (k) {
            var m = /^ent_override_(\d+)_check$/.exec(k);
            if (!m) { return; }
            if (out[k] && me.picked.indexOf(parseInt(m[1], 10)) !== -1) {
                out[k] = 'on';
            } else {
                delete out[k];
                ['ssid', 'key', 'vlan'].forEach(function (x) { delete out['ent_override_' + m[1] + '_' + x]; });
            }
        });
        if (me.network) { out.network_id = me.network.id; }
        if (out.internet_connection !== 'wifi_ent') { delete out.passpoint_uplink_id; }
        return out;
    },

    onSave: function () {
        if (this.pending && Ext.Object.getSize(this.pending)) {
            Rd.util.Ui.toast('Still loading the SSID settings: try again in a moment');
            return;
        }
        this.callParent();
    }
});
