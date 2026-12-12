/** Exit point drawer (Rd.view.meshes.pnlMeshExit). */
Ext.define('Rd.view.meshes.vcMeshExit', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcMeshExit',

    control: {
        'field': { change: 'onFieldChange' }
    },

    /** A new exit point starts as Classic's add window does. */
    DEFAULTS: {
        name: '', vlan: null, auto_detect: true, collect_network_stats: false, apply_firewall_profile: false, apply_sqm_profile: false,
        proto: 'dhcp', ipaddr: '', netmask: '', gateway: '', dns_1: '', dns_2: '',
        nat_config: 'auto', nat_ipaddr: '10.222.100.1', nat_netmask: '255.255.255.0', nat_pool_start: 100, nat_pool_limit: 200,
        nat_leasetime: 12, nat_dns_1: '', nat_dns_2: '', nat_ignore: false,
        auto_dynamic_client: true, auto_login_page: false, radius_nasid: '', mesh_exit_upstream_id: 0,
        swap_octets: false, mac_auth: false, softflowd_enabled: false, dns_manual: false, dns1: '', dns2: '',
        uamanydns: false, dnsparanoia: false, proxy_enable: false, walled_garden: '', coova_optional: ''
    },

    init: function () {
        var me = this;
        me.keyHandler = function (e) {
            if (e.key === 'Escape' && !me.getView().getHidden() && !(Ext.Msg && Ext.Msg.isVisible && Ext.Msg.isVisible())) {
                me.onCancel();
            }
        };
        document.addEventListener('keydown', me.keyHandler);
        ['types', 'serves', 'realms'].forEach(function (ref) {
            me.lookup(ref).on('painted', function (c) {
                c.el.on('click', function (e) { me.onPick(ref, e); });
                c.el.on('keydown', function (e) {
                    if (e.getKey() === e.ENTER || e.getKey() === e.SPACE) { e.preventDefault(); me.onPick(ref, e); }
                });
            }, me, { single: true });
        });
    },

    destroy: function () {
        document.removeEventListener('keydown', this.keyHandler);
        this.callParent();
    },

    api: function () {
        return Rd.getApplication().getController('cMeshes');
    },

    /** What subclasses for other pages (an AP profile's exit points) change. */
    ID_PARAM: 'mesh_id',
    UPSTREAM: 'mesh_exit_upstream_id',
    OF_TEXT : 'Exit point of this mesh',

    field: function (name) {
        return this.lookup('form').down('field[name=' + name + ']');
    },

    start: function (meshId, exitId, onSaved) {
        var me = this, view = me.getView(), api = me.api();
        me.meshId = meshId;
        me.exitId = exitId;
        me.onSaved = onSaved;
        me.loaded = null;
        me.type = null;
        me.lookup('discard').hide();
        me.setDirty(false);
        me.renderHead(exitId ? 'Exit point' : 'New exit point');
        me.lookup('saveBtn').setText(exitId ? 'Save' : 'Add exit point');
        me.lookup('saveBtn').disable();
        view.show();
        view.setMasked({ xtype: 'loadmask', message: 'Loading…' });
        Ext.Promise.all([
            api.exitLists(),
            api.exitEntryPoints(meshId, exitId),
            api.exitUpstreams(meshId),
            exitId ? api.exit(exitId) : api.exitDefaults()
        ]).then(function (r) {
            var d;
            if (me.destroyed || me.exitId !== exitId) { return; }
            view.setMasked(false);
            me.lists = r[0];
            me.entries = r[1];
            me.setLists(r[0], r[2]);
            if (exitId) {
                d = Ext.apply({}, r[3]);
                d.nat_config = d.nat_config || 'auto';
            } else {
                d = Ext.apply({}, me.DEFAULTS);
                ['radius_1', 'radius_2', 'radius_secret', 'uam_url', 'uam_secret', 'coova_optional'].forEach(function (k) {
                    if (r[3][k] !== undefined) { d[k] = r[3][k]; }
                });
                d.swap_octets = r[3].swap_octet === '1' || r[3].swap_octet === 1;
                d.mac_auth = r[3].mac_auth === '1' || r[3].mac_auth === 1;
                d.entry_points = [];
                d.realm_ids = [];
            }
            me.fill(d);
            me.lookup('saveBtn').enable();
        }, function (err) {
            if (me.destroyed) { return; }
            view.setMasked(false);
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load the exit point'));
            me.close();
        });
    },

    renderHead: function (title, sub) {
        var me = this, U = Rd.util.Ui, t = this.type ? Rd.view.meshes.pnlMeshExits.type(this.type) : null;
        this.lookup('head').setHtml('<div class="row"><div class="rd-avatar lg"><i class="x-fa ' + (t ? t[2] : 'fa-sign-out-alt') + '"></i></div><div class="who"><h3>' + U.esc(title) + '</h3>' +
            (sub ? '<div class="s">' + U.esc(sub) + '</div>' : '') + '</div>' +
            '<button class="rd-iconbtn-raw close" data-act="close" aria-label="Close"><i class="x-fa fa-times"></i></button></div>');
        me.lookup('head').el.down('[data-act=close]').on('click', function () { me.close(); });
    },

    setLists: function (l, upstreams) {
        var me = this, opts = function (list) { return list.map(function (i) { return { text: i.name, value: i.id }; }); };
        me.field('firewall_profile_id').setOptions(opts(l.firewall));
        me.field('sqm_profile_id').setOptions(opts(l.sqm));
        me.field('openvpn_server_id').setOptions(opts(l.openvpn));
        me.field('accel_profile_id').setOptions(opts(l.accel));
        me.field('dynamic_detail_id').setOptions(opts(l.pages));
        me.field(me.UPSTREAM).setOptions(opts(upstreams));
        me.lookup('vpnHint').setHtml(l.openvpn.length ? '' : '<i class="x-fa fa-info-circle"></i> There is no OpenVPN server yet: add one under Other › OpenVPN servers.');
        me.lookup('pppoeHint').setHtml(l.accel.length ? '' : '<i class="x-fa fa-info-circle"></i> There is no PPPoE server profile yet: add one under Other › Accel-ppp.');
    },

    fill: function (d) {
        var me = this;
        me.loaded = d;
        me.filling = true;
        me.type = d.type || null;
        me.picked = { serves: (d.entry_points || []).slice(), realms: (d.realm_ids || []).slice() };
        me.lookup('form').getFields(false).forEach(function (f) {
            var n = f.getName && f.getName(), v;
            if (!n) { return; }
            v = d[n];
            if (f.isXType('togglefield')) {
                f.setValue(v === true || v === 1 || v === '1');
            } else if (f.isXType('selectfield')) {
                f.setValue(v === undefined || v === null || v === 0 && n !== me.UPSTREAM ? null : v);
            } else if (v !== undefined) {
                f.setValue(v === null ? null : v);
            }
            if (f.setError) { f.setError(null); }
        });
        me.lookup('proto').setValue(d.proto === 'static' ? 'static' : 'dhcp');
        me.lookup('natConfig').setValue(d.nat_config === 'manual' ? 'manual' : 'auto');
        me.renderTypes();
        me.renderPicks();
        me.sync();
        me.filling = false;
        me.setDirty(false);
    },

    renderTypes: function () {
        var me = this, U = Rd.util.Ui, P = Rd.view.meshes.pnlMeshExits, el = me.lookup('types');
        me.lookup('typeTitle').setHidden(!!me.exitId);
        if (me.exitId) {
            el.hide();
            return;
        }
        el.show();
        el.setHtml(P.TYPES.map(function (t) {
            var on = me.type === t[0];
            return '<div class="rd-exittype' + (on ? ' on' : '') + '" data-v="' + t[0] + '" tabindex="0" role="radio" aria-checked="' + on + '">' +
                '<i class="x-fa ' + t[2] + '"></i><div><div class="n">' + U.esc(t[1]) + '</div><div class="s">' + U.esc(t[3]) + '</div></div></div>';
        }).join(''));
    },

    /** The entry points this exit serves, and the realms of the dynamic client, as chips. */
    renderPicks: function () {
        var me = this, U = Rd.util.Ui, chips = function (list, picked, none) {
            if (!list.length) { return '<div class="rd-hint">' + none + '</div>'; }
            return list.map(function (i) {
                var on = picked.indexOf(i.id) !== -1;
                return '<span class="rd-pick' + (on ? ' on' : '') + '" data-v="' + i.id + '" tabindex="0" role="checkbox" aria-checked="' + on + '">' +
                    '<i class="x-fa ' + (on ? 'fa-check' : 'fa-plus') + '"></i>' + U.esc(i.name) + '</span>';
            }).join('');
        };
        me.lookup('serves').setHtml('<div class="rd-hint">The SSIDs (and the LAN ports of the nodes) whose clients go out here. One SSID goes out one exit.</div>' +
            chips(me.entries || [], me.picked.serves, 'Every entry point already goes out another exit point. Free one there first.'));
        me.lookup('realms').setHtml('<div class="rd-hint">Realms the dynamic client may use; none is every realm.</div>' +
            chips(me.lists ? me.lists.realms : [], me.picked.realms, 'No realms in this cloud.'));
    },

    onPick: function (ref, e) {
        var me = this, t = e.getTarget('[data-v]'), v, list;
        if (!t) { return; }
        v = t.getAttribute('data-v');
        if (ref === 'types') {
            if (me.type === v) { return; }
            me.type = v;
            me.renderTypes();
            me.sync();
            me.onFieldChange();
            me.lookup('types').el.down('[data-v=' + v + ']').focus();
            return;
        }
        v = parseInt(v, 10);
        list = me.picked[ref];
        if (list.indexOf(v) === -1) { list.push(v); } else { Ext.Array.remove(list, v); }
        me.renderPicks();
        me.onFieldChange();
        me.lookup(ref).el.down('[data-v="' + v + '"]').focus();
    },

    onFieldChange: function () {
        if (this.filling || !this.loaded) { return; }
        this.sync();
        this.setDirty(true);
    },

    /** Show the fields the type and switches call for; hidden ones are disabled, so they are neither checked nor sent. */
    sync: function () {
        var me = this, t = me.type, on = function (n) { var f = me.field(n); return f && f.getValue(); },
            cp = t === 'captive_portal', add = !me.exitId, auto = cp && add && (on('auto_dynamic_client') || on('auto_login_page'));
        me.box('settingsBox', !!t);
        me.lookup('servesTitle').setHidden(!t || t === 'tagged_bridge_l3');
        me.lookup('serves').setHidden(!t || t === 'tagged_bridge_l3');
        me.box('vlanBox', t === 'tagged_bridge' || t === 'tagged_bridge_l3');
        me.box('vpnBox', t === 'openvpn_bridge');
        me.box('pppoeBox', t === 'pppoe_server');
        me.box('l3Box', t === 'tagged_bridge_l3');
        me.box('staticBox', t === 'tagged_bridge_l3' && me.lookup('proto').getValue() === 'static');
        me.box('statsBox', t === 'nat');
        me.box('fwBox', on('apply_firewall_profile'));
        me.box('sqmBox', on('apply_sqm_profile'));
        me.box('natBox', t === 'nat');
        me.box('natManual', t === 'nat' && me.lookup('natConfig').getValue() === 'manual');
        me.box('natIgnoreBox', t === 'nat' && me.lookup('natConfig').getValue() === 'manual');
        me.lookup('natHint').setHtml(me.lookup('natConfig').getValue() === 'manual' ? '' :
            'Each gateway node picks a free 10.x network for its clients and runs DHCP on it.');
        me.box('cpBox', cp);
        me.box('cpAutoBox', cp && add);
        me.lookup('realms').setHidden(!(cp && add && on('auto_dynamic_client')));
        me.box('pageBox', cp && add && on('auto_login_page'));
        me.show(me.lookup('nasid'), cp && !auto);
        me.box('cpDnsBox', cp && on('dns_manual'));
        me.box('proxyBox', cp && on('proxy_enable'));
        me.renderHead(me.exitId ? me.title() : 'New exit point', !t ? 'Pick how the clients get out' :
            me.exitId && !(me.loaded || {}).name ? me.OF_TEXT : Rd.view.meshes.pnlMeshExits.type(t)[1]);
    },

    title: function () {
        var d = this.loaded || {};
        return d.name || Rd.view.meshes.pnlMeshExits.type(this.type)[1];
    },

    box: function (ref, on) {
        var c = this.lookup(ref), me = this;
        c.setHidden(!on);
        c.query('field').forEach(function (f) { me.enable(f, on && !f.up('[hidden=true]')); });
    },

    show: function (f, on) {
        f.setHidden(!on);
        this.enable(f, on);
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
        if (!me.type) {
            U.toast('Pick the type of exit point');
            return false;
        }
        me.lookup('form').getFields(false).forEach(function (f) {
            if (bad || f.getDisabled() || f.getHidden() || f.up('[hidden=true]') || !f.validate) { return; }
            if (!f.validate()) { bad = f; }
        });
        if (bad) {
            bad.focus();
            U.toast(bad.getError ? String([].concat(bad.getError() || 'Check the highlighted field')[0]) : 'Check the highlighted field');
            return false;
        }
        if (me.type !== 'tagged_bridge_l3' && !me.picked.serves.length) {
            U.toast('Pick at least one entry point (or LAN) for this exit');
            return false;
        }
        return true;
    },

    values: function () {
        var me = this, out = { type: me.type };
        out[me.ID_PARAM] = me.meshId;
        me.lookup('form').getFields(false).forEach(function (f) {
            var n = f.getName && f.getName(), v;
            if (!n || f.getDisabled() || f.up('[hidden=true]')) { return; }
            v = f.getValue();
            out[n] = typeof v === 'string' && n.indexOf('secret') === -1 && n !== 'proxy_auth_password' ? v.trim() : v;
        });
        if (me.type !== 'tagged_bridge_l3') { out.entry_points = me.picked.serves.slice(); }
        if (me.type === 'tagged_bridge_l3') { out.proto = me.lookup('proto').getValue(); }
        if (me.type === 'nat') { out.nat_config = me.lookup('natConfig').getValue(); }
        if (me.type === 'captive_portal' && !me.exitId && out.auto_dynamic_client) { out.realm_ids = me.picked.realms.slice(); }
        if (me.exitId) { out.id = me.exitId; }
        return out;
    },

    onSave: function () {
        var me = this, U = Rd.util.Ui, view = me.getView(), v, name;
        if (!me.loaded || !me.validate()) { return; }
        v = me.values();
        name = v.name || Rd.view.meshes.pnlMeshExits.type(v.type)[1];
        view.setMasked({ xtype: 'loadmask', message: 'Saving…' });
        me.api().saveExit(v).then(function () {
            if (me.destroyed) { return; }
            view.setMasked(false);
            U.toast(me.exitId ? 'Saved the ' + name + ' exit point' : 'Added the ' + name + ' exit point');
            me.setDirty(false);
            me.close();
            if (me.onSaved) { me.onSaved(); }
        }, function (err) {
            if (me.destroyed) { return; }
            view.setMasked(false);
            U.markErrors(me.lookup('form'), err);
            U.toast(err && err.errors && Ext.Object.getSize(err.errors) ?
                'Could not save: ' + String(Ext.Object.getValues(err.errors)[0]).trim() : U.errorText(err, 'Could not save the exit point'));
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
