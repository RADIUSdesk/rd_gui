Ext.define('Rd.view.permanentUsers.vcPermanentUser', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcPermanentUser',

    control: {
        'field': { change: 'markDirty' }
    },

    BASIC_TEXT: ['static_ip', 'mac_address', 'extra_name', 'extra_value', 'site', 'ppsk'],
    PERSONAL  : ['name', 'surname', 'phone', 'email', 'address'],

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

    pu: function () {
        return Rd.getApplication().getController('cPermanentUsers');
    },

    // ------------------------------------------------------------ Open

    /** id: user id, or null for a new user. store: the list store (for the header and refresh). */
    edit: function (id, store, tab) {
        var me = this, view = me.getView(), isNew = !id, form = me.lookup('form'), jobs,
            rights = me.pu().currentRights;

        if (me.store && me.store !== store) {
            me.store.un('load', me.onStoreLoad, me);
        }
        if (store && me.store !== store) {
            store.on('load', me.onStoreLoad, me);
        }
        me.store    = store;
        me.userId   = id || null;
        me.record   = id && store ? store.getById(id) : null;
        me.basic    = {};
        me.personal = {};
        me.loading  = true;

        form.reset(true);
        form.getFields(false).forEach(function (f) { if (f.setError) { f.setError(null); } });
        me.lookup('newOnly').setHidden(!isNew);
        // Respect the rights from menu-for-grid (same as the Classic toolbar)
        me.lookup('delBtn').setHidden(isNew || !!(rights && !rights.has('delete')));
        me.lookup('adminStateRow').setHidden(!!(rights && !rights.has('admin_state')));
        (function (row, hide) {
            row.setHidden(hide);
            if (row.previousSibling()) { row.previousSibling().setHidden(hide); }     // its section title
        })(me.lookup('newPassword').up('container'), !!(rights && !rights.has('password')));
        me.setTabHidden(me.lookup('statusTab'), isNew);
        me.setTabHidden(me.lookup('usageTab'), isNew);
        me.usageFor = null;
        me.lookup('saveBtn').setText(isNew ? 'Create user' : 'Save changes');
        me.lookup('tabs').setActiveItem(tab === 'status' && !isNew ? me.lookup('statusTab') : 0);
        me.lookup('discard').hide();
        me.setDirty(false);
        me.lookup('alwaysActive').setValue(true);
        me.lookup('dates').setHidden(true);
        me.lookup('fromDate').setValue(new Date());
        me.lookup('toDate').setValue(Ext.Date.add(new Date(), Ext.Date.YEAR, 1));
        me.lookup('dataCap').setHidden(true);
        me.lookup('timeCap').setHidden(true);
        me.lookup('newPassword').setValue('');
        me.lookup('sessionLimit').setValue(0);      // No Limit, as Classic starts
        me.renderHead();
        me.renderStatus();

        view.show();
        view.setMasked({ xtype: 'loadmask', message: 'Loading…' });

        me.wantVlan = 0;
        jobs = [me.pu().loadLookups(), me.pu().sessionLimits()];
        if (!isNew) {
            jobs.push(me.pu().viewBasic(id), me.pu().viewPersonal(id));
        }
        me.loadToken = {};
        (function (token) {
            Ext.Promise.all(jobs).then(function (res) {
                if (me.loadToken !== token || view.destroyed) { return; }
                me.lookup('sessionLimit').getStore().setData(res[1]);
                me.lookup('sessionLimit').setValue(0);     // populate sets the user's own
                me.populate(res[0], res[2] || {}, res[3] || {});
            }, function (err) {
                if (me.loadToken !== token || view.destroyed) { return; }
                view.setMasked(false);
                me.loading = false;
                Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load this user'));
            });
        })(me.loadToken);
    },

    populate: function (lk, basic, personal) {
        var me = this, isNew = !me.userId, form = me.lookup('form'), U = Rd.util.Ui, always, values = {};

        me.basic = basic;
        me.personal = personal;
        me.lookup('realm').getStore().setData(lk.realms);
        me.lookup('profile').getStore().setData(lk.profiles);

        if (!isNew) {
            Ext.Array.each(['realm_id', 'profile_id', 'data_cap_type', 'time_cap_type'].concat(me.BASIC_TEXT), function (k) {
                if (basic[k] !== undefined && basic[k] !== null) { values[k] = basic[k]; }
            });
            Ext.Array.each(me.PERSONAL, function (k) {
                if (personal[k] !== undefined && personal[k] !== null) { values[k] = personal[k]; }
            });
            me.wantVlan = parseInt(basic.realm_vlan_id, 10) || 0;      // Set once the realm's VLANs are in (onRealmChange)
            values.session_limit = parseInt(basic.session_limit, 10) || 0;
            form.setValues(values);
            always = basic.always_active === undefined ? true : !!basic.always_active && basic.always_active !== '0';
            me.lookup('alwaysActive').setValue(always);
            me.lookup('dates').setHidden(always);
            if (basic.from_date) { me.lookup('fromDate').setValue(U.parseDate(basic.from_date)); }
            if (basic.to_date)   { me.lookup('toDate').setValue(U.parseDate(basic.to_date)); }
            me.showAdminState(basic.admin_state);
        } else if (lk.realms.length === 1) {
            me.lookup('realm').setValue(lk.realms[0].id);
        }
        me.onProfileChange();
        if (!isNew) {
            // Caps come after the profile so they are not overwritten by its defaults.
            if (basic.data_cap_type) { me.lookup('dataCap').setValue(basic.data_cap_type); }
            if (basic.time_cap_type) { me.lookup('timeCap').setValue(basic.time_cap_type); }
        }
        me.renderHead();
        me.renderStatus();
        me.getView().setMasked(false);
        me.loading = false;
        me.setDirty(false);
        if (isNew) {
            Ext.defer(function () { me.lookup('username').focus(); }, 300);
        }
    },

    /** Every list reload makes new records: pick up the fresh one so the header and Status tab stay current. */
    onStoreLoad: function () {
        var rec;
        if (this.userId && this.store && !this.getView().getHidden()) {
            rec = this.store.getById(this.userId);
            if (rec) {
                this.record = rec;
                this.renderHead();
                this.renderStatus();
                this.showAdminState(this.record.get('admin_state'));
            }
        }
    },

    /** Usage tab: point the graph at this user the first time the tab is opened for it. */
    onUsageTab: function () {
        var me = this, name = me.record ? me.record.get('username') : (me.basic && me.basic.username);
        if (!me.userId || !name || me.usageFor === name) {
            return;
        }
        me.usageFor = name;
        me.lookup('usage').setTarget('permanent', name);
    },

    setTabHidden: function (card, hidden) {
        var tab = card.tab || (card.getTab && card.getTab());
        if (tab) { tab.setHidden(hidden); }
    },

    // ------------------------------------------------------------ Rendering

    renderHead: function () {
        var me = this, U = Rd.util.Ui, isNew = !me.userId, d = me.record ? me.record.getData() : {}, name, sub, html;

        if (isNew) {
            html = '<div class="row"><div class="rd-avatar lg">' + U.icon('plus') + '</div><div class="who"><h3>New permanent user</h3>' +
                '<div class="s">In ' + U.esc(Rd.util.Session.cloudName || '') + '</div></div>';
        } else {
            name = U.displayName(Ext.apply({}, me.personal, d)) || ('User ' + me.userId);
            sub  = d.username ? '<span class="mono">' + U.esc(d.username) + '</span>' + (d.realm ? ' · ' + U.esc(d.realm) : '') : '&nbsp;';
            html = '<div class="row"><div class="rd-avatar lg">' + U.esc(U.initials(name)) + '</div>' +
                '<div class="who"><h3>' + U.esc(name) + '</h3><div class="s">' + sub + '</div></div>';
        }
        html += '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>';
        if (!isNew && me.record) {
            html += '<div class="pills">' + U.pill(U.stateOf(d)) + (d.profile ? '<span class="rd-tag">' + U.esc(d.profile) + '</span>' : '') + '</div>';
        }
        me.lookup('head').setHtml(html);
        me.lookup('head').el.down('[data-act=close]').on('click', function () { me.onCancel(); });
    },

    renderStatus: function () {
        var me = this, U = Rd.util.Ui, d = me.record ? me.record.getData() : null, row;
        if (!d) {
            me.lookup('statusInfo').setHtml(me.userId ? '<p class="rd-muted">Status shows once the user list has loaded.</p>' : '');
            return;
        }
        row = function (k, v) { return '<dt>' + k + '</dt><dd>' + v + '</dd>'; };
        me.lookup('statusInfo').setHtml(
            '<div class="rd-section-t">Right now</div><dl class="rd-dl">' +
            row('Status', U.pill(U.stateOf(d))) +
            row('Last accepted', d.last_accept_time_in_words ? U.esc(d.last_accept_time_in_words) +
                (d.last_accept_nas ? ' <span class="rd-muted">· ' + U.esc(d.last_accept_nas) + '</span>' : '') : '<span class="rd-muted">Never</span>') +
            row('Last rejected', d.last_reject_time_in_words ? U.esc(d.last_reject_time_in_words) +
                (d.last_reject_message ? ' <span class="rd-muted">· ' + U.esc(d.last_reject_message) + '</span>' : '') : '<span class="rd-muted">Never</span>') +
            row('Data used', U.usageHtml(d.perc_data_used, d.perc_data_used === null || d.perc_data_used === undefined ? 'No cap' : null, true)) +
            row('Time used', U.usageHtml(d.perc_time_used, d.perc_time_used === null || d.perc_time_used === undefined ? 'No cap' : null, true)) +
            row('Owner', d.owner ? U.esc(d.owner) : '<span class="rd-muted">—</span>') +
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

    selectedProfile: function () {
        var sel = this.lookup('profile'), v = sel.getValue();
        return v === null || v === undefined || v === '' ? null : sel.getStore().getById(v);
    },

    onProfileChange: function () {
        var p = this.selectedProfile();
        this.lookup('dataCap').setHidden(!(p && p.get('data_cap_in_profile')));
        this.lookup('timeCap').setHidden(!(p && p.get('time_cap_in_profile')));
    },

    /** The VLAN list is the realm's (Classic's cmbRealmVlans): load it for the realm picked. */
    onRealmChange: function (f, realmId) {
        var me = this, vlan = me.lookup('vlan'), keep = me.loading ? me.wantVlan : (vlan.getValue() || 0), token = {};
        me.vlanToken = token;
        me.pu().realmVlans(realmId).then(function (list) {
            var wasLoading = me.loading;
            if (me.vlanToken !== token || vlan.destroyed) { return; }
            vlan.getStore().setData(list);
            me.loading = true;      // Not a change of the user's
            vlan.setValue(Ext.Array.findBy(list, function (v) { return v.id === keep; }) ? keep : 0);
            me.loading = wasLoading;
        });
    },

    onAlwaysActive: function (f, v) {
        this.lookup('dates').setHidden(!!v);
    },

    // ------------------------------------------------------------ Save

    collectBasic: function () {
        var me = this, p = {}, form = me.lookup('form'), prof = me.selectedProfile(), from, to;
        p.realm_id   = me.lookup('realm').getValue();
        p.profile_id = me.lookup('profile').getValue();
        if (prof && prof.get('data_cap_in_profile')) { p.data_cap_type = me.lookup('dataCap').getValue(); }
        if (prof && prof.get('time_cap_in_profile')) { p.time_cap_type = me.lookup('timeCap').getValue(); }
        if (me.lookup('alwaysActive').getValue()) {
            p.always_active = 'always_active';
        } else {
            from = me.lookup('fromDate').getValue();
            to   = me.lookup('toDate').getValue();
            p.from_date = from ? Ext.Date.format(from, 'Y-m-d') : '';
            p.to_date   = to ? Ext.Date.format(to, 'Y-m-d') : '';
        }
        Ext.Array.each(me.BASIC_TEXT, function (k) {
            p[k] = form.down('field[name=' + k + ']').getValue() || '';
        });
        p.realm_vlan_id = me.lookup('vlan').getValue() || 0;          // 0 is the Default VLAN, as Classic sends it
        p.session_limit = me.lookup('sessionLimit').getValue() || 0;  // 0 is No Limit
        return p;
    },

    collectPersonal: function () {
        var me = this, form = me.lookup('form'), p = {};
        Ext.Array.each(me.PERSONAL, function (k) {
            p[k] = form.down('field[name=' + k + ']').getValue() || '';
        });
        p.language = me.personal.language || '4_4';
        return p;
    },

    validate: function () {
        var me = this, ok = true, isNew = !me.userId, req = function (ref, msg) {
            var f = me.lookup(ref);
            if (!String(f.getValue() || '').trim()) { f.setError(msg); ok = false; }
        };
        me.lookup('form').getFields(false).forEach(function (f) { if (f.setError) { f.setError(null); } });
        if (isNew) {
            req('username', 'Enter a username');
            req('password', 'Enter a password');
        }
        req('realm', 'Pick a realm');
        req('profile', 'Pick a profile');
        if (!me.lookup('alwaysActive').getValue()) {
            if (!me.lookup('fromDate').getValue()) { me.lookup('fromDate').setError('Pick a start date'); ok = false; }
            if (!me.lookup('toDate').getValue()) { me.lookup('toDate').setError('Pick an end date'); ok = false; }
        }
        if (!me.lookup('form').down('field[name=email]').validate()) { ok = false; }
        if (!ok) { me.showFirstError(); }
        return ok;
    },

    showFirstError: function () {
        var tabs = this.lookup('tabs'), bad = this.lookup('form').getFields(false).filter(function (f) {
            return f.getError && f.getError();
        })[0], card;
        if (bad) {
            card = bad.up('[itemId=account],[itemId=personal],[itemId=advanced]');
            if (card) { tabs.setActiveItem(card); }
        }
    },

    onSave: function () {
        var me = this, S = me.pu(), isNew = !me.userId, btn = me.lookup('saveBtn'), basic, personal, job, label;
        if (!me.validate()) {
            return;
        }
        basic = me.collectBasic();
        personal = me.collectPersonal();
        btn.disable();

        if (isNew) {
            label = me.lookup('username').getValue();
            job = S.add(Ext.apply({
                username     : me.lookup('username').getValue(),
                password     : me.lookup('password').getValue()
            // The backend stores active=0 when the flag is missing, so new users are always sent enabled;
            // access is controlled with the admin state only.
            }, Ext.apply(basic, personal, { active: 'active' })));
        } else {
            label = me.record ? me.record.get('username') : 'user';
            job = S.editBasic(me.userId, basic).then(function () {
                return S.editPersonal(me.userId, personal);
            });
        }

        job.then(function () {
            btn.enable();
            Rd.util.Ui.toast((isNew ? 'Created ' : 'Saved ') + label);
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


    /** Show the admin state without firing a change. Expired is set by the system, so no segment is pressed. */
    showAdminState: function (state) {
        var seg = this.lookup('adminState'), U = Rd.util.Ui;
        state = String(state || 'active').toLowerCase();
        this.adminLoading = true;
        seg.setValue(state === 'expired' ? null : state);
        this.adminLoading = false;
        this.lookup('adminStateText').setHtml('<div class="t">Admin state</div><div class="s">' + (state === 'expired' ?
            'Expired (set by the system); pick a state to change it' : 'Suspended and terminated users are rejected') + '</div>');
        this.adminState = state;
    },

    onAdminState: function (seg, value) {
        var me = this, prev = me.adminState;
        if (me.loading || me.adminLoading || !me.userId || !value || value === prev) { return; }
        me.pu().changeAdminState([me.userId], value).then(function () {
            me.adminState = value;
            Rd.util.Ui.toast('Admin state: ' + Rd.util.Ui.STATES[value][1]);
            if (me.store) { me.store.load(); }
        }, function (err) {
            me.showAdminState(prev);
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not change the admin state'));
        });
    },

    onSetPassword: function () {
        var me = this, f = me.lookup('newPassword'), pw = (f.getValue() || '').trim();
        if (!pw) {
            f.setError('Enter the new password');
            return;
        }
        f.setError(null);
        me.pu().changePassword(me.userId, pw).then(function () {
            f.setValue('');
            Rd.util.Ui.toast('Password changed');
        }, function (err) {
            Rd.util.Ui.markErrors(me.getView(), err);
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not change the password'));
        });
    },

    onDelete: function () {
        var me = this, label = me.record ? me.record.get('username') : 'this user';
        Rd.util.Ui.confirm('Delete user', 'Delete ' + Rd.util.Ui.esc(label) + '? This cannot be undone.', function (btn) {
            if (btn !== 'yes') { return; }
            me.pu().del([me.userId]).then(function () {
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
            this.redirectTo(this.pu().listHash());
        }
    }
});
