/** Controller of the BYOD device drawer (Rd.view.devices.pnlDevice). */
Ext.define('Rd.view.devices.vcDevice', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcDevice',

    control: {
        'field': { change: 'markDirty' }
    },

    init: function () {
        var me = this;
        me.keyHandler = function (e) {
            if (e.key === 'Escape' && !me.getView().getHidden()) {
                me.onCancel();
            }
        };
        document.addEventListener('keydown', me.keyHandler);
    },

    destroy: function () {
        document.removeEventListener('keydown', this.keyHandler);
        if (this.store) {
            this.store.un('load', this.onStoreLoad, this);
        }
        this.callParent();
    },

    api: function () {
        return Rd.getApplication().getController('cDevices');
    },

    // ------------------------------------------------------------ Open

    /** id: device id, or null for a new device. store: the list store (for the header and refresh). */
    edit: function (id, store) {
        var me = this, view = me.getView(), isNew = !id, form = me.lookup('form'), jobs,
            rights = me.api().currentRights;

        if (me.store && me.store !== store) {
            me.store.un('load', me.onStoreLoad, me);
        }
        if (store && me.store !== store) {
            store.on('load', me.onStoreLoad, me);
        }
        me.store    = store;
        me.deviceId = id || null;
        me.record   = id && store ? store.getById(id) : null;
        me.basic    = {};
        me.loading  = true;

        form.reset(true);
        form.getFields(false).forEach(function (f) { if (f.setError) { f.setError(null); } });
        me.lookup('owner').getStore().removeAll();
        me.lookup('owner').setValue(null);
        me.lookup('mac').setHidden(!isNew);
        me.lookup('description').toggleCls('full', !isNew);   // the MAC address is in the header
        me.lookup('mac').setValue('');
        me.lookup('activeRow').setHidden(!isNew);
        me.lookup('active').setValue(true);
        me.lookup('delBtn').setHidden(isNew || !!(rights && !rights.has('delete')));
        me.lookup('enableRow').setHidden(!!(rights && !rights.has('enable_disable')));
        (function (row, hide) {
            if (row.previousSibling()) { row.previousSibling().setHidden(hide); }
        })(me.lookup('enableRow'), !!(rights && !rights.has('enable_disable')));
        me.setTabHidden(me.lookup('statusTab'), isNew);
        me.setTabHidden(me.lookup('usageTab'), isNew);
        me.usageFor = null;
        me.lookup('saveBtn').setText(isNew ? 'Add device' : 'Save changes');
        me.lookup('tabs').setActiveItem(0);
        me.lookup('discard').hide();
        me.setDirty(false);
        me.lookup('alwaysActive').setValue(true);
        me.lookup('dates').setHidden(true);
        me.lookup('fromDate').setValue(new Date());
        me.lookup('toDate').setValue(Ext.Date.add(new Date(), Ext.Date.YEAR, 1));
        me.lookup('dataCap').setHidden(true);
        me.lookup('timeCap').setHidden(true);
        me.lookup('ownerHint').setHtml('');
        me.renderHead();
        me.renderStatus();

        view.show();
        view.setMasked({ xtype: 'loadmask', message: 'Loading…' });

        jobs = [me.api().loadLookups()];
        if (!isNew) {
            jobs.push(me.api().viewBasic(id));
        }
        me.loadToken = {};
        (function (token) {
            Ext.Promise.all(jobs).then(function (res) {
                if (me.loadToken !== token || view.destroyed) { return; }
                me.populate(res[0], res[1] || {});
            }, function (err) {
                if (me.loadToken !== token || view.destroyed) { return; }
                view.setMasked(false);
                me.loading = false;
                Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load this device'));
            });
        })(me.loadToken);
    },

    populate: function (lk, basic) {
        var me = this, isNew = !me.deviceId, U = Rd.util.Ui, always, owner = me.lookup('owner'),
            mdy = function (v) { return v ? Ext.Date.parse(v, 'm/d/Y') : null; };

        me.basic = basic;
        me.lookup('profile').getStore().setData(lk.profiles);

        if (!isNew) {
            if (!basic.id) {
                me.getView().setMasked(false);
                me.loading = false;
                U.toast('This cloud has no device ' + me.deviceId);
                me.close();
                return;
            }
            if (basic.permanent_user_id) {
                owner.getStore().loadData([{
                    id      : basic.permanent_user_id,
                    username: basic.permanent_user_username || (me.record && me.record.get('permanent_user')) || ('User ' + basic.permanent_user_id),
                    realm   : me.record ? me.record.get('realm') : ''
                }]);
                owner.setValue(basic.permanent_user_id);
            }
            me.lookup('description').setValue(basic.description || '');
            me.lookup('profile').setValue(basic.profile_id);
            always = !!basic.always_active;
            me.lookup('alwaysActive').setValue(always);
            me.lookup('dates').setHidden(always);
            if (mdy(basic.from_date)) { me.lookup('fromDate').setValue(mdy(basic.from_date)); }
            if (mdy(basic.to_date))   { me.lookup('toDate').setValue(mdy(basic.to_date)); }
        }
        me.onProfileChange();
        if (!isNew) {
            // Caps come after the profile so they are not overwritten by its defaults.
            if (basic.data_cap_type) { me.lookup('dataCap').setValue(basic.data_cap_type); }
            if (basic.time_cap_type) { me.lookup('timeCap').setValue(basic.time_cap_type); }
        }
        me.showEnabled();
        me.renderHead();
        me.renderStatus();
        me.renderOwnerHint();
        me.getView().setMasked(false);
        me.loading = false;
        me.setDirty(false);
        if (isNew) {
            Ext.defer(function () { if (!me.getView().getHidden()) { owner.focus(); } }, 300);
        }
    },

    /** Every list reload makes new records: pick up the fresh one so the header and Status tab stay current. */
    onStoreLoad: function () {
        var rec;
        if (this.deviceId && this.store && !this.getView().getHidden()) {
            rec = this.store.getById(this.deviceId);
            if (rec) {
                this.record = rec;
                this.renderHead();
                this.renderStatus();
                this.showEnabled();
            }
        }
    },

    deviceName: function () {
        return this.record ? this.record.get('name') : null;
    },

    onUsageTab: function () {
        var me = this, name = me.deviceName();
        if (!me.deviceId || !name || me.usageFor === name) {
            return;
        }
        me.usageFor = name;
        me.lookup('usage').setTarget('device', name);
    },

    setTabHidden: function (card, hidden) {
        var tab = card.tab || (card.getTab && card.getTab());
        if (tab) { tab.setHidden(hidden); }
    },

    // ------------------------------------------------------------ Rendering

    renderHead: function () {
        var me = this, U = Rd.util.Ui, isNew = !me.deviceId, d = me.record ? me.record.getData() : {}, html;

        if (isNew) {
            html = '<div class="row"><div class="rd-avatar lg">' + U.icon('plus') + '</div><div class="who"><h3>New device</h3>' +
                '<div class="s">BYOD in ' + U.esc(Rd.util.Session.cloudName || '') + '</div></div>';
        } else {
            html = '<div class="row"><div class="rd-avatar lg"><i class="x-fa fa-tablet-alt"></i></div>' +
                '<div class="who"><h3 class="mono">' + U.esc(d.name || ('Device ' + me.deviceId)) + '</h3><div class="s">' +
                (d.permanent_user ? 'Owner <span class="mono">' + U.esc(d.permanent_user) + '</span>' + (d.realm ? ' · ' + U.esc(d.realm) : '') : '&nbsp;') +
                '</div></div>';
        }
        html += '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>';
        if (!isNew && me.record) {
            html += '<div class="pills">' + Rd.view.devices.gridDevices.activeHtml(d.active) + (d.profile ? '<span class="rd-tag">' + U.esc(d.profile) + '</span>' : '') + '</div>';
        }
        me.lookup('head').setHtml(html);
        me.lookup('head').el.down('[data-act=close]').on('click', function () { me.onCancel(); });
    },

    renderStatus: function () {
        var me = this, U = Rd.util.Ui, d = me.record ? me.record.getData() : null, row;
        if (!d) {
            me.lookup('statusInfo').setHtml(me.deviceId ? '<p class="rd-muted">Status shows once the device list has loaded.</p>' : '');
            return;
        }
        row = function (k, v) { return '<dt>' + k + '</dt><dd>' + v + '</dd>'; };
        me.lookup('statusInfo').setHtml(
            '<div class="rd-section-t">Right now</div><dl class="rd-dl">' +
            row('Status', Rd.view.devices.gridDevices.activeHtml(d.active)) +
            row('Last accepted', d.last_accept_time ? U.esc(d.last_accept_time_in_words || U.fmtDate(d.last_accept_time, 'j M Y H:i')) +
                (d.last_accept_nas ? ' <span class="rd-muted">· ' + U.esc(d.last_accept_nas) + '</span>' : '') : '<span class="rd-muted">Never</span>') +
            row('Last rejected', d.last_reject_time ? U.esc(d.last_reject_time_in_words || U.fmtDate(d.last_reject_time, 'j M Y H:i')) +
                (d.last_reject_message ? ' <span class="rd-muted">· ' + U.esc(d.last_reject_message) + '</span>' : '') : '<span class="rd-muted">Never</span>') +
            row('Data used', U.usageHtml(d.perc_data_used, d.perc_data_used === null || d.perc_data_used === undefined ? 'No cap' : null, true)) +
            row('Time used', U.usageHtml(d.perc_time_used, d.perc_time_used === null || d.perc_time_used === undefined ? 'No cap' : null, true)) +
            row('Owner', d.permanent_user ? '<a class="rd-link mono" href="#cloud/' + Rd.util.Session.cloudId + '/users/' + encodeURIComponent(d.permanent_user_id) + '">' + U.esc(d.permanent_user) + '</a>' : '<span class="rd-muted">—</span>') +
            row('Realm', d.realm ? U.esc(d.realm) : '<span class="rd-muted">—</span>') +
            row('Created', U.esc(d.created_in_words || U.fmtDate(d.created))) +
            row('Modified', U.esc(d.modified_in_words || U.fmtDate(d.modified))) +
            '</dl>');
    },

    /** The realm comes from the owner; a realm may add its suffix to device names. */
    renderOwnerHint: function () {
        var me = this, U = Rd.util.Ui, rec = me.lookup('owner').getSelection(), isNew = !me.deviceId, realm = rec && rec.get('realm');
        me.lookup('ownerHint').setHtml(isNew ?
            'The device signs in with its MAC address' + (realm ? ', in the realm of its owner (<b>' + U.esc(realm) + '</b>)' : ', in the realm of its owner') +
            '. A realm set to add its suffix to devices makes it <span class="mono">mac@suffix</span>.' :
            (me.basic.permanent_user_id && rec && rec.getId() !== me.basic.permanent_user_id ?
                'The device moves to the new owner. It keeps its realm (' + U.esc(me.record ? me.record.get('realm') : '') + ').' : ''));
    },

    // ------------------------------------------------------------ Field events

    markDirty: function (field) {
        var ref = field.getReference && field.getReference();
        if (this.loading || ref === 'enabled' || field.up('pnlUsageGraph')) {
            return;
        }
        this.setDirty(true);
    },

    setDirty: function (on) {
        this.dirty = on;
        this.lookup('dirtyFlag').setHidden(!on);
    },

    selectedProfile: function () {
        var sel = this.lookup('profile'), v = sel.getValue();
        return v === null || v === undefined || v === '' ? null : sel.getStore().getById(v);
    },

    onProfileChange: function () {
        var p = this.selectedProfile();
        this.lookup('dataCap').setHidden(!(p && p.get('data_cap_in_profile')));
        this.lookup('timeCap').setHidden(!(p && p.get('time_cap_in_profile')));
    },

    onOwnerChange: function (f) {
        f.setError(null);
        if (!this.loading) { this.renderOwnerHint(); }
    },

    onAlwaysActive: function (f, v) {
        this.lookup('dates').setHidden(!!v);
    },

    // ------------------------------------------------------------ Enable / disable (Status tab)

    showEnabled: function () {
        this.enabledLoading = true;
        this.lookup('enabled').setValue(!!(this.record && this.record.get('active')));
        this.enabledLoading = false;
    },

    onEnabledChange: function (f, v) {
        var me = this, U = Rd.util.Ui;
        if (me.loading || me.enabledLoading || !me.deviceId || !me.record || !!me.record.get('active') === !!v) { return; }
        me.api().enableDisable([me.deviceId], v).then(function () {
            U.toast((v ? 'Enabled ' : 'Disabled ') + me.deviceName());
            if (me.store) { me.store.load(); }
        }, function (err) {
            me.showEnabled();
            U.toast(U.errorText(err, 'Could not change the device'));
        });
    },

    // ------------------------------------------------------------ Save

    /** The params of Classic's forms; dates as m/d/Y. always_active also clears the dates. */
    collect: function () {
        var me = this, p = {}, prof = me.selectedProfile(), mdy = function (d) { return d ? Ext.Date.format(d, 'm/d/Y') : ''; };
        p.permanent_user_id = me.lookup('owner').getValue();
        p.description       = (me.lookup('description').getValue() || '').trim();
        p.profile_id        = me.lookup('profile').getValue();
        if (prof && prof.get('data_cap_in_profile')) { p.data_cap_type = me.lookup('dataCap').getValue(); }
        if (prof && prof.get('time_cap_in_profile')) { p.time_cap_type = me.lookup('timeCap').getValue(); }
        if (me.lookup('alwaysActive').getValue()) {
            p.always_active = 'always_active';
            if (me.deviceId) {
                p.from_date = '';
                p.to_date   = '';
            }
        } else {
            p.from_date = mdy(me.lookup('fromDate').getValue());
            p.to_date   = mdy(me.lookup('toDate').getValue());
        }
        return p;
    },

    validate: function () {
        var me = this, ok = true, isNew = !me.deviceId, mac, from, to, err = function (ref, msg) { me.lookup(ref).setError(msg); ok = false; };
        me.lookup('form').getFields(false).forEach(function (f) { if (f.setError) { f.setError(null); } });
        if (!me.lookup('owner').getValue()) { err('owner', 'Pick the owner'); }
        if (isNew) {
            mac = me.api().normalizeMac(me.lookup('mac').getValue());
            if (!String(me.lookup('mac').getValue() || '').trim()) {
                err('mac', 'Enter the MAC address');
            } else if (!mac) {
                err('mac', 'Not a MAC address (e.g. 01-23-45-67-89-ab)');
            }
        }
        if (!me.lookup('profile').getValue()) { err('profile', 'Pick a profile'); }
        if (!me.lookup('alwaysActive').getValue()) {
            from = me.lookup('fromDate').getValue();
            to = me.lookup('toDate').getValue();
            if (!from) { err('fromDate', 'Pick a start date'); }
            if (!to) { err('toDate', 'Pick an end date'); }
            if (from && to && to < from) { err('toDate', 'Ends before it starts'); }
        }
        if (!ok) { me.lookup('tabs').setActiveItem(0); }
        return ok;
    },

    onSave: function () {
        var me = this, U = Rd.util.Ui, api = me.api(), isNew = !me.deviceId, btn = me.lookup('saveBtn'), p, job, label;
        if (!me.validate()) {
            return;
        }
        p = me.collect();
        btn.disable();
        if (isNew) {
            label = api.normalizeMac(me.lookup('mac').getValue());
            p.name = label;
            if (me.lookup('active').getValue()) { p.active = 'active'; }
            job = api.add(p);
        } else {
            label = me.deviceName() || 'device';
            job = api.editBasic(me.deviceId, p);
        }
        job.then(function () {
            btn.enable();
            U.toast((isNew ? 'Added ' : 'Saved ') + label);
            me.setDirty(false);
            if (me.store) { me.store.load(); }
            me.close();
        }, function (err) {
            btn.enable();
            if (err && err.errors && err.errors.name) {
                me.lookup('mac').setError((Ext.isObject(err.errors.name) ? Ext.Object.getValues(err.errors.name).join(' ') : String(err.errors.name)).trim());
            }
            U.markErrors(me.lookup('form'), err);
            U.toast(U.errorText(err, 'Could not save'));
        });
    },

    onDelete: function () {
        var me = this, label = me.deviceName() || 'this device';
        Rd.util.Ui.confirm('Delete device', 'Delete <b class="mono">' + Rd.util.Ui.esc(label) + '</b>? This cannot be undone.', function (btn) {
            if (btn !== 'yes') { return; }
            me.api().del([me.deviceId]).then(function () {
                Rd.util.Ui.toast('Deleted ' + label);
                me.setDirty(false);
                if (me.store) { me.store.load(); }
                me.close();
            }, function (err) {
                Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not delete'));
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

    /** silent: the route already moved on, so do not change the hash. */
    close: function (silent) {
        this.loadToken = null;
        this.lookup('discard').hide();
        this.getView().setMasked(false);
        this.getView().hide();
        if (!silent) {
            this.redirectTo(this.api().listHash());
        }
    }
});
