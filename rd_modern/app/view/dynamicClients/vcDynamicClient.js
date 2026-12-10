/**
 * RADIUS client drawer (Rd.view.dynamicClients.pnlDynamicClient). Loads the client (view,
 * with its mt_* / ppsk_* settings) and its realms, and saves as Classic does:
 *   new client       add (basic fields + realms; unknown_dynamic_client_id when attaching),
 *                    then edit with every field, since add skips the daily limit and the
 *                    Mikrotik / Private PSK settings
 *   existing client  edit, then edit-realms-for-dynamic-client when the realms changed
 * Like a Classic form, fields of switched-off parts (a data limit that is off, the Mikrotik
 * settings of another type) are not sent, so the backend keeps their old values.
 */
Ext.define('Rd.view.dynamicClients.vcDynamicClient', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcDynamicClient',

    control: {
        'field': { change: 'markDirty' }
    },

    TEXT    : ['name', 'nasidentifier', 'calledstationid'],
    SELECT  : ['type', 'monitor', 'timezone'],
    NUM     : ['heartbeat_dead_after', 'session_dead_time', 'lat', 'lon'],
    BOOL    : ['active', 'on_public_maps', 'session_auto_close', 'data_limit_active', 'daily_data_limit_active'],
    DAY     : ['daily_data_limit_amount', 'daily_data_limit_unit', 'daily_data_limit_cap', 'daily_data_limit_reset_hour', 'daily_data_limit_reset_minute'],
    MONTH   : ['data_limit_amount', 'data_limit_unit', 'data_limit_cap', 'data_limit_reset_on', 'data_limit_reset_hour', 'data_limit_reset_minute'],
    MT      : ['mt_proto', 'mt_host', 'mt_port', 'mt_user', 'mt_pass'],
    PSK     : ['ppsk_default_key', 'ppsk_default_vlan'],

    /** A new client: Classic's defaults. */
    DEFAULTS: {
        type: 'other', monitor: 'off', heartbeat_dead_after: 300, active: true, session_auto_close: false, session_dead_time: 86400,
        timezone: null, lat: 0, lon: 0, on_public_maps: false,
        daily_data_limit_active: false, daily_data_limit_amount: 1, daily_data_limit_unit: 'mb', daily_data_limit_cap: 'hard',
        daily_data_limit_reset_hour: 0, daily_data_limit_reset_minute: 0,
        data_limit_active: false, data_limit_amount: 1, data_limit_unit: 'mb', data_limit_cap: 'hard', data_limit_reset_on: 1,
        data_limit_reset_hour: 0, data_limit_reset_minute: 0,
        mt_proto: 'http', mt_port: 8728, ppsk_default_vlan: 0, ppsk_record_mac: false
    },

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
        return Rd.getApplication().getController('cDynamicClients');
    },

    field: function (name) {
        return this.lookup('form').down('field[name=' + name + ']');
    },

    // ------------------------------------------------------------ Open

    /** id: client id, or null for a new one. preset: an unknown client to attach. */
    edit: function (id, store, preset) {
        var me = this, view = me.getView(), api = me.api(), isNew = !id, jobs;

        me.store    = store;
        me.clientId = id || null;
        me.preset   = preset || null;
        me.client   = {};
        me.realmSel = { all: true, ids: [] };
        me.loading  = true;

        me.lookup('discard').hide();
        me.lookup('mtReply').setHtml('');
        me.lookup('tabs').setActiveItem(0);
        me.lookup('tabs').items.each(function (t) { if (t.getScrollable && t.getScrollable()) { t.getScrollable().scrollTo(0, 0); } });
        me.fill(Ext.apply({}, preset ? { nasidentifier: preset.nasidentifier, calledstationid: preset.calledstationid } : {}, me.DEFAULTS));
        me.applyRights();
        me.renderHead();
        me.setDirty(false);

        view.show();
        view.setMasked({ xtype: 'loadmask', message: 'Loading…' });
        jobs = [
            api.loadNasTypes(),
            api.loadTimezones(),
            api.loadLookups(),
            isNew ? Ext.Promise.resolve(null) : api.view(id),
            isNew ? Ext.Promise.resolve({ all: true, ids: [] }) : api.viewRealms(id)
        ];
        me.loadToken = {};
        (function (token) {
            Ext.Promise.all(jobs).then(function (res) {
                if (me.loadToken !== token || view.destroyed) { return; }
                view.setMasked(false);
                if (!isNew && !res[3]) {
                    me.loading = false;
                    Rd.util.Ui.toast('This cloud has no RADIUS client ' + id);
                    me.close();
                    return;
                }
                me.populate(res[0], res[1], res[2].realms, res[3], res[4]);
            }, function (err) {
                if (me.loadToken !== token || view.destroyed) { return; }
                view.setMasked(false);
                me.loading = false;
                Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load this RADIUS client'));
            });
        })(me.loadToken);
    },

    populate: function (types, zones, realms, client, realmSel) {
        var me = this, d, tz;
        me.loading = true;
        me.field('type').setOptions(types.map(function (t) { return { text: t.name, value: t.id }; }));
        me.field('timezone').setOptions([{ text: '(none)', value: null }].concat(zones.map(function (z) { return { text: z.name, value: z.id }; })));
        me.realms = realms || [];
        me.client = client || {};
        me.realmSel = realmSel;
        d = Ext.apply({}, client || (me.preset ? { nasidentifier: me.preset.nasidentifier, calledstationid: me.preset.calledstationid } : {}));
        Ext.applyIf(d, me.DEFAULTS);
        if (!client) {
            // Classic's new client starts in the user's own time zone
            tz = Rd.util.Session.data && Rd.util.Session.data.user && Rd.util.Session.data.user.timezone_id;
            d.timezone = tz || null;
        }
        me.fill(d);
        me.renderRealms();
        me.applyRights();
        me.renderHead();
        me.renderNote();
        me.renderUsed();
        me.loading = false;
        me.setDirty(false);
        if (!me.clientId) {
            Ext.defer(function () { var f = me.lookup('name'); if (!f.destroyed) { f.focus(); } }, 300);
        }
    },

    fill: function (d) {
        var me = this, was = me.loading, set = function (k, v) {
            var f = me.field(k);
            if (f) { f.setValue(v); f.setError(null); }
        };
        me.loading = true;
        me.TEXT.concat(me.MT, ['ppsk_default_key']).forEach(function (k) {
            set(k, d[k] === null || d[k] === undefined ? (me.DEFAULTS[k] !== undefined ? String(me.DEFAULTS[k]) : '') : String(d[k]));
        });
        me.SELECT.concat(['daily_data_limit_unit', 'daily_data_limit_cap', 'data_limit_unit', 'data_limit_cap']).forEach(function (k) {
            var v = d[k] === undefined || d[k] === '' ? me.DEFAULTS[k] : d[k];
            if (k === 'timezone' && v !== null && v !== undefined) { v = parseInt(v, 10); }
            set(k, v === undefined ? null : v);
        });
        me.NUM.concat(['ppsk_default_vlan', 'mt_port'], me.DAY, me.MONTH).forEach(function (k) {
            var f = me.field(k), v;
            if (!f || !f.isXType('numberfield')) { return; }
            v = parseFloat(d[k]);
            set(k, isNaN(v) ? me.DEFAULTS[k] : v);
        });
        me.BOOL.concat(['ppsk_record_mac']).forEach(function (k) {
            set(k, d[k] === true || d[k] === 1 || d[k] === '1' || d[k] === 'true');
        });
        me.loading = was;
        me.syncParts();
    },

    // ------------------------------------------------------------ Parts that come and go

    isMt: function () {
        return this.api().MT_TYPES.indexOf(this.field('type').getValue()) !== -1;
    },

    isPsk: function () {
        return this.field('type').getValue() === 'private_psk';
    },

    /** Show (and send) only the parts that are on, as Classic enables / disables them. */
    syncParts: function () {
        var me = this, show = function (ref, on) {
            var c = me.lookup(ref);
            c.setHidden(!on);
            c.setDisabled(!on);
        }, lat = me.lookup('lat').getValue(), lon = me.lookup('lon').getValue();
        show('mtBox', me.isMt());
        show('pskBox', me.isPsk());
        show('dayBox', !!me.lookup('dayOn').getValue());
        show('monthBox', !!me.lookup('monthOn').getValue());
        me.lookup('deadAfter').setHidden(me.lookup('monitor').getValue() !== 'heartbeat');
        me.lookup('deadTime').setHidden(!me.lookup('autoClose').getValue());
        me.lookup('mtTestBtn').setDisabled(!me.clientId);
        me.lookup('mtTestHint').setHtml(me.clientId ? 'Tests the saved settings: save your changes first.' : 'Save the client first, then test.');
        me.lookup('mapLink').setHtml(lat || lon ?
            '<a class="rd-link" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=' + encodeURIComponent(lat) + '&mlon=' + encodeURIComponent(lon) +
            '#map=15/' + encodeURIComponent(lat) + '/' + encodeURIComponent(lon) + '">Show on a map</a>' : 'Decimal degrees. 0, 0 means no position.');
    },

    onTypeChange: function () { this.syncParts(); },

    onMonitorChange: function () { this.syncParts(); },

    // ------------------------------------------------------------ Realms

    renderRealms: function () {
        var me = this, list = me.lookup('realmList'), all = me.realmSel.all, was = me.loading;
        me.loading = true;
        me.lookup('allRealms').setValue(all);
        list.removeAll(true, true);
        list.add(me.realms.map(function (r) {
            return {
                xtype       : 'checkboxfield',
                cls         : 'rd-check',
                boxLabel    : Rd.util.Ui.esc(r.name),
                realmId     : parseInt(r.id, 10),
                checked     : me.realmSel.ids.indexOf(parseInt(r.id, 10)) !== -1,
                listeners   : { change: function () { me.syncRealms(); me.markDirty(); } }
            };
        }));
        me.loading = was;
        me.syncRealms();
    },

    pickedRealms: function () {
        return this.lookup('realmList').items.items.filter(function (c) { return c.getChecked(); }).map(function (c) { return c.realmId; });
    },

    syncRealms: function () {
        var me = this, all = !!me.lookup('allRealms').getValue(), n = me.pickedRealms().length;
        me.lookup('realmList').setHidden(all);
        me.lookup('realmHint').setHtml(all ? 'No realm is picked: users of any realm in ' + Rd.util.Ui.esc(Rd.util.Session.cloudName || 'this cloud') + ' may connect.' :
            (me.realms.length ? (n ? n + ' of ' + me.realms.length + ' realms picked.' : 'Pick at least one realm.') : 'This cloud has no realms.'));
        me.lookup('realmHint').toggleCls('rd-err', !all && !n);
    },

    // ------------------------------------------------------------ Rendering

    applyRights: function () {
        var me = this, isNew = !me.clientId, rights = me.api().currentRights, can = function (id) {
                return !rights || rights.fallback || rights.has(id);
            }, ro = isNew ? !can('add') : !can('edit');
        me.readOnly = ro;
        me.lookup('form').getFields(false).forEach(function (f) {
            if (f.setReadOnly) { f.setReadOnly(ro); }
            if (f.isXType('togglefield') || f.isXType('checkboxfield')) { f.setDisabled(ro); }
        });
        me.lookup('saveBtn').setHidden(ro);
        me.lookup('saveBtn').setText(isNew ? (me.preset ? 'Attach client' : 'Create client') : 'Save changes');
        me.lookup('cancelBtn').setText(ro ? 'Close' : 'Cancel');
        me.lookup('delBtn').setHidden(isNew || !can('delete'));
    },

    renderHead: function () {
        var me = this, U = Rd.util.Ui, d = me.client || {}, isNew = !me.clientId, html, pills = [],
            G = Rd.view.dynamicClients.gridDynamicClients;
        html = '<div class="row"><div class="rd-avatar lg">' + U.icon('router') + '</div><div class="who"><h3>' +
            (isNew ? (me.preset ? 'Attach unknown client' : 'New RADIUS client') : U.esc(d.name || ('Client ' + me.clientId))) + '</h3><div class="s">' +
            (isNew ? 'In ' : '') + U.esc(Rd.util.Session.cloudName || '') + '</div></div>' +
            '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>';
        if (!isNew) {
            if (d.type) { pills.push(G.typeName(d.type)); }
            pills.push(G.contactHtml(d.last_contact, null));
            if (d.active === false || d.active === 0) { pills.push('<span class="rd-pill"><span class="rd-dot"></span>Not active</span>'); }
        }
        if (pills.length) {
            html += '<div class="pills">' + pills.join('') + '</div>';
        }
        me.lookup('head').setHtml(html);
        me.lookup('head').el.down('[data-act=close]').on('click', function () { me.onCancel(); });
    },

    renderNote: function () {
        var me = this, U = Rd.util.Ui, n = me.lookup('note'), d = me.client || {};
        if (me.preset) {
            n.setHtml('Attaching an unknown client: it takes the NAS-Identifier and Called-Station-Id the NAS sent, and leaves the unknown list once created.');
        } else if (me.readOnly) {
            n.setHtml('You may look at this client, but not change it.');
        } else if (me.clientId && d.last_contact_ip) {
            n.setHtml('Last heard from <span class="mono">' + U.esc(d.last_contact_ip) + '</span>' + (d.last_contact ? ' on ' + U.esc(U.fmtDate(d.last_contact, 'j M Y H:i')) : '') + '.');
        } else {
            n.setHtml('');
        }
        n.setHidden(!n.getHtml());
        // An attached client keeps the identifiers the NAS sent
        me.lookup('nasid').setReadOnly(!!me.preset || me.readOnly);
        me.lookup('called').setReadOnly(!!me.preset || me.readOnly);
    },

    renderUsed: function () {
        var U = Rd.util.Ui, d = this.client || {}, parts = [];
        if (this.clientId) {
            if (d.daily_data_used !== null && d.daily_data_used !== undefined) { parts.push('today ' + U.bytes(d.daily_data_used)); }
            if (d.data_used !== null && d.data_used !== undefined) { parts.push('this month ' + U.bytes(d.data_used)); }
        }
        this.lookup('usedInfo').setHtml(parts.length ? 'Used so far: ' + parts.join(', ') + '.' : '');
    },

    // ------------------------------------------------------------ Mikrotik test

    onMtTest: function () {
        var me = this, U = Rd.util.Ui, btn = me.lookup('mtTestBtn'), out = me.lookup('mtReply');
        if (!me.clientId) { return; }
        btn.disable();
        out.setHtml('<p class="rd-muted">Connecting…</p>');
        me.api().testMikrotik(me.clientId).then(function (d) {
            btn.enable();
            out.setHtml('<div class="rd-note ok"><b>API connection is good.</b><table class="rd-ctable"><tbody>' + Ext.Object.getKeys(d).map(function (k) {
                return '<tr><td>' + U.esc(k) + '</td><td>' + U.esc(d[k]) + '</td></tr>';
            }).join('') + '</tbody></table></div>');
        }, function (err) {
            btn.enable();
            out.setHtml('<div class="rd-note warn"><b>Could not connect.</b> The server could not reach the API with the saved settings' +
                (err && err.message && !/internal error/i.test(err.message) ? ': ' + U.esc(err.message) : '.') + '</div>');
        });
    },

    // ------------------------------------------------------------ Dirty

    markDirty: function (field) {
        if (this.loading) { return; }
        if (field && field.getName && ['type', 'monitor', 'session_auto_close', 'data_limit_active', 'daily_data_limit_active', 'lat', 'lon'].indexOf(field.getName()) !== -1) {
            this.syncParts();
        }
        if (field && field === this.lookup('allRealms')) {
            this.syncRealms();
        }
        this.setDirty(true);
    },

    setDirty: function (on) {
        this.dirty = on;
        this.lookup('dirtyFlag').setHidden(!on);
    },

    // ------------------------------------------------------------ Save

    /** Fields of hidden parts are not checked (they are not sent). */
    validate: function () {
        var me = this, tabs = me.lookup('tabs'), bad = null, name = me.lookup('name');
        if (!String(name.getValue() || '').trim()) { name.setValue(''); }
        me.lookup('form').getFields(false).forEach(function (f) {
            if (bad || f.getDisabled() || f.isHidden(true) || !f.validate) { return; }
            if (!f.validate()) { bad = f; }
        });
        if (!bad && !me.lookup('allRealms').getValue() && !me.pickedRealms().length) {
            tabs.setActiveItem(tabs.down('#realms'));
            Rd.util.Ui.toast('Pick at least one realm, or switch on Any realm');
            return false;
        }
        if (bad) {
            tabs.setActiveItem(['#general', '#realms', '#monitor', '#limits', '#location'].map(function (q) { return bad.up(q); }).filter(Boolean)[0] || 0);
            bad.focus();
        }
        return !bad;
    },

    /** The fields as Classic's edit form posts them (check boxes only when on). */
    collect: function () {
        var me = this, p = {}, v = function (k) { return me.field(k).getValue(); };
        me.TEXT.forEach(function (k) { p[k] = String(v(k) || '').trim(); });
        me.SELECT.forEach(function (k) { var x = v(k); if (x !== null && x !== undefined) { p[k] = x; } });
        me.NUM.forEach(function (k) { var x = v(k); p[k] = x === null || x === undefined || x === '' ? 0 : x; });
        me.BOOL.forEach(function (k) { if (v(k)) { p[k] = k; } });
        if (v('daily_data_limit_active')) { me.DAY.forEach(function (k) { p[k] = v(k); }); }
        if (v('data_limit_active')) { me.MONTH.forEach(function (k) { p[k] = v(k); }); }
        if (me.isMt()) { me.MT.forEach(function (k) { p[k] = v(k) === null || v(k) === undefined ? '' : v(k); }); }
        if (me.isPsk()) {
            me.PSK.forEach(function (k) { p[k] = v(k) === null || v(k) === undefined ? '' : v(k); });
            if (v('ppsk_record_mac')) { p.ppsk_record_mac = 'ppsk_record_mac'; }
        }
        return p;
    },

    sameRealms: function (all, ids) {
        var s = this.realmSel;
        if (all || s.all) { return all === s.all; }
        return ids.length === s.ids.length && ids.every(function (id) { return s.ids.indexOf(id) !== -1; });
    },

    onSave: function () {
        var me = this, view = me.getView(), api = me.api(), U = Rd.util.Ui, isNew = !me.clientId, p, all, ids, job;
        if (me.readOnly || !me.validate()) {
            return;
        }
        p = me.collect();
        all = !!me.lookup('allRealms').getValue();
        ids = all ? [] : me.pickedRealms();
        view.setMasked({ xtype: 'loadmask', message: 'Saving…' });
        if (isNew) {
            var a = Ext.apply({}, p);
            // add turns an unknown check box value into NULL for daily_data_limit_active (a
            // NOT NULL column, so a 500): leave it and the settings to the edit that follows
            delete a.daily_data_limit_active;
            Ext.Object.getKeys(a).forEach(function (k) { if (/^(mt_|ppsk_|daily_data_limit_)/.test(k)) { delete a[k]; } });
            if (all) { a.avail_for_all = 'avail_for_all'; } else { ids.forEach(function (id) { a[id] = true; }); }
            if (me.preset) { a.unknown_dynamic_client_id = me.preset.unknown_dynamic_client_id; }
            job = api.add(a).then(function (r) {
                var id = r && r.data && r.data.id;
                if (!id) { throw { message: 'The server did not say which client it made' }; }
                me.clientId = id;    // A later failure is then a save of the client that now exists
                return api.edit(Ext.apply({ id: id }, p));
            });
        } else {
            job = api.edit(Ext.apply({ id: me.clientId }, p)).then(function () {
                return me.sameRealms(all, ids) ? null : api.editRealms(me.clientId, all, ids);
            });
        }
        job.then(function () {
            view.setMasked(false);
            U.toast((isNew ? (me.preset ? 'Attached ' : 'Created ') : 'Saved ') + p.name);
            if (me.store) { me.store.load(); }
            if (me.preset) { Ext.fireEvent('rdunknownclientschange'); }
            me.setDirty(false);
            me.close();
        }, function (err) {
            view.setMasked(false);
            U.markErrors(me.lookup('form'), err);
            if (err && err.errors && err.errors.name) {
                me.lookup('tabs').setActiveItem(0);
            }
            U.toast(err && err.errors && Ext.Object.getSize(err.errors) ?
                'Could not save: ' + String(Ext.Object.getValues(err.errors)[0]).trim() :
                U.errorText(err, 'Could not save the RADIUS client'));
            if (isNew && me.clientId) {
                // add worked but the rest did not: carry on as an edit of the new client
                if (me.store) { me.store.load(); }
                me.preset = null;
                me.applyRights();
                me.renderHead();
            }
        });
    },

    onDelete: function () {
        var me = this, U = Rd.util.Ui, api = me.api(), name = (me.client && me.client.name) || ('client ' + me.clientId);
        U.confirm('Delete RADIUS client', 'Delete <b>' + U.esc(name) + '</b>? This cannot be undone.<br><br>' +
            'Requests from that NAS are then no longer matched to a client: they can show up under Unknown clients.', function (btn) {
            if (btn !== 'yes') { return; }
            api.del([me.clientId]).then(function () {
                U.toast('Deleted ' + name);
                me.setDirty(false);
                if (me.store) { me.store.load(); }
                me.close();
            }, function (err) {
                U.toast(U.errorText(err, 'Could not delete'));
            });
        });
    },

    // ------------------------------------------------------------ Close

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

    close: function (silent) {
        var me = this, back = me.preset;
        me.loadToken = null;
        me.lookup('discard').hide();
        me.getView().setMasked(false);
        me.getView().hide();
        if (!silent) {
            me.redirectTo(back ? Rd.getApplication().getController('cUnknownClients').listHash() : me.api().listHash());
        }
        me.preset = null;
    }
});
