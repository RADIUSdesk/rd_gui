/**
 * NAS drawer (Rd.view.nas.pnlNas). Loads the NAS (view, with its mt_* settings) and this
 * cloud's realms, and saves as Classic does:
 *   new NAS       add (basic fields + realms), then edit with every field, since add skips
 *                 the Mikrotik settings and does not turn check boxes into 1 / 0
 *   existing NAS  edit, then the realm changes (update-nas-realm, or clear_flag for any realm)
 * edit sets record_auth and ignore_acct to 0 when they are left out; Classic's form no longer
 * has them, so their loaded values are sent back as they were.
 */
Ext.define('Rd.view.nas.vcNas', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcNas',

    control: {
        'field': { change: 'markDirty' }
    },

    TEXT    : ['nasname', 'shortname', 'secret', 'nasidentifier', 'description'],
    SELECT  : ['type', 'monitor'],
    NUM     : ['auth_port', 'acct_port', 'coa_port', 'retries', 'timeout', 'ping_interval', 'heartbeat_dead_after', 'session_dead_time'],
    BOOL    : ['on_public_maps', 'session_auto_close', 'for_system'],
    KEEP    : ['record_auth', 'ignore_acct'],
    MT      : ['mt_proto', 'mt_host', 'mt_port', 'mt_user', 'mt_pass'],
    ADD     : ['nasname', 'shortname', 'secret', 'nasidentifier', 'type', 'description'],

    /** A new NAS: Classic's defaults. */
    DEFAULTS: {
        type: 'other', monitor: 'off', auth_port: 1812, acct_port: 1813, coa_port: 3799, retries: 0, timeout: 1,
        ping_interval: 300, heartbeat_dead_after: 86400, session_auto_close: false, session_dead_time: 300,
        on_public_maps: false, for_system: false, mt_proto: 'http', mt_port: 8728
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
        return Rd.getApplication().getController('cNas');
    },

    field: function (name) {
        return this.lookup('form').down('field[name=' + name + ']');
    },

    // ------------------------------------------------------------ Open

    /** id: NAS id, or null for a new one. */
    edit: function (id, store) {
        var me = this, view = me.getView(), api = me.api(), isNew = !id, token = {};

        me.store    = store;
        me.nasId    = id || null;
        me.nas      = {};
        me.realms   = [];
        me.realmSel = { all: true, ids: [] };
        me.loading  = true;

        me.lookup('discard').hide();
        me.lookup('mtReply').setHtml('');
        me.lookup('tabs').setActiveItem(0);
        me.lookup('tabs').items.each(function (t) { if (t.getScrollable && t.getScrollable()) { t.getScrollable().scrollTo(0, 0); } });
        me.fill(me.DEFAULTS);
        me.applyRights();
        me.renderHead();
        me.setDirty(false);

        view.show();
        view.setMasked({ xtype: 'loadmask', message: 'Loading…' });
        me.loadToken = token;
        Ext.Promise.all([
            api.loadNasTypes(),
            isNew ? Ext.Promise.resolve(null) : api.view(id),
            api.viewRealms(id)
        ]).then(function (res) {
            if (me.loadToken !== token || view.destroyed) { return; }
            view.setMasked(false);
            if (!isNew && !res[1]) {
                me.loading = false;
                Rd.util.Ui.toast('This cloud has no NAS ' + id);
                me.close();
                return;
            }
            me.populate(res[0], res[1], res[2]);
        }, function (err) {
            if (me.loadToken !== token || view.destroyed) { return; }
            view.setMasked(false);
            me.loading = false;
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load this NAS'));
        });
    },

    populate: function (types, nas, realms) {
        var me = this, d;
        me.loading = true;
        me.field('type').setOptions(types.map(function (t) { return { text: t.name, value: t.id }; }));
        me.nas = nas || {};
        me.realms = realms.realms;
        me.realmSel = { all: realms.all, ids: realms.ids };
        d = Ext.applyIf(Ext.apply({}, nas || {}), me.DEFAULTS);
        if (!nas) {
            d.secret = Rd.view.nas.pnlNas.makeSecret();
        }
        me.fill(d);
        me.renderRealms();
        me.applyRights();
        me.renderHead();
        me.renderNote();
        me.loading = false;
        me.setDirty(false);
        if (!me.nasId) {
            Ext.defer(function () { var f = me.lookup('nasname'); if (!f.destroyed) { f.focus(); } }, 300);
        }
    },

    fill: function (d) {
        var me = this, was = me.loading, set = function (k, v) {
            var f = me.field(k);
            if (f) { f.setValue(v); f.setError(null); }
        };
        me.loading = true;
        me.TEXT.concat(['mt_host', 'mt_user', 'mt_pass']).forEach(function (k) {
            set(k, d[k] === null || d[k] === undefined ? '' : String(d[k]));
        });
        me.SELECT.concat(['mt_proto']).forEach(function (k) {
            set(k, d[k] === undefined || d[k] === null || d[k] === '' ? me.DEFAULTS[k] : d[k]);
        });
        me.NUM.concat(['mt_port']).forEach(function (k) {
            var v = parseFloat(d[k]);
            set(k, isNaN(v) ? me.DEFAULTS[k] : v);
        });
        ['lat', 'lon'].forEach(function (k) {
            var v = parseFloat(d[k]);
            set(k, isNaN(v) ? null : v);
        });
        me.BOOL.forEach(function (k) {
            set(k, d[k] === true || d[k] === 1 || d[k] === '1' || d[k] === 'true');
        });
        me.loading = was;
        me.syncParts();
    },

    // ------------------------------------------------------------ Parts that come and go

    isMt: function () {
        return this.api().MT_TYPES.indexOf(this.field('type').getValue()) !== -1;
    },

    syncParts: function () {
        var me = this, m = me.lookup('monitor').getValue(), lat = me.lookup('lat').getValue(), lon = me.lookup('lon').getValue(), box = me.lookup('mtBox');
        box.setHidden(!me.isMt());
        box.setDisabled(!me.isMt());
        me.lookup('pingInt').setHidden(m !== 'ping');
        me.lookup('deadAfter').setHidden(m !== 'heartbeat');
        me.lookup('monHint').setHtml(m === 'off' ? 'Not monitored.' :
            'Note: this RADIUSdesk server runs no job that pings or listens for heartbeats, so the state of the NAS stays unknown. Setting it back to Off clears any state kept.');
        me.lookup('deadTime').setHidden(!me.lookup('autoClose').getValue());
        me.lookup('mtTestBtn').setDisabled(!me.nasId);
        me.lookup('mtTestHint').setHtml(me.nasId ? 'Tests the saved settings: save your changes first.' : 'Save the NAS first, then test.');
        me.lookup('mapLink').setHtml(lat || lon ?
            '<a class="rd-link" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=' + encodeURIComponent(lat) + '&mlon=' + encodeURIComponent(lon) +
            '#map=15/' + encodeURIComponent(lat) + '/' + encodeURIComponent(lon) + '">Show on a map</a>' : 'Decimal degrees. Leave empty for no position.');
    },

    onTypeChange: function () { this.syncParts(); },

    onMonitorChange: function () { this.syncParts(); },

    onGenerate: function () {
        var f = this.lookup('secret');
        f.setValue(Rd.view.nas.pnlNas.makeSecret());
        if (f.setRevealed) { f.setRevealed(true); }
    },

    // ------------------------------------------------------------ Realms

    renderRealms: function () {
        var me = this, list = me.lookup('realmList'), was = me.loading;
        me.loading = true;
        me.lookup('allRealms').setValue(me.realmSel.all);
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
        var me = this, U = Rd.util.Ui, all = !!me.lookup('allRealms').getValue(), n = me.pickedRealms().length;
        me.lookup('realmList').setHidden(all);
        me.lookup('realmHint').setHtml((all ? 'No realm is picked: users of any realm in ' + U.esc(Rd.util.Session.cloudName || 'this cloud') + ' may connect.' :
            (me.realms.length ? (n ? n + ' of ' + me.realms.length + ' realms picked.' : 'Pick at least one realm.') : 'This cloud has no realms.')) +
            (me.isSystem() ? ' For a system wide NAS, only the realms of ' + U.esc(Rd.util.Session.cloudName || 'this cloud') + ' are shown and changed here.' : ''));
        me.lookup('realmHint').toggleCls('rd-err', !all && !n);
    },

    // ------------------------------------------------------------ Rendering

    isSystem: function () {
        return !!(this.nas && (this.nas.for_system || parseInt(this.nas.cloud_id, 10) === -1));
    },

    applyRights: function () {
        var me = this, isNew = !me.nasId, api = me.api(), rights = api.currentRights, root = api.isRoot(), can = function (id) {
                return !rights || rights.fallback || rights.has(id);
            }, ro = (isNew ? !can('add') : !can('edit')) || (me.isSystem() && !root);
        me.readOnly = ro;
        me.lookup('form').getFields(false).forEach(function (f) {
            if (f.setReadOnly) { f.setReadOnly(ro); }
            if (f.isXType('togglefield') || f.isXType('checkboxfield')) { f.setDisabled(ro); }
        });
        me.lookup('forSystemRow').setHidden(!root);
        me.lookup('saveBtn').setHidden(ro);
        me.lookup('saveBtn').setText(isNew ? 'Create NAS' : 'Save changes');
        me.lookup('cancelBtn').setText(ro ? 'Close' : 'Cancel');
        me.lookup('delBtn').setHidden(isNew || !can('delete') || (me.isSystem() && !root));
        me.lookup('genBtn').setHidden(ro);
    },

    renderHead: function () {
        var me = this, U = Rd.util.Ui, d = me.nas || {}, isNew = !me.nasId, html, pills = [], G = Rd.view.nas.gridNas;
        html = '<div class="row"><div class="rd-avatar lg">' + U.icon('server') + '</div><div class="who"><h3>' +
            (isNew ? 'New NAS' : U.esc(d.shortname || ('NAS ' + me.nasId))) + '</h3><div class="s">' +
            (isNew ? 'In ' + U.esc(Rd.util.Session.cloudName || '') : '<span class="mono">' + U.esc(d.nasname || '') + '</span> · ' +
                (me.isSystem() ? 'System wide' : U.esc(Rd.util.Session.cloudName || ''))) + '</div></div>' +
            '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>';
        if (!isNew) {
            if (d.type) { pills.push(G.typeName(d.type)); }
            if (me.isSystem()) { pills.push('<span class="rd-pill info"><span class="rd-dot"></span>System wide</span>'); }
        }
        if (pills.length) {
            html += '<div class="pills">' + pills.join('') + '</div>';
        }
        me.lookup('head').setHtml(html);
        me.lookup('head').el.down('[data-act=close]').on('click', function () { me.onCancel(); });
    },

    renderNote: function () {
        var me = this, n = me.lookup('note');
        if (me.readOnly && me.isSystem() && !me.api().isRoot()) {
            n.setHtml('This NAS is system wide: every cloud has it, and only root may change it.');
        } else if (me.readOnly) {
            n.setHtml('You may look at this NAS, but not change it.');
        } else {
            n.setHtml('');
        }
        n.setHidden(!n.getHtml());
        me.lookup('secretHint').setHtml('FreeRADIUS answers requests that come from this IP address and are signed with this secret. ' +
            'The NAS-Identifier is used for the usage graphs and to close stale sessions.');
    },

    // ------------------------------------------------------------ Mikrotik test

    onMtTest: function () {
        var me = this, U = Rd.util.Ui, btn = me.lookup('mtTestBtn'), out = me.lookup('mtReply');
        if (!me.nasId) { return; }
        btn.disable();
        out.setHtml('<p class="rd-muted">Connecting…</p>');
        me.api().testMikrotik(me.nasId).then(function (d) {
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
        if (field && field.getName && ['type', 'monitor', 'session_auto_close', 'lat', 'lon'].indexOf(field.getName()) !== -1) {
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
        var me = this, tabs = me.lookup('tabs'), bad = null;
        ['nasname', 'shortname', 'secret'].forEach(function (k) {
            var f = me.field(k);
            if (!String(f.getValue() || '').trim()) { f.setValue(''); }
        });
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
            tabs.setActiveItem(['#general', '#realms', '#monitor', '#location'].map(function (q) { return bad.up(q); }).filter(Boolean)[0] || 0);
            bad.focus();
        }
        return !bad;
    },

    /** The fields as Classic's edit form posts them (check boxes only when on). */
    collect: function () {
        var me = this, p = {}, v = function (k) { return me.field(k).getValue(); }, root = me.api().isRoot();
        me.TEXT.forEach(function (k) { p[k] = String(v(k) || '').trim(); });
        me.SELECT.forEach(function (k) { var x = v(k); if (x !== null && x !== undefined) { p[k] = x; } });
        me.NUM.forEach(function (k) { var x = v(k); p[k] = x === null || x === undefined || x === '' ? 0 : x; });
        ['lat', 'lon'].forEach(function (k) { var x = v(k); p[k] = x === null || x === undefined ? '' : x; });
        me.BOOL.forEach(function (k) { if (v(k) && (k !== 'for_system' || root)) { p[k] = k; } });
        me.KEEP.forEach(function (k) { var x = me.nas[k]; if (x === true || x === 1 || x === '1') { p[k] = k; } });
        if (me.isMt()) { me.MT.forEach(function (k) { p[k] = v(k) === null || v(k) === undefined ? '' : v(k); }); }
        return p;
    },

    sameRealms: function (all, ids) {
        var s = this.realmSel;
        if (all || s.all) { return all === s.all; }
        return ids.length === s.ids.length && ids.every(function (id) { return s.ids.indexOf(id) !== -1; });
    },

    /** edit answers with nothing when the save fails (an address or name already taken). */
    editNas: function (p) {
        var why = 'The server did not save it. Is the IP address used by another NAS (in any cloud), or the name by another NAS in this cloud?';
        return this.api().edit(p).then(function (r) {
            if (!r || r.success !== true) { throw { message: (r && r.message) || why }; }
            return r;
        }, function (err) {
            if (err && !err.errors && /JSON|Unexpected|empty|parse/i.test(String(err.message || ''))) { throw { message: why }; }
            throw err;
        });
    },

    onSave: function () {
        var me = this, view = me.getView(), api = me.api(), U = Rd.util.Ui, isNew = !me.nasId, p, all, ids, job;
        if (me.readOnly || !me.validate()) {
            return;
        }
        p = me.collect();
        all = !!me.lookup('allRealms').getValue();
        ids = all ? [] : me.pickedRealms();
        view.setMasked({ xtype: 'loadmask', message: 'Saving…' });
        if (isNew) {
            var a = {};
            me.ADD.forEach(function (k) { if (p[k] !== undefined) { a[k] = p[k]; } });
            if (p.for_system) { a.for_system = 'for_system'; }
            if (all) { a.avail_for_all = 'avail_for_all'; } else { ids.forEach(function (id) { a[id] = true; }); }
            job = api.add(a).then(function (r) {
                var id = r && r.data && r.data.id;
                if (!id) { throw { message: 'The server did not say which NAS it made' }; }
                me.nasId = id;    // A later failure is then a save of the NAS that now exists
                me.realmSel = { all: all, ids: ids };
                return me.editNas(Ext.apply({ id: id }, p));
            });
        } else {
            job = me.editNas(Ext.apply({ id: me.nasId }, p)).then(function () {
                return me.sameRealms(all, ids) ? null : api.editRealms(me.nasId, all, ids, me.realmSel.ids);
            });
        }
        job.then(function () {
            view.setMasked(false);
            U.toast((isNew ? 'Created ' : 'Saved ') + p.shortname);
            if (me.store) { me.store.load(); }
            me.setDirty(false);
            me.close();
        }, function (err) {
            view.setMasked(false);
            U.markErrors(me.lookup('form'), err);
            if (err && err.errors && (err.errors.nasname || err.errors.shortname)) {
                me.lookup('tabs').setActiveItem(0);
            }
            U.toast(err && err.errors && Ext.Object.getSize(err.errors) ?
                'Could not save: ' + String(Ext.Object.getValues(err.errors)[0]).trim() :
                U.errorText(err, 'Could not save the NAS'));
            if (isNew && me.nasId) {
                // add worked but the rest did not: carry on as an edit of the new NAS
                if (me.store) { me.store.load(); }
                me.applyRights();
                me.renderHead();
            }
        });
    },

    onDelete: function () {
        var me = this, U = Rd.util.Ui, api = me.api(), name = (me.nas && me.nas.shortname) || ('NAS ' + me.nasId);
        U.confirm('Delete NAS', 'Delete <b>' + U.esc(name) + '</b>? This cannot be undone.<br><br>FreeRADIUS then no longer answers requests from ' +
            '<span class="mono">' + U.esc(me.nas.nasname || 'that address') + '</span>' + (me.isSystem() ? ', in any cloud.' : '.'), function (btn) {
            if (btn !== 'yes') { return; }
            api.del([me.nasId]).then(function () {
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
        var me = this;
        me.loadToken = null;
        me.lookup('discard').hide();
        me.getView().setMasked(false);
        me.getView().hide();
        if (!silent) {
            me.redirectTo(me.api().listHash());
        }
    }
});
