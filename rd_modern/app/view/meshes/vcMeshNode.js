/** Node drawer (Rd.view.meshes.pnlMeshNode). */
Ext.define('Rd.view.meshes.vcMeshNode', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcMeshNode',

    control: {
        'field': { change: 'onFieldChange' }
    },

    /** A new node starts as Classic's add window does. */
    DEFAULTS: {
        name: '', description: '', mac: '', hardware: null, internet_connection: 'auto_detect', vlan_admin: null,
        chk_no_controller: false, controller_reboot_time: 600, enable_schedules: false, schedule_id: null,
        enable_alerts: true, enable_overviews: true, static_entries: [],
        wbw_encryption: 'psk2', wifi_static_encryption: 'psk2', wifi_pppoe_encryption: 'psk2', qmi_auth: 'none'
    },

    /** Radio values the backend keeps as strings. */
    RADIO_STR: ['channel_two', 'channel_five', 'width', 'cell_density'],
    /** Radio switches the backend keeps as 'on' (left out when off). */
    RADIO_ON: ['mesh', 'ap', 'noscan', 'include_beacon_int', 'include_distance'],

    init: function () {
        var me = this;
        me.keyHandler = function (e) {
            if (e.key === 'Escape' && !me.getView().getHidden() && !(Ext.Msg && Ext.Msg.isVisible && Ext.Msg.isVisible())) {
                me.onCancel();
            }
        };
        document.addEventListener('keydown', me.keyHandler);
        me.lookup('entries').on('painted', function (c) {
            c.el.on('click', function (e) { me.onPick(e); });
            c.el.on('keydown', function (e) {
                if (e.getKey() === e.ENTER || e.getKey() === e.SPACE) { e.preventDefault(); me.onPick(e); }
            });
        }, me, { single: true });
        me.lookup('hardware').on('select', me.onModel, me);
    },

    destroy: function () {
        document.removeEventListener('keydown', this.keyHandler);
        this.callParent();
    },

    api: function () {
        return Rd.getApplication().getController('cMeshes');
    },

    field: function (name) {
        return this.lookup('form').down('field[name=' + name + ']');
    },

    start: function (meshId, nodeId, onSaved, preset) {
        var me = this, view = me.getView(), api = me.api();
        me.meshId = meshId;
        me.nodeId = nodeId;
        me.onSaved = onSaved;
        me.loaded = null;
        me.radios = null;
        me.lookup('discard').hide();
        me.setDirty(false);
        me.preset = nodeId ? null : preset || null;
        me.renderHead(nodeId ? 'Node' : 'New node', me.preset && me.preset.rdSub);
        me.lookup('saveBtn').setText(nodeId ? 'Save' : 'Add node');
        me.lookup('saveBtn').disable();
        view.show();
        view.setMasked({ xtype: 'loadmask', message: 'Loading…' });
        Ext.Promise.all([
            api.nodeLists(meshId),
            nodeId ? api.node(nodeId) : Ext.Promise.resolve(null),
            api.nodes(meshId)
        ]).then(function (r) {
            var d = r[1];
            if (me.destroyed || me.nodeId !== nodeId) { return; }
            me.setLists(r[0]);
            me.others = r[2].filter(function (n) { return n.id !== nodeId; });
            return (d ? api.modelRadios(d.hardware, nodeId) : Ext.Promise.resolve(null)).then(function (radios) {
                if (me.destroyed || me.nodeId !== nodeId) { return; }
                view.setMasked(false);
                me.fill(d ? Ext.apply({}, d) : Ext.apply({}, me.preset, me.DEFAULTS), radios);
                me.lookup('saveBtn').enable();
                if (!nodeId) {
                    Ext.defer(function () { var f = me.field('name'); if (f && !f.destroyed) { f.focus(); } }, 300);
                }
            });
        }).then(null, function (err) {
            if (me.destroyed) { return; }
            view.setMasked(false);
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load the node'));
            me.close();
        });
    },

    renderHead: function (title, sub, photo) {
        var U = Rd.util.Ui;
        this.lookup('head').setHtml('<div class="row">' + (photo ?
            '<div class="rd-nodepic lg"><img src="' + Rd.view.meshes.pnlMeshNodes.photo(photo) + '" alt="" onerror="this.style.visibility=\'hidden\'"></div>' :
            '<div class="rd-avatar lg"><i class="x-fa fa-sitemap"></i></div>') + '<div class="who"><h3>' + U.esc(title) + '</h3>' +
            (sub ? '<div class="s">' + U.esc(sub) + '</div>' : '') + '</div>' +
            '<button class="rd-iconbtn-raw close" aria-label="Close" onclick="Rd.view.meshes.pnlMeshNode.hideIfOpen()"><i class="x-fa fa-times"></i></button></div>');
    },

    setLists: function (l) {
        var me = this, opts = function (list) { return list.map(function (i) { return { text: i.name, value: i.id }; }); };
        me.lists = l;
        me.lookup('hardware').getStore().setData(l.hardwares.map(function (h) {
            return { id: h.id, name: h.name, radios: h.radios, photo_file_name: h.photo_file_name || 'hardware.png' };
        }));
        me.field('multi_wan_profile_id').setOptions(opts(l.mwan));
        me.field('schedule_id').setOptions(opts(l.schedules));
    },

    model: function (id) {
        return Ext.Array.findBy(this.lists ? this.lists.hardwares : [], function (h) { return h.id === id; });
    },

    fill: function (d, radios) {
        var me = this, hw;
        me.loaded = d;
        me.filling = true;
        me.picked = (d.static_entries || []).slice();
        me.lookup('form').getFields(false).forEach(function (f) {
            var n = f.getName && f.getName(), v;
            if (!n || /^radio\d/.test(n)) { return; }
            v = d[n];
            if (f.isXType('togglefield')) {
                f.setValue(v === true || v === 1 || v === '1' || v === 'on');
            } else if (n === 'schedule_id' || n === 'multi_wan_profile_id') {
                f.setValue(v ? parseInt(v, 10) : null);
            } else if (v !== undefined) {
                f.setValue(v === null ? null : v);
            } else if (f.isXType('textfield') && !f.isXType('numberfield') && !f.isXType('selectfield')) {
                f.setValue('');
            }
            if (f.setError) { f.setError(null); }
        });
        me.setRadios(radios);
        me.renderEntries();
        me.sync();
        hw = me.model(d.hardware);
        me.renderHead(me.nodeId ? d.name : 'New node', me.nodeId ? (hw ? hw.name : d.hardware) + (d.ip ? ' · ' + d.ip : '') : (me.preset && me.preset.rdSub) || 'Add a node by its MAC address', hw && hw.photo_file_name);
        me.filling = false;
        me.setDirty(false);
    },

    /** Fill the radio cards from radio_count and radioN_* (a node's own, or a model's defaults). */
    setRadios: function (r) {
        var me = this, P = Rd.view.meshes.pnlMeshNode, count = r ? r.radio_count || 0 : 0, i, k, f, v, was = me.filling;
        me.filling = true;
        me.radios = r;
        for (i = 0; i < P.RADIOS; i++) { me.lookup('radio' + i + '_width').rdWidths = null; me.lookup('radio' + i + '_width').setValue(null); }
        for (i = 0; i < P.RADIOS; i++) {
            me.lookup('radio' + i).setHidden(i >= count);
            if (i >= count) { continue; }
            me.lookup('radio' + i + '_enabled').setValue(!(r['radio' + i + '_disabled'] === true || r['radio' + i + '_disabled'] === 'true'));
            me.lookup('radio' + i).query('field').forEach(function (f) {
                var n = f.getName(), key = n.replace(/^radio\d+_/, '');
                if (key === 'enabled') { return; }
                v = r[n];
                if (me.RADIO_ON.indexOf(key) !== -1) {
                    f.setValue(v === true || v === 'on' || v === 1 || v === '1' || v === 'true');
                } else if (me.RADIO_STR.indexOf(key) !== -1) {
                    f.setValue(v === undefined || v === null || v === '' ? (key === 'channel_two' || key === 'channel_five' ? 'auto' : key === 'cell_density' ? '0' : null) : String(v));
                } else if (key === 'ht_capab') {
                    f.setValue(Ext.isArray(v) ? v.join('\n') : v || '');
                } else if (key === 'txpower') {
                    f.setValue(v === undefined || v === '' ? 20 : parseInt(v, 10));
                } else if (key === 'beacon_int') {
                    f.setValue(v ? parseInt(v, 10) : 100);
                } else if (key === 'distance') {
                    f.setValue(v ? parseInt(v, 10) : 300);
                }
                if (f.setError) { f.setError(null); }
            });
            me.lookup('radio' + i + 'Adv').setHidden(true);
            me.lookup('radio' + i + 'More').setIconCls('x-fa fa-chevron-down');
        }
        me.filling = was;
        me.lookup('radiosTitle').setHidden(false);
        me.lookup('radiosHint').setHtml(!r ? 'Pick the model first: its radios show here.' : !count ? 'This model has no radios: it can only join the mesh by cable.' :
            'Each radio can link to the other nodes (mesh), serve clients (access point), or both. A mesh radio uses the channel set in Node settings.');
        // Radios the internet connection can use
        ['wbw_device', 'wifi_static_device', 'wifi_pppoe_device'].forEach(function (n) {
            var opts = [];
            for (k = 0; k < count; k++) { opts.push({ text: me.radioName(k), value: 'radio' + k }); }
            f = me.field(n);
            v = f.getValue() || (me.loaded && me.loaded[n]);
            f.setOptions(opts);
            f.setValue(v && opts.some(function (o) { return o.value === v; }) ? v : opts.length ? opts[0].value : null);
        });
    },

    radioName: function (i) {
        var r = this.radios || {}, band = r['radio' + i + '_band'];
        return 'Radio ' + i + (band === '2g' ? ' (2.4 GHz)' : band === '5g' ? ' (5 GHz)' : band === '6g' ? ' (6 GHz)' : '');
    },

    onModel: function () {
        var me = this, id = me.lookup('hardware').getValue();
        if (!id || me.filling) { return; }
        me.getView().setMasked({ xtype: 'loadmask', message: 'Loading the radios…' });
        // The node's own radio settings when it keeps its model, else the new model's defaults
        me.api().modelRadios(id, me.nodeId && me.loaded && me.loaded.hardware === id ? me.nodeId : null).then(function (r) {
            if (me.destroyed) { return; }
            me.getView().setMasked(false);
            me.setRadios(r);
            me.sync();
            me.setDirty(true);
        }, function (err) {
            if (me.destroyed) { return; }
            me.getView().setMasked(false);
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load the radios of this model'));
        });
    },

    renderEntries: function () {
        var me = this, U = Rd.util.Ui, list = me.lists ? me.lists.entries : [];
        me.lookup('entries').setHtml('<div class="rd-hint">SSIDs set to "On all nodes" are always on. Pick the others this node broadcasts too.</div>' +
            (list.length ? list.map(function (e) {
                var on = me.picked.indexOf(e.id) !== -1;
                return '<span class="rd-pick' + (on ? ' on' : '') + '" data-v="' + e.id + '" tabindex="0" role="checkbox" aria-checked="' + on + '">' +
                    '<i class="x-fa ' + (on ? 'fa-check' : 'fa-plus') + '"></i>' + U.esc(e.name) + '</span>';
            }).join('') : '<div class="rd-hint">Every SSID of this mesh is on all nodes.</div>'));
    },

    onPick: function (e) {
        var me = this, t = e.getTarget('[data-v]'), v;
        if (!t) { return; }
        v = parseInt(t.getAttribute('data-v'), 10);
        if (me.picked.indexOf(v) === -1) { me.picked.push(v); } else { Ext.Array.remove(me.picked, v); }
        me.renderEntries();
        me.onFieldChange();
        me.lookup('entries').el.down('[data-v="' + v + '"]').focus();
    },

    onMore: function (btn) {
        var adv = this.lookup('radio' + btn.radio + 'Adv'), open = adv.getHidden();
        adv.setHidden(!open);
        btn.setIconCls('x-fa fa-chevron-' + (open ? 'up' : 'down'));
        btn.setText(open ? 'Fewer radio settings' : 'More radio settings');
        this.sync();
    },

    onFieldChange: function () {
        if (this.filling || !this.loaded) { return; }
        this.sync();
        this.setDirty(true);
    },

    sync: function () {
        if (this.syncing) { return; }
        this.syncing = true;
        try { this.doSync(); } finally { this.syncing = false; }
    },

    doSync: function () {
        var me = this, link = me.field('internet_connection').getValue(), on = function (n) { var f = me.field(n); return f && f.getValue(); },
            mac = Rd.view.meshes.pnlMeshNodes.mac(me.field('mac').getValue()), twin, i;
        ['wan_static', 'wan_pppoe', 'wifi', 'wifi_static', 'wifi_pppoe', 'qmi', 'mwan'].forEach(function (k) { me.box(k + 'Box', link === k); });
        ['wbw', 'wifi_static', 'wifi_pppoe'].forEach(function (p) {
            var box = p === 'wbw' ? 'wifi' : p;
            if (link === box) { me.show(me.lookup(p + '_key'), me.lookup(p + '_encryption').getValue() !== 'none'); }
            me.lookup(p + '_device').setHidden(!me.radios || (me.radios.radio_count || 0) < 2);
        });
        if (link === 'qmi') {
            me.show(me.lookup('qmi_username'), me.lookup('qmi_auth').getValue() !== 'none');
            me.show(me.lookup('qmi_password'), me.lookup('qmi_auth').getValue() !== 'none');
        }
        me.lookup('linkHint').setHtml({
            auto_detect : 'The node uses its WAN port if it gets an address there, and otherwise goes out over the mesh.',
            wifi        : 'The node joins another Wi-Fi network on one of its radios to get online.',
            qmi         : 'The node gets online over its LTE modem.',
            mwan        : 'The node uses the links and failover order of a multi-WAN profile.'
        }[link] || '');
        me.box('rebootBox', on('chk_no_controller'));
        me.box('scheduleBox', on('enable_schedules'));
        for (i = 0; i < Rd.view.meshes.pnlMeshNode.RADIOS; i++) { me.syncRadio(i); }
        twin = mac && Ext.Array.findBy(me.others || [], function (n) { return Rd.view.meshes.pnlMeshNodes.mac(n.mac) === mac; });
        me.lookup('macHint').setHtml(twin ? '<span class="rd-err"><i class="x-fa fa-exclamation-triangle"></i> ' + Rd.util.Ui.esc(twin.name) + ' in this mesh has this MAC address already.</span>' : '');
    },

    /**
     * Channel only for a radio that does not mesh (a mesh radio uses Node settings), widths by band
     * and mode. A radio that is off keeps its settings: they are hidden, not dropped.
     */
    syncRadio: function (i) {
        var me = this, r = 'radio' + i, d = me.radios || {}, card = me.lookup(r), band = d[r + '_band'], mode = d[r + '_mode'],
            enabled = me.lookup(r + '_enabled').getValue(), mesh = me.field(r + '_mesh').getValue(), widths = ['20'], w = me.lookup(r + '_width'), v,
            two = me.lookup(r + '_channel_two'), five = me.lookup(r + '_channel_five'),
            labels = { '2g': '2.4 GHz', '5g': '5 GHz', '6g': '6 GHz' }, modes = { g: '802.11g', n: '802.11n (Wi-Fi 4)', a: '802.11a', ac: '802.11ac (Wi-Fi 5)', ax: '802.11ax (Wi-Fi 6)', be: '802.11be (Wi-Fi 7)' },
            pair = function (ref, name) {
                var on = me.field(name).getValue(), box = me.lookup(ref);
                box.setHidden(!on);
                box.query('field').forEach(function (f) { me.enable(f, on); });
            };
        if (card.getHidden()) { return; }
        me.lookup(r + 'Head').setHtml('<div class="t">Radio ' + i + ' · ' + (labels[band] || band || '') + '</div><div class="s">' + (modes[mode] || mode || '') + (enabled ? '' : ' · off') + '</div>');
        me.lookup(r + 'Body').setHidden(!enabled);
        two.setHidden(mesh || band !== '2g');
        me.enable(two, !mesh && band === '2g');
        five.setHidden(mesh || band === '2g');
        me.enable(five, !mesh && band !== '2g');
        me.lookup(r + 'ChanHint').setHtml(mesh ? 'This radio meshes: it uses the ' + (band === '2g' ? '2.4' : '5') + ' GHz channel of Node settings.' : '');
        if (mode !== 'g' && mode !== 'a') { widths.push('40'); }
        if (band !== '2g' && (mode === 'ac' || mode === 'ax' || mode === 'be')) { widths.push('80'); }
        if (band !== '2g' && (mode === 'ax' || mode === 'be')) { widths.push('160'); }
        if (!w.rdWidths || w.rdWidths.join() !== widths.join()) {
            v = w.getValue() || (d[r + '_width'] !== undefined && d[r + '_width'] !== null ? String(d[r + '_width']) : null);
            w.rdWidths = widths;
            w.setOptions(widths.map(function (x) { return { text: x + ' MHz', value: x }; }));
            w.setValue(widths.indexOf(v) !== -1 ? v : band === '2g' ? '20' : widths[widths.length - 1]);
        }
        w.setHidden(widths.length < 2);
        pair(r + 'BeaconBox', r + '_include_beacon_int');
        pair(r + 'DistBox', r + '_include_distance');
    },

    toggleFields: function (c, on) {
        var me = this;
        c.query('field').forEach(function (f) {
            if (on && f.up('[hidden=true]')) { return; }
            me.enable(f, on);
        });
    },

    box: function (ref, on) {
        var c = this.lookup(ref), me = this;
        c.setHidden(!on);
        c.query('field').forEach(function (f) { me.enable(f, on && !f.getHidden() && !f.up('[hidden=true]')); });
    },

    show: function (f, on) {
        f.setHidden(!on);
        this.enable(f, on && !f.up('[hidden=true]'));
    },

    enable: function (f, on) {
        if (f.getDisabled() === !on) { return; }
        f.setDisabled(!on);
        if (on && f.setError) { f.setError(null); }
    },

    setDirty: function (on) {
        this.dirty = on;
        this.lookup('dirtyFlag').setHidden(!on);
    },

    validate: function () {
        var me = this, U = Rd.util.Ui, bad = null;
        me.lookup('form').getFields(false).forEach(function (f) {
            if (bad || f.getDisabled() || f.getHidden() || f.up('[hidden=true]') || !f.validate) { return; }
            if (!f.validate()) { bad = f; }
        });
        if (bad) {
            bad.focus();
            U.toast(bad.getError ? String([].concat(bad.getError() || 'Check the highlighted field')[0]) : 'Check the highlighted field');
            return false;
        }
        return true;
    },

    values: function () {
        var me = this, P = Rd.view.meshes.pnlMeshNode, out = { mesh_id: me.meshId }, count = me.radios ? me.radios.radio_count || 0 : 0, i;
        me.lookup('form').getFields(false).forEach(function (f) {
            var n = f.getName && f.getName(), v, key;
            if (!n || /_enabled$/.test(n)) { return; }
            if (/^radio\d/.test(n)) {
                if (parseInt(n.substr(5), 10) >= count) { return; }
                key = n.replace(/^radio\d+_/, '');
                if (f.getDisabled()) { return; }
                v = f.getValue();
                if (me.RADIO_ON.indexOf(key) !== -1) {
                    if (v) { out[n] = 'on'; }
                } else if (v !== null && v !== undefined) {
                    out[n] = typeof v === 'number' ? String(v) : v;
                }
                return;
            }
            if (f.getDisabled() || f.up('[hidden=true]')) { return; }
            v = f.getValue();
            out[n] = typeof v === 'string' && !/password|_key$/.test(n) ? v.trim() : v;
        });
        out.mac = Rd.view.meshes.pnlMeshNodes.mac(out.mac);
        out.static_entries = me.picked.slice();
        if (out.vlan_admin === null || out.vlan_admin === undefined) { out.vlan_admin = ''; }
        for (i = 0; i < count; i++) {
            out['radio' + i + '_disabled'] = me.lookup('radio' + i + '_enabled').getValue() ? 'false' : 'true';
            out['radio' + i + '_band'] = me.radios['radio' + i + '_band'];
            out['radio' + i + '_mode'] = me.radios['radio' + i + '_mode'];
        }
        if (me.nodeId) { out.id = me.nodeId; }
        return out;
    },

    onSave: function () {
        var me = this, U = Rd.util.Ui, view = me.getView(), v;
        if (!me.loaded || !me.validate()) { return; }
        if (!me.radios) {
            U.toast('Pick the model of the node');
            return;
        }
        v = me.values();
        view.setMasked({ xtype: 'loadmask', message: 'Saving…' });
        me.api().saveNode(v).then(function () {
            if (me.destroyed) { return; }
            view.setMasked(false);
            U.toast(me.nodeId ? 'Saved ' + v.name + '. It gets the change the next time it fetches its settings.' : 'Added ' + v.name);
            me.setDirty(false);
            me.close();
            if (me.onSaved) { me.onSaved(); }
        }, function (err) {
            if (me.destroyed) { return; }
            view.setMasked(false);
            U.markErrors(me.lookup('form'), err);
            U.toast(err && err.errors && Ext.Object.getSize(err.errors) ?
                'Could not save: ' + String(Ext.Object.getValues(err.errors)[0]).trim() : U.errorText(err, 'Could not save the node'));
        });
    },

    onCancel: function () {
        if (this.dirty) {
            this.lookup('discard').show();
            return;
        }
        this.close();
    },

    onKeepEditing: function () {
        this.lookup('discard').hide();
    },

    onDiscard: function () {
        this.setDirty(false);
        this.close();
    },

    close: function () {
        this.lookup('discard').hide();
        this.getView().setMasked(false);
        this.getView().hide();
    }
});
