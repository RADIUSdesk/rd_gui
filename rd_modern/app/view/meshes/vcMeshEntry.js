/** Entry point drawer (Rd.view.meshes.pnlMeshEntry). */
Ext.define('Rd.view.meshes.vcMeshEntry', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcMeshEntry',

    control: {
        'field': { change: 'onFieldChange' }
    },

    /** A new entry point starts as Classic's form does. */
    DEFAULTS: {
        name: '', frequency_band: 'both', hidden: false, isolate: false, apply_to_all: true, encryption: 'none',
        special_key: '', auth_server: '', auth_secret: '', accounting: true, auto_nasid: true, nasid: '',
        default_vlan: 0, default_key: '', hotspot2_enable: false, ieee802r: false, ft_over_ds: 0,
        mobility_domain: '', ft_pskgenerate_local: true, chk_maxassoc: false, maxassoc: 100, macfilter: 'disable'
    },

    PERSONAL: ['wep', 'psk', 'psk2'],
    RADIUS  : ['wpa', 'wpa2', 'ppsk'],
    FT      : ['wpa', 'wpa2', 'ppsk', 'psk', 'psk2', 'ppsk_no_radius'],
    FT_NASID: ['psk', 'psk2', 'ppsk_no_radius'],

    init: function () {
        var me = this;
        me.keyHandler = function (e) {
            if (e.key === 'Escape' && !me.getView().getHidden() && !(Ext.Msg && Ext.Msg.isVisible && Ext.Msg.isVisible())) {
                me.onCancel();
            }
        };
        document.addEventListener('keydown', me.keyHandler);
    },

    destroy: function () {
        document.removeEventListener('keydown', this.keyHandler);
        this.callParent();
    },

    api: function () {
        return Rd.getApplication().getController('cMeshes');
    },

    /** What subclasses for other pages (an AP profile's SSIDs) change. */
    ID_PARAM: 'mesh_id',
    OF_TEXT : 'SSID of this mesh',

    field: function (name) {
        return this.lookup('form').down('field[name=' + name + ']');
    },

    start: function (meshId, entryId, onSaved) {
        var me = this, view = me.getView(), api = me.api();
        me.meshId = meshId;
        me.entryId = entryId;
        me.onSaved = onSaved;
        me.loaded = null;
        me.lookup('discard').hide();
        me.setDirty(false);
        me.renderHead(entryId ? 'Entry point' : 'New entry point');
        me.lookup('saveBtn').setText(entryId ? 'Save' : 'Add entry point');
        me.lookup('saveBtn').disable();
        view.show();
        view.setMasked({ xtype: 'loadmask', message: 'Loading…' });
        Ext.Promise.all([api.entryLists(), entryId ? api.entry(entryId) : Ext.Promise.resolve(null)]).then(function (r) {
            if (me.destroyed || me.entryId !== entryId) { return; }
            view.setMasked(false);
            me.setLists(r[0]);
            me.fill(r[1] ? Ext.apply({}, r[1]) : Ext.apply({}, me.DEFAULTS));
            me.lookup('saveBtn').enable();
            if (!entryId) {
                Ext.defer(function () { var f = me.field('name'); if (f && !f.destroyed) { f.focus(); } }, 300);
            }
        }, function (err) {
            if (me.destroyed) { return; }
            view.setMasked(false);
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load the entry point'));
            me.close();
        });
    },

    renderHead: function (title, sub) {
        var me = this, U = Rd.util.Ui;
        me.lookup('head').setHtml('<div class="row"><div class="rd-avatar lg"><i class="x-fa fa-wifi"></i></div><div class="who"><h3>' + U.esc(title) + '</h3>' +
            '<div class="s">' + U.esc(sub || me.OF_TEXT) + '</div></div>' +
            '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>');
        me.lookup('head').el.down('[data-act=close]').on('click', function () { me.onCancel(); });
    },

    setLists: function (l) {
        var opts = function (list) { return list.map(function (i) { return { text: i.name, value: i.id }; }); };
        this.lists = l;
        this.field('encryption').setOptions(l.encryption.map(function (i) {
            return { text: i.id === 'none' ? 'Open (no encryption)' : i.name, value: i.id };
        }));
        this.field('private_psk_id').setOptions(opts(l.ppsk));
        this.field('realm_id').setOptions(opts(l.realms));
        this.field('passpoint_profile_id').setOptions(opts(l.passpoint));
        this.field('passpoint_profile_id').setPlaceholder(l.passpoint.length ? 'Pick a profile' : 'This cloud has no Passpoint profiles yet');
        this.field('realm_id').setPlaceholder(l.realms.length ? 'Pick a realm' : 'This cloud has no realms yet');
        this.field('private_psk_id').setPlaceholder(l.ppsk.length ? 'Pick a group' : 'No PPSK groups yet');
        this.lookup('ppskHint').setHtml(l.ppsk.length ? 'The keys of the group\'s members unlock this SSID.' :
            'This cloud has no PPSK groups yet. Add one in the Classic GUI first.');
    },

    fill: function (d) {
        var me = this, pu = me.lookup('puser');
        me.loaded = d;
        me.filling = true;
        // An encryption that is switched off in the backend's config still shows for an entry that uses it
        if (d.encryption && !me.lists.encryption.some(function (i) { return i.id === d.encryption; })) {
            me.field('encryption').getStore().add({ text: Rd.view.meshes.pnlMeshEntries.SECURITY[d.encryption] || d.encryption, value: d.encryption });
        }
        if (d.permanent_user_id && d.username) {
            pu.getStore().setData([{ id: d.permanent_user_id, username: d.username }]);
        }
        me.lookup('form').getFields(false).forEach(function (f) {
            var n = f.getName && f.getName(), v;
            if (!n) { return; }
            v = d[n];
            if (f.isXType('togglefield')) {
                f.setValue(v === true || v === 1 || v === '1');
            } else if (v !== undefined) {
                f.setValue(v === null ? null : v);
            }
            if (f.setError) { f.setError(null); }
        });
        if (!d.permanent_user_id) { pu.setValue(null); }
        me.renderHead(me.entryId ? (d.name || 'Entry point') : 'New entry point', me.entryId ? me.OF_TEXT : null);
        me.lookup('schedule').setHtml(d.chk_schedule ?
            '<i class="x-fa fa-clock"></i> This SSID is on a schedule. It is kept when you save here; change it in the Classic GUI.' :
            'Always on. Schedules are set in the Classic GUI for now.');
        me.sync();
        me.filling = false;
        me.setDirty(false);
    },

    onFieldChange: function () {
        if (this.filling || !this.loaded) { return; }
        this.sync();
        this.setDirty(true);
    },

    /** Show the fields the encryption and switches call for; hidden ones are disabled, so they are neither checked nor sent. */
    sync: function () {
        var me = this, enc = me.field('encryption').getValue() || 'none', has = function (list) { return list.indexOf(enc) !== -1; },
            ft = has(me.FT) && me.field('ieee802r').getValue(),
            nas = has(me.RADIUS) || (ft && has(me.FT_NASID));
        me.box('keyBox', has(me.PERSONAL));
        me.box('ppskBox', enc === 'ppsk_no_radius');
        me.box('radiusBox', has(me.RADIUS));
        me.box('ppskRadiusBox', enc === 'ppsk');
        me.box('hs2Box', enc === 'wpa2');
        me.box('hs2Profile', enc === 'wpa2' && me.field('hotspot2_enable').getValue());
        me.box('ftBox', has(me.FT));
        me.box('ftFields', ft);
        me.box('pmkRow', ft);
        me.box('nasBox', nas);
        me.box('nasField', nas && !me.field('auto_nasid').getValue());
        me.box('maxBox', me.field('chk_maxassoc').getValue());
        me.show(me.lookup('puser'), me.field('macfilter').getValue() !== 'disable');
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
        if (on && f.setError) { f.setError(null); }    // Not "required" before anything is typed
    },

    setDirty: function (on) {
        this.dirty = on;
        this.lookup('dirtyFlag').setHidden(!on);
    },

    validate: function () {
        var bad = null;
        this.lookup('form').getFields(false).forEach(function (f) {
            if (bad || f.getDisabled() || !f.validate) { return; }
            if (!f.validate()) { bad = f; }
        });
        if (bad) {
            bad.focus();
            Rd.util.Ui.toast(bad.getError ? String([].concat(bad.getError() || 'Check the highlighted field')[0]) : 'Check the highlighted field');
        }
        return !bad;
    },

    values: function () {
        var me = this, out = {}, d = me.loaded || {};
        out[me.ID_PARAM] = me.meshId;
        me.lookup('form').getFields(false).forEach(function (f) {
            var n = f.getName && f.getName(), v;
            if (!n || f.getDisabled()) { return; }
            v = f.getValue();
            out[n] = typeof v === 'string' && n !== 'special_key' && n !== 'default_key' && n !== 'auth_secret' ? v.trim() : v;
        });
        if (me.entryId) {
            out.id = me.entryId;
            if (d.chk_schedule && d.schedule) {        // Keep the schedule (the backend drops it when chk_schedule is missing)
                out.chk_schedule = true;
                out.schedules = d.schedule;
            }
        }
        if (out.mobility_domain !== undefined) { out.mobility_domain = String(out.mobility_domain || '').toLowerCase(); }
        return out;
    },

    onSave: function () {
        var me = this, U = Rd.util.Ui, view = me.getView(), v;
        if (!me.loaded || !me.validate()) { return; }
        v = me.values();
        view.setMasked({ xtype: 'loadmask', message: 'Saving…' });
        me.api().saveEntry(v).then(function () {
            if (me.destroyed) { return; }
            view.setMasked(false);
            U.toast(me.entryId ? 'Saved ' + v.name : 'Added entry point ' + v.name);
            me.setDirty(false);
            me.close();
            if (me.onSaved) { me.onSaved(); }
        }, function (err) {
            if (me.destroyed) { return; }
            view.setMasked(false);
            U.markErrors(me.lookup('form'), err);
            U.toast(err && err.errors && Ext.Object.getSize(err.errors) ?
                'Could not save: ' + String(Ext.Object.getValues(err.errors)[0]).trim() : U.errorText(err, 'Could not save the entry point'));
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
