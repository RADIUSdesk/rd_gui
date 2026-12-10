Ext.define('Rd.view.vouchers.vcVoucher', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcVoucher',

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
        return Rd.getApplication().getController('cVouchers');
    },

    // ------------------------------------------------------------ Open

    /** id: voucher id, or null to add vouchers. store: the list store (header and refresh). */
    edit: function (id, store, tab) {
        var me = this, view = me.getView(), isNew = !id, form = me.lookup('form'), jobs,
            rights = me.api().currentRights;

        if (me.store && me.store !== store) {
            me.store.un('load', me.onStoreLoad, me);
        }
        if (store && me.store !== store) {
            store.on('load', me.onStoreLoad, me);
        }
        me.store    = store;
        me.voucherId= id || null;
        me.record   = id && store ? store.getById(id) : null;
        me.loading  = true;

        form.reset(true);
        form.getFields(false).forEach(function (f) { if (f.setError) { f.setError(null); } });
        me.lookup('newOnly').setHidden(!isNew);
        me.lookup('editHint').setHidden(isNew);
        me.lookup('delBtn').setHidden(isNew || !!(rights && !rights.has('delete')));
        me.setTabHidden(me.lookup('statusTab'), isNew);
        me.setTabHidden(me.lookup('usageTab'), isNew);
        me.usageFor = null;
        me.lookup('saveBtn').setText(isNew ? 'Create voucher' : 'Save changes');
        me.lookup('tabs').setActiveItem(tab === 'status' && !isNew ? me.lookup('statusTab') : 0);
        me.lookup('discard').hide();
        me.setDirty(false);

        me.lookup('vType').setValue('single');
        me.lookup('quantity').setValue(1);
        me.lookup('activate').setValue(false);
        me.lookup('neverExpire').setValue(true);
        me.lookup('expire').setValue(Ext.Date.add(new Date(), Ext.Date.YEAR, 1));
        me.lookup('newPassword').setValue('');
        me.syncAll();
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
                Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load this voucher'));
            });
        })(me.loadToken);
    },

    populate: function (lk, basic) {
        var me = this, isNew = !me.voucherId, form = me.lookup('form'), on;

        me.lookup('realm').getStore().setData(lk.realms);
        me.lookup('profile').getStore().setData(lk.profiles);

        if (!isNew) {
            form.setValues({
                realm_id    : basic.realm_id,
                profile_id  : basic.profile_id,
                extra_name  : basic.extra_name || '',
                extra_value : basic.extra_value || ''
            });
            on = !!basic.activate_on_login;
            me.lookup('activate').setValue(on);
            if (on) {
                me.lookup('days').setValue(parseInt(basic.days_valid, 10) || 0);
                me.lookup('hours').setValue(parseInt(basic.hours_valid, 10) || 0);
                me.lookup('minutes').setValue(parseInt(basic.minutes_valid, 10) || 0);
            }
            me.lookup('neverExpire').setValue(basic.never_expire !== false);
            if (basic.expire) {
                // view-basic-info sends m/d/Y
                me.lookup('expire').setValue(Ext.Date.parse(basic.expire, 'm/d/Y') || Rd.util.Ui.parseDate(basic.expire));
            }
        } else if (lk.realms.length === 1) {
            me.lookup('realm').setValue(lk.realms[0].id);
        }
        me.syncAll();
        me.renderHead();
        me.renderStatus();
        me.getView().setMasked(false);
        me.loading = false;
        me.setDirty(false);
    },

    /** Every list reload makes new records: pick up the fresh one so the header and Status tab stay current. */
    onStoreLoad: function () {
        var rec;
        if (this.voucherId && this.store && !this.getView().getHidden()) {
            rec = this.store.getById(this.voucherId);
            if (rec) {
                this.record = rec;
                this.renderHead();
                this.renderStatus();
            }
        }
    },

    /** Usage tab: point the graph at this voucher the first time the tab is opened for it. */
    onUsageTab: function () {
        var me = this, name = me.record ? me.record.get('name') : null;
        if (!me.voucherId || !name || me.usageFor === name) {
            return;
        }
        me.usageFor = name;
        me.lookup('usage').setTarget('voucher', name);
    },

    setTabHidden: function (card, hidden) {
        var tab = card.tab || (card.getTab && card.getTab());
        if (tab) { tab.setHidden(hidden); }
    },

    isSingle: function () {
        var d = this.record && this.record.getData();
        return !!d && d.name === d.password;
    },

    // ------------------------------------------------------------ Rendering

    renderHead: function () {
        var me = this, U = Rd.util.Ui, isNew = !me.voucherId, d = me.record ? me.record.getData() : {}, html;

        if (isNew) {
            html = '<div class="row"><div class="rd-avatar lg">' + U.icon('ticket') + '</div><div class="who"><h3>New vouchers</h3>' +
                '<div class="s">In ' + U.esc(Rd.util.Session.cloudName || '') + '</div></div>';
        } else {
            html = '<div class="row"><div class="rd-avatar lg">' + U.icon('ticket') + '</div>' +
                '<div class="who"><h3 class="mono">' + U.esc(d.name || ('Voucher ' + me.voucherId)) + '</h3><div class="s">' +
                (d.realm ? U.esc(d.realm) : '&nbsp;') + (d.batch ? ' · batch ' + U.esc(d.batch) : '') + '</div></div>';
        }
        html += '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>';
        if (!isNew && me.record) {
            html += '<div class="pills">' + U.vpill(d.status) + (d.profile ? '<span class="rd-tag">' + U.esc(d.profile) + '</span>' : '') + '</div>';
        }
        me.lookup('head').setHtml(html);
        me.lookup('head').el.down('[data-act=close]').on('click', function () { me.onCancel(); });
    },

    renderStatus: function () {
        var me = this, U = Rd.util.Ui, d = me.record ? me.record.getData() : null, row, single = me.isSingle(),
            rights = me.api().currentRights;
        me.lookup('pwBox').setHidden(!d || single || !!(rights && !rights.has('password')));
        if (!d) {
            me.lookup('statusInfo').setHtml(me.voucherId ? '<p class="rd-muted">Status shows once the voucher list has loaded.</p>' : '');
            return;
        }
        row = function (k, v) { return '<dt>' + k + '</dt><dd>' + v + '</dd>'; };
        me.lookup('statusInfo').setHtml(
            '<div class="rd-section-t">Sign-in</div><dl class="rd-vcreds">' +
            (single ? '<dt>Voucher</dt><dd>' + U.esc(d.name) + '</dd>' :
                '<dt>Username</dt><dd>' + U.esc(d.name) + '</dd><dt>Password</dt><dd>' + U.esc(d.password) + '</dd>') +
            '</dl>' +
            '<div class="rd-section-t">Right now</div><dl class="rd-dl">' +
            row('Status', U.vpill(d.status)) +
            row('Last seen', Rd.view.common.gridList.lastSeen(null, me.record)) +
            row('Last accepted', d.last_accept_time ? U.esc(d.last_accept_time_in_words) +
                (d.last_accept_nas ? ' <span class="rd-muted">· ' + U.esc(d.last_accept_nas) + '</span>' : '') : '<span class="rd-muted">Never</span>') +
            row('Last rejected', d.last_reject_time ? U.esc(d.last_reject_time_in_words) +
                (d.last_reject_message ? ' <span class="rd-muted">· ' + U.esc(d.last_reject_message) + '</span>' : '') : '<span class="rd-muted">Never</span>') +
            row('Data used', U.usageHtml(d.perc_data_used, d.perc_data_used === null || d.perc_data_used === undefined ? 'No cap' : null, true)) +
            row('Time used', U.usageHtml(d.perc_time_used, d.perc_time_used === null || d.perc_time_used === undefined ? 'No cap' : null, true)) +
            row('Valid after first login', d.time_valid ? U.esc(d.time_valid_in_words || d.time_valid) : '<span class="rd-muted">—</span>') +
            row('Expires', d.expire ? U.esc(U.fmtDate(d.expire)) : '<span class="rd-muted">Never</span>') +
            row('Batch', d.batch ? U.esc(d.batch) : '<span class="rd-muted">Single voucher</span>') +
            row('Created', U.esc(d.created_in_words || U.fmtDate(d.created))) +
            row('Modified', U.esc(d.modified_in_words || U.fmtDate(d.modified))) +
            '</dl>');
    },

    // ------------------------------------------------------------ Field events

    markDirty: function (field) {
        var ref = field.getReference && field.getReference();
        // The Usage tab's own pickers (day, time zone) are not part of the form
        if (this.loading || ref === 'newPassword' || field.up('pnlUsageGraph')) {
            return;
        }
        this.setDirty(true);
    },

    setDirty: function (on) {
        this.dirty = on;
        this.lookup('dirtyFlag').setHidden(!on);
    },

    syncAll: function () {
        this.onTypeChange();
        this.onQuantityChange();
        this.onActivateChange();
        this.onNeverExpire();
    },

    onTypeChange: function () {
        var single = this.lookup('vType').getValue() !== 'double';
        this.lookup('precede').setHidden(single);
        this.lookup('typeText').setHtml(single ?
            'One generated code is both the username and the password.' :
            'Numbered usernames (with an optional prefix) and a random 6 character password.');
        if (!this.loading) { this.setDirty(true); }
    },

    onQuantityChange: function () {
        var n = parseInt(this.lookup('quantity').getValue(), 10) || 1, many = n > 1;
        this.lookup('batch').setHidden(!many);
        this.lookup('batch').setRequired(many);
        this.lookup('saveBtn').setText(this.voucherId ? 'Save changes' : (many ? 'Create ' + n + ' vouchers' : 'Create voucher'));
    },

    onActivateChange: function () {
        this.lookup('validFor').setHidden(!this.lookup('activate').getValue());
    },

    onNeverExpire: function () {
        this.lookup('expireRow').setHidden(!!this.lookup('neverExpire').getValue());
    },

    // ------------------------------------------------------------ Save

    /**
     * The params Classic's form posts. Unchecked boxes and hidden fields are left out, which
     * the backend relies on (e.g. no days_valid removes the time limit, never_expire present
     * removes the expiry).
     */
    collect: function () {
        var me = this, form = me.lookup('form'), p = {}, exp;
        p.realm_id   = me.lookup('realm').getValue();
        p.profile_id = me.lookup('profile').getValue();
        if (me.lookup('activate').getValue()) {
            p.activate_on_login = 'activate_on_login';
            p.days_valid    = parseInt(me.lookup('days').getValue(), 10) || 0;
            p.hours_valid   = parseInt(me.lookup('hours').getValue(), 10) || 0;
            p.minutes_valid = parseInt(me.lookup('minutes').getValue(), 10) || 0;
        }
        if (me.lookup('neverExpire').getValue()) {
            p.never_expire = 'never_expire';
        } else {
            exp = me.lookup('expire').getValue();
            p.expire = exp ? Ext.Date.format(exp, 'Y-m-d') : '';
        }
        p.extra_name  = form.down('field[name=extra_name]').getValue() || '';
        p.extra_value = form.down('field[name=extra_value]').getValue() || '';
        return p;
    },

    validate: function () {
        var me = this, ok = true, isNew = !me.voucherId, q, f, set = function (ref, msg) {
            me.lookup(ref).setError(msg);
            ok = false;
        };
        me.lookup('form').getFields(false).forEach(function (fl) { if (fl.setError) { fl.setError(null); } });
        if (!me.lookup('realm').getValue()) { set('realm', 'Pick a realm'); }
        if (!me.lookup('profile').getValue()) { set('profile', 'Pick a profile'); }
        if (isNew) {
            q = parseInt(me.lookup('quantity').getValue(), 10);
            if (!q || q < 1 || q > 5000) { set('quantity', 'From 1 to 5000'); }
            if (q > 1 && !String(me.lookup('batch').getValue() || '').trim()) { set('batch', 'Name this batch'); }
        }
        if (me.lookup('activate').getValue()) {
            if (!(parseInt(me.lookup('days').getValue(), 10) || parseInt(me.lookup('hours').getValue(), 10) ||
                parseInt(me.lookup('minutes').getValue(), 10))) {
                set('days', 'Set a time');
            }
            ['days', 'hours', 'minutes'].forEach(function (r) {
                f = me.lookup(r);
                if (!f.validate()) { ok = false; }
            });
        }
        if (!me.lookup('neverExpire').getValue()) {
            f = me.lookup('expire');
            if (!f.getValue()) {
                set('expire', 'Pick a date');
            } else if (isNew && f.getValue() < Ext.Date.clearTime(new Date())) {
                set('expire', 'Pick a date from today');     // Classic: minValue today when adding
            }
        }
        if (!ok) { me.showFirstError(); }
        return ok;
    },

    showFirstError: function () {
        var tabs = this.lookup('tabs'), bad = this.lookup('form').getFields(false).filter(function (f) {
            return f.getError && f.getError();
        })[0], card;
        if (bad) {
            card = bad.up('[itemId=voucher],[itemId=validity],[itemId=extra]');
            if (card) { tabs.setActiveItem(card); }
        }
    },

    onSave: function () {
        var me = this, api = me.api(), isNew = !me.voucherId, btn = me.lookup('saveBtn'), p, job, q;
        if (!me.validate()) {
            return;
        }
        p = me.collect();
        btn.disable();

        if (isNew) {
            q = parseInt(me.lookup('quantity').getValue(), 10) || 1;
            p.single_field = me.lookup('vType').getValue() === 'double' ? 'false' : 'true';
            p.quantity = q;
            if (q > 1) {
                p.batch = String(me.lookup('batch').getValue()).trim();
            }
            if (p.single_field === 'false') {
                p.precede = String(me.lookup('precede').getValue() || '').trim();
            }
            job = api.add(p);
        } else {
            job = api.editBasic(me.voucherId, p);
        }

        job.then(function (r) {
            var made = (r && r.data) || [];
            btn.enable();
            if (isNew) {
                Rd.util.Ui.toast(made.length === 1 ? 'Created voucher ' + made[0].name :
                    'Created ' + made.length + ' vouchers' + (p.batch ? ' in batch ' + p.batch : ''));
            } else {
                Rd.util.Ui.toast('Saved ' + (me.record ? me.record.get('name') : 'voucher'));
            }
            me.setDirty(false);
            if (me.store) { me.store.load(); }
            me.close();
        }, function (err) {
            btn.enable();
            Rd.util.Ui.markErrors(me.lookup('form'), err);
            me.showFirstError();
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not save'));
        });
    },

    // ------------------------------------------------------------ Status actions

    onSetPassword: function () {
        var me = this, f = me.lookup('newPassword'), pw = (f.getValue() || '').trim();
        if (!pw) {
            f.setError('Enter the new password');
            return;
        }
        f.setError(null);
        me.api().changePassword(me.voucherId, pw, me.record && me.record.get('time_valid')).then(function () {
            f.setValue('');
            Rd.util.Ui.toast('Password changed');
            if (me.store) { me.store.load(); }
        }, function (err) {
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not change the password'));
        });
    },

    onDelete: function () {
        var me = this, label = me.record ? me.record.get('name') : 'this voucher';
        Rd.util.Ui.confirm('Delete voucher', 'Delete ' + Rd.util.Ui.esc(label) + '? This cannot be undone.', function (btn) {
            if (btn !== 'yes') { return; }
            me.api().del([me.voucherId]).then(function () {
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
