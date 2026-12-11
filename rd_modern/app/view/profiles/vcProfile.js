/**
 * Profile drawer (Rd.view.profiles.pnlProfile): loads simple_view and fup_view, shows the
 * simple or the FUP editor, and posts what Classic's forms post (simple_add / simple_edit,
 * fup_edit). Notes on what the backend expects are next to collectSimple / collectFup.
 */
Ext.define('Rd.view.profiles.vcProfile', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcProfile',

    control: {
        'field': { change: 'markDirty' }
    },

    SIMPLE_TABS : ['general', 'limits', 'slots', 'advanced', 'components'],
    FUP_TABS    : ['general', 'fupspeed', 'rules', 'components'],

    init: function () {
        var me = this;
        me.keyHandler = function (e) {
            if (e.key === 'Escape' && !me.getView().getHidden()) {
                me.onCancel();
            }
        };
        document.addEventListener('keydown', me.keyHandler);
        me.ruleSeq = 0;
    },

    destroy: function () {
        document.removeEventListener('keydown', this.keyHandler);
        if (this.store) {
            this.store.un('load', this.onStoreLoad, this);
        }
        this.callParent();
    },

    api: function () {
        return Rd.getApplication().getController('cProfiles');
    },

    rights: function () {
        return this.api().currentRights;
    },

    /** May this user save with this editor? (Unknown rights: let the backend decide.) */
    canSave: function (mode) {
        var r = this.rights();
        if (!r || r.fallback) { return true; }
        if (!this.profileId) { return r.has('add'); }
        return r.has(mode === 'fup' ? 'fup' : 'edit');
    },

    // ------------------------------------------------------------ Open

    /** id: profile id, or null for a new profile. store: the list store. mode: 'simple' | 'fup' | null (pick). */
    edit: function (id, store, mode) {
        var me = this, view = me.getView(), isNew = !id, jobs, rights = me.rights(), root = me.api().isRoot();

        if (me.store && me.store !== store) {
            me.store.un('load', me.onStoreLoad, me);
        }
        if (store && me.store !== store) {
            store.on('load', me.onStoreLoad, me);
        }
        me.store     = store;
        me.profileId = id || null;
        me.record    = id && store ? store.getById(id) : null;
        me.loading   = true;
        me.simple    = {};
        me.fup       = {};

        me.lookup('form').getFields(false).forEach(function (f) { if (f.setError) { f.setError(null); } });
        me.lookup('discard').hide();
        me.lookup('modeBar').setHidden(isNew);
        me.lookup('delBtn').setHidden(isNew || !!(rights && !rights.has('delete')));
        me.lookup('addMoreRow').setHidden(!isNew);
        me.lookup('addMore').setValue(false);
        me.lookup('forSystemRow').setHidden(!root);
        me.lookup('renameHint').setHidden(true);
        me.lookup('sysWarn').setHidden(true);
        me.resetSimple();
        me.resetFup();
        me.setMode('simple', true);
        me.lookup('tabs').setActiveItem(0);
        me.renderHead();
        me.renderComponents();
        me.setDirty(false);

        view.show();
        view.setMasked({ xtype: 'loadmask', message: 'Loading…' });

        jobs = [me.api().simpleView(id || 0), me.api().loadSessionLimits()];
        if (!isNew) {
            // FUP view fails for users without the right: the FUP editor is then just not offered
            jobs.push(me.api().fupView(id).then(null, function () { return null; }));
        }
        me.loadToken = {};
        (function (token) {
            Ext.Promise.all(jobs).then(function (res) {
                if (me.loadToken !== token || view.destroyed) { return; }
                me.populate(res[0], res[1], res[2], mode);
            }, function (err) {
                if (me.loadToken !== token || view.destroyed) { return; }
                view.setMasked(false);
                me.loading = false;
                Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load this profile'));
            });
        })(me.loadToken);
    },

    populate: function (simple, limits, fup, mode) {
        var me = this, isNew = !me.profileId, fupOn, root = me.api().isRoot();

        me.simple = simple || {};
        me.fup = fup || null;
        me.lookup('fupSessions').getStore().setData(limits || []);

        me.lookup('name').setValue(isNew ? '' : (simple.name || (me.record && me.record.get('name')) || ''));
        me.lookup('forSystem').setValue(!!simple.for_system);
        me.fillSimple(me.simple);
        if (me.fup) {
            me.fillFup(me.fup);
        }
        // The backend leaves fup_enabled out when FUP is on
        fupOn = !!(me.fup && me.fup.fup_enabled === undefined);
        me.fupWasOn = fupOn;
        me.lookup('mode').getItems().getAt(1).setDisabled(!me.fup);
        me.setMode(mode === 'fup' && me.fup ? 'fup' : (mode === 'simple' ? 'simple' : (fupOn ? 'fup' : 'simple')), true);

        // Non-root users editing a system wide profile: the backend moves it into their cloud
        if (!isNew && simple.for_system && !root) {
            me.lookup('sysWarn').setHtml('<b>This profile is system wide.</b> Saving it here moves it into ' +
                Rd.util.Ui.esc(Rd.util.Session.cloudName || 'this cloud') + ', so the other clouds lose it. ' +
                'The backend does this (the Classic GUI too). Ask root to change system wide profiles.');
            me.lookup('sysWarn').show();
        }
        me.renderHead();
        me.renderComponents();
        me.getView().setMasked(false);
        me.loading = false;
        me.setDirty(false);
        if (isNew) {
            Ext.defer(function () { if (!me.destroyed) { me.lookup('name').focus(); } }, 120);
        }
    },

    /** Every list reload makes new records: pick up the fresh one (components, header). */
    onStoreLoad: function () {
        var rec;
        if (this.profileId && this.store && !this.getView().getHidden()) {
            rec = this.store.getById(this.profileId);
            if (rec) {
                this.record = rec;
                this.renderHead();
                this.renderComponents();
                this.syncName();
            }
        }
    },

    // ------------------------------------------------------------ Mode (simple / FUP editor)

    onModeChange: function (seg, v) {
        if (!this.loading && v) {
            this.setMode(v);
        }
    },

    setMode: function (mode, quiet) {
        var me = this, tabs = me.lookup('tabs'), want = mode === 'fup' ? me.FUP_TABS : me.SIMPLE_TABS,
            isNew = !me.profileId, hasSimple, active;
        me.mode = mode;
        if (me.lookup('mode').getValue() !== mode) {
            me.lookup('mode').setValue(mode);
        }
        tabs.getInnerItems().forEach(function (card) {
            var tab = card.tab || (card.getTab && card.getTab()),
                show = want.indexOf(card.getItemId()) !== -1 && !(card.getItemId() === 'components' && isNew);
            if (tab) { tab.setHidden(!show); }
        });
        active = tabs.getActiveItem();
        if (!active || want.indexOf(active.getItemId()) === -1) {
            tabs.setActiveItem(tabs.child('#general'));
        }
        hasSimple = me.hasComponent('SimpleAdd_') || me.simpleHasLimits();
        me.lookup('modeHint').setHtml(isNew ? '' : mode === 'fup' ?
            (me.fupWasOn ? 'FUP rules decide this profile\'s speeds.' :
                (hasSimple ? '<b>Saving FUP replaces the simple limits</b> (data, time, speed, time slots, sessions).' : 'Turn FUP on to use speeds and rules.')) :
            (me.fupWasOn ? '<b>This profile uses FUP.</b> Simple limits you save here apply next to the FUP settings.' : ''));
        me.syncName();
        me.lookup('saveBtn').setDisabled(!me.canSave(mode));
        me.lookup('saveBtn').setTooltip(me.canSave(mode) ? null : 'Your rights in this cloud do not allow this');
        me.lookup('saveBtn').setText(isNew ? 'Create profile' : (mode === 'fup' ? 'Save FUP' : 'Save changes'));
        if (!quiet) {
            me.renderHead();
        }
    },

    /**
     * Renaming is only safe in the simple editor of a profile that has no other components.
     * The backend's radusergroup rows link components to the profile by name:
     *   - simple_edit renames the SimpleAdd_ row (and the users, vouchers, devices and
     *     User-Profile checks) but leaves every other component on the old name;
     *   - fup_edit renames only the FupAdd_ row, and nothing else.
     * Either way the other components (FUP included) silently stop applying. So the name is
     * locked where that would happen, with the reason next to it.
     */
    syncName: function () {
        var me = this, f = me.lookup('name'), hint = me.lookup('renameHint'), others, msg = null;
        if (!me.profileId) {
            f.setReadOnly(false);
            hint.hide();
            return;
        }
        others = (me.record ? me.record.get('profile_components') || [] : []).filter(function (c) {
            return c.groupname !== 'SimpleAdd_' + me.profileId;
        });
        if (me.mode === 'fup') {
            msg = 'The name can\'t be changed in the FUP editor: the backend would not rename it on the users, vouchers and devices that use it.';
        } else if (others.length) {
            msg = 'The name is locked: this profile has other components (' + others.map(function (c) { return Rd.util.Ui.esc(c.groupname); }).join(', ') +
                ') that the backend would leave on the old name, so they would stop applying. Remove them with <b>Components</b> first and add them again after renaming.';
        }
        if (msg && f.getValue() !== (me.simple.name || f.getValue())) {
            f.setValue(me.simple.name);
        }
        f.setReadOnly(!!msg);
        hint.setHtml(msg || 'Renaming also renames the profile on the users, vouchers and devices that use it.');
        hint.setHidden(false);
    },

    hasComponent: function (prefix) {
        var me = this, list = me.record ? me.record.get('profile_components') || [] : [];
        return !!me.profileId && list.some(function (c) { return c.groupname === prefix + me.profileId; });
    },

    simpleHasLimits: function () {
        var s = this.simple || {};
        return ['speed_limit_enabled', 'time_limit_enabled', 'data_limit_enabled', 'session_limit_enabled',
            'adv_data_limit_enabled', 'adv_time_limit_enabled'].some(function (k) { return s.id && s[k] === undefined; }) ||
            [1, 2, 3].some(function (n) { return s['logintime_' + n + '_span'] && s['logintime_' + n + '_span'] !== 'disabled'; });
    },

    // ------------------------------------------------------------ Rendering

    renderHead: function () {
        var me = this, U = Rd.util.Ui, isNew = !me.profileId, d = me.record ? me.record.getData() : {},
            name = me.simple.name || d.name || ('Profile ' + me.profileId), sys = me.simple.for_system || d.for_system, html, pills = [];

        if (isNew) {
            html = '<div class="row"><div class="rd-avatar lg">' + U.icon('sliders') + '</div><div class="who"><h3>New profile</h3>' +
                '<div class="s">In ' + U.esc(Rd.util.Session.cloudName || '') + '</div></div>';
        } else {
            html = '<div class="row"><div class="rd-avatar lg">' + U.icon('sliders') + '</div>' +
                '<div class="who"><h3>' + U.esc(name) + '</h3><div class="s">' +
                (sys ? 'System wide' : U.esc(Rd.util.Session.cloudName || '')) + '</div></div>';
            if (d.data_cap_in_profile) { pills.push('Data cap'); }
            if (d.time_cap_in_profile) { pills.push('Time cap'); }
            if (me.fupWasOn) { pills.push('FUP'); }
        }
        html += '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>';
        if (pills.length) {
            html += '<div class="pills">' + pills.map(function (p) { return '<span class="rd-tag">' + U.esc(p) + '</span>'; }).join('') + '</div>';
        }
        me.lookup('head').setHtml(html);
        me.lookup('head').el.down('[data-act=close]').on('click', function () { me.onCancel(); });
    },

    renderComponents: function () {
        var me = this, U = Rd.util.Ui, list = me.record ? me.record.get('profile_components') || [] : null, own = {};
        own['SimpleAdd_' + me.profileId] = 'Simple editor';
        own['FupAdd_' + me.profileId] = 'FUP editor';
        if (!list) {
            me.lookup('componentsInfo').setHtml('<p class="rd-muted">The components show once the profile list has loaded.</p>');
            return;
        }
        me.lookup('componentsInfo').setHtml(list.length ? '<table class="rd-ctable"><thead><tr><th>Component</th><th>Priority</th><th></th></tr></thead><tbody>' +
            list.map(function (c) {
                return '<tr><td class="mono"><a class="rd-link" role="link" tabindex="0" data-comp="' + U.esc(c.groupname) + '">' + U.esc(c.groupname) + '</a></td><td class="num">' + U.esc(c.priority) + '</td><td class="rd-muted">' +
                    (own[c.groupname] ? 'Kept by the ' + own[c.groupname] : '') + '</td></tr>';
            }).join('') + '</tbody></table>' : '<p class="rd-muted">This profile has no components, so it sets no limits.</p>');
    },

    /** A component name in the Components tab opens that component (Profile components screen). */
    onComponentsInfoClick: function (e) {
        var a = e.target && e.target.closest && e.target.closest('[data-comp]');
        if (a) {
            e.preventDefault();
            this.openComponent(a.getAttribute('data-comp'));
        }
    },

    openComponent: function (name) {
        var me = this;
        if (me.dirty) {
            Rd.util.Ui.toast('Save or cancel your changes first');
            return;
        }
        me.close(true);
        Rd.getApplication().getController('cProfileComponents').openByName(name);
    },

    // ------------------------------------------------------------ Simple editor: values in and out

    resetSimple: function () {
        var me = this;
        ['data', 'time', 'speed', 'session', 'advData', 'advTime', 'dataMac', 'timeMac'].forEach(function (k) {
            me.lookup(k + (/Mac$/.test(k) ? '' : 'On')).setValue(false);
        });
        me.lookup('dataReset').setValue('daily');
        me.lookup('timeReset').setValue('daily');
        me.lookup('dataCap').setValue('hard');
        me.lookup('timeCap').setValue('hard');
        me.setAmount('data', 1, 'gb');
        me.setAmount('time', 1, 'hour');
        me.setAmount('speedUp', 1, 'mbps');
        me.setAmount('speedDown', 1, 'mbps');
        me.setAmount('advData', 1, 'gb');
        me.setAmount('advTime', 1, 'hour');
        me.lookup('sessionLimit').setValue(1);
        ['advData', 'advTime'].forEach(function (k) {
            me.lookup(k + 'PerDay').setValue(1);
            me.lookup(k + 'PerMonth').setValue(1);
        });
        [1, 2, 3].forEach(function (n) {
            me.lookup('slot' + n + 'Span').setValue('disabled');
            me.lookup('slot' + n + 'Days').setValue([]);
            me.setTime('slot' + n + 'Start', '08:00');
            me.setTime('slot' + n + 'End', '17:00');
        });
        me.syncSimple();
    },

    setAmount: function (k, amount, unit) {
        this.lookup(k + 'Amount').setValue(amount === undefined || amount === null ? 1 : Math.round(parseFloat(amount) * 100) / 100);
        if (unit) {
            this.lookup(k + 'Unit').setValue(unit);
        }
    },

    /** Time select: add the value to the options when it is not on the half hour. */
    setTime: function (ref, v) {
        var f = this.lookup(ref);
        v = Rd.view.profiles.vcProfile.hhmm(v);
        if (v && !f.getStore().findRecord('value', v, 0, false, true, true)) {
            f.setOptions(Rd.view.profiles.pnlProfile.timeOptions(v));
        }
        f.setValue(v || null);
    },

    statics: {
        /** '8:00', '08:00:00' → '08:00'. */
        hhmm: function (v) {
            var m = /^(\d{1,2}):(\d{2})/.exec(String(v || ''));
            return m ? Ext.String.leftPad(m[1], 2, '0') + ':' + m[2] : null;
        },
        /** simple_view sends min / hour / day; the editor (and Classic) use minute / hour / day. */
        timeUnit: function (u) {
            return u === 'min' ? 'minute' : (u || 'hour');
        }
    },

    /** simple_view → controls. An *_enabled key that is present (false) means off. */
    fillSimple: function (s) {
        var me = this, P = Rd.view.profiles.vcProfile, on = function (k) { return !!s.id && s[k] === undefined; };
        me.lookup('dataOn').setValue(on('data_limit_enabled'));
        if (on('data_limit_enabled')) {
            me.lookup('dataReset').setValue(s.data_reset || 'daily');
            me.lookup('dataCap').setValue(s.data_cap || 'hard');
            me.setAmount('data', s.data_amount, s.data_unit || 'gb');
            me.lookup('dataMac').setValue(!!s.data_limit_mac);
        }
        me.lookup('timeOn').setValue(on('time_limit_enabled'));
        if (on('time_limit_enabled')) {
            me.lookup('timeReset').setValue(s.time_reset || 'daily');
            me.lookup('timeCap').setValue(s.time_cap || 'hard');
            me.setAmount('time', s.time_amount, P.timeUnit(s.time_unit));
            me.lookup('timeMac').setValue(!!s.time_limit_mac);
        }
        me.lookup('speedOn').setValue(on('speed_limit_enabled'));
        if (on('speed_limit_enabled')) {
            me.setAmount('speedUp', s.speed_upload_amount, s.speed_upload_unit);
            me.setAmount('speedDown', s.speed_download_amount, s.speed_download_unit);
        }
        me.lookup('sessionOn').setValue(on('session_limit_enabled'));
        if (on('session_limit_enabled')) {
            me.lookup('sessionLimit').setValue(parseInt(s.session_limit, 10) || 1);
        }
        ['advData', 'advTime'].forEach(function (k) {
            var key = k === 'advData' ? 'adv_data' : 'adv_time';
            me.lookup(k + 'On').setValue(on(key + '_limit_enabled'));
            if (on(key + '_limit_enabled')) {
                me.setAmount(k, s[key + '_amount'], k === 'advData' ? (s[key + '_unit'] || 'gb') : P.timeUnit(s[key + '_unit']));
                me.lookup(k + 'PerMonth').setValue(parseInt(s[key + '_per_month'], 10) || 1);
                me.lookup(k + 'PerDay').setValue(parseInt(s[key + '_per_day'], 10) || 1);
            }
        });
        [1, 2, 3].forEach(function (n) {
            var span = s['logintime_' + n + '_span'] || 'disabled', days = [];
            me.lookup('slot' + n + 'Span').setValue(span);
            if (span !== 'disabled') {
                me.setTime('slot' + n + 'Start', s['logintime_' + n + '_start']);
                me.setTime('slot' + n + 'End', s['logintime_' + n + '_end']);
            }
            me.DAY_KEYS.forEach(function (d) {
                if (s['logintime_' + n + '_days_' + d]) { days.push(d); }
            });
            me.lookup('slot' + n + 'Days').setValue(days);
        });
        me.syncSimple();
    },

    DAY_KEYS: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],

    /**
     * What Classic's pnlAddEditProfile posts. The backend wants the *_enabled flags as the
     * strings 'true' / 'false'; data_limit_mac, time_limit_mac and for_system count as on when
     * present (Classic's checkboxes are left out when off). Amounts are in the unit given; time
     * units are minute / hour / day.
     *
     * Backend quirk handled here: simple_edit only knows 'hour' for the advanced time limit
     * (days are taken as minutes), so days are sent as hours.
     */
    collectSimple: function () {
        var me = this, p = {}, v = function (r) { return me.lookup(r).getValue(); }, tf = function (r) { return v(r) ? 'true' : 'false'; };
        if (me.profileId) { p.id = me.profileId; }
        p.name = String(v('name') || '').trim();
        if (me.api().isRoot() && v('forSystem')) { p.for_system = 'for_system'; }

        p.data_limit_enabled = tf('dataOn');
        p.data_reset  = v('dataReset');
        p.data_cap    = v('dataCap');
        p.data_amount = v('dataAmount');
        p.data_unit   = v('dataUnit');
        if (v('dataMac')) { p.data_limit_mac = 'data_limit_mac'; }

        p.time_limit_enabled = tf('timeOn');
        p.time_reset  = v('timeReset');
        p.time_cap    = v('timeCap');
        p.time_amount = v('timeAmount');
        p.time_unit   = v('timeUnit');
        if (v('timeMac')) { p.time_limit_mac = 'time_limit_mac'; }

        p.speed_limit_enabled   = tf('speedOn');
        p.speed_upload_amount   = v('speedUpAmount');
        p.speed_upload_unit     = v('speedUpUnit');
        p.speed_download_amount = v('speedDownAmount');
        p.speed_download_unit   = v('speedDownUnit');

        p.session_limit_enabled = tf('sessionOn');
        p.session_limit         = v('sessionLimit');

        p.adv_data_limit_enabled = tf('advDataOn');
        p.adv_data_amount       = v('advDataAmount');
        p.adv_data_unit         = v('advDataUnit');
        p.adv_data_per_day      = v('advDataPerDay');
        p.adv_data_per_month    = v('advDataPerMonth');

        p.adv_time_limit_enabled = tf('advTimeOn');
        p.adv_time_amount       = v('advTimeAmount');
        p.adv_time_unit         = v('advTimeUnit');
        if (p.adv_time_unit === 'day') {
            p.adv_time_amount = Math.round(p.adv_time_amount * 24 * 100) / 100;
            p.adv_time_unit = 'hour';
        }
        p.adv_time_per_day      = v('advTimePerDay');
        p.adv_time_per_month    = v('advTimePerMonth');

        [1, 2, 3].forEach(function (n) {
            var span = v('slot' + n + 'Span') || 'disabled';
            p['logintime_' + n + '_span'] = span;
            if (span !== 'disabled') {
                p['logintime_' + n + '_start'] = v('slot' + n + 'Start');
                p['logintime_' + n + '_end']   = v('slot' + n + 'End');
                if (span === 'specific') {
                    me.DAY_KEYS.forEach(function (d) {
                        if ((v('slot' + n + 'Days') || []).indexOf(d) !== -1) { p['logintime_' + n + '_days_' + d] = d; }
                    });
                }
            }
        });
        return p;
    },

    // ------------------------------------------------------------ FUP editor: values in and out

    resetFup: function () {
        var me = this;
        me.lookup('fupOn').setValue(false);
        me.setAmount('fupUp', 1, 'mbps');
        me.setAmount('fupDown', 1, 'mbps');
        me.lookup('burstOn').setValue(false);
        me.lookup('burstLimit').setValue(100);
        me.lookup('burstTime').setValue(100);
        me.lookup('burstThreshold').setValue(100);
        me.lookup('fupIpPool').setValue('');
        me.lookup('fupVlan').setValue(null);
        me.lookup('fupSessions').setValue(0);
        me.lookup('rules').removeAll(true, true);
        me.syncFup();
    },

    fillFup: function (f) {
        var me = this, on = f.fup_enabled === undefined;
        me.lookup('fupOn').setValue(on);
        if (f.fup_upload_amount !== undefined) {
            me.setAmount('fupUp', f.fup_upload_amount, f.fup_upload_unit);
            me.setAmount('fupDown', f.fup_download_amount, f.fup_download_unit);
        }
        me.lookup('burstOn').setValue(!!f.fup_bursting_on);
        if (f.fup_bursting_on) {
            me.lookup('burstLimit').setValue(f.fup_burst_limit);
            me.lookup('burstTime').setValue(f.fup_burst_time);
            me.lookup('burstThreshold').setValue(f.fup_burst_threshold);
        }
        me.lookup('fupIpPool').setValue(f.fup_ip_pool || '');
        me.lookup('fupVlan').setValue(f.fup_vlan ? parseInt(f.fup_vlan, 10) : null);
        me.lookup('fupSessions').setValue(f.session_limit !== undefined && f.session_limit !== null ? parseInt(f.session_limit, 10) || 0 : 0);
        me.lookup('rules').removeAll(true, true);
        (f.profile_fup_components || []).forEach(function (c) { me.addRule(c); });
        me.numberRules();
        me.syncFup();
    },

    onAddRule: function () {
        var row = this.addRule(null);
        this.markDirty();
        Ext.defer(function () { if (!row.destroyed) { row.down('#name').focus(); } }, 50);
    },

    /** One FUP rule (Classic pnlFupComponent). d: an existing profile_fup_components row, or null. */
    addRule: function (d) {
        var me = this, F = { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false }, n = ++me.ruleSeq, row,
            S = Rd.view.profiles.pnlProfile, cond = d ? d.if_condition : 'time_of_day', action = d ? d.action : 'block';
        row = me.lookup('rules').add({
            xtype   : 'container',
            cls     : 'rd-rule',
            ruleId  : d ? d.id : null,
            ruleNr  : n,
            layout  : 'auto',
            items   : [{
                xtype   : 'container',
                cls     : 'rd-fieldbtn',
                layout  : { type: 'hbox', align: 'start' },
                items   : [
                    Ext.apply({ xtype: 'textfield', itemId: 'name', label: 'Name', flex: 1, required: true,
                        autoComplete: false, value: d ? d.name : '' }, F),
                    { xtype: 'button', cls: 'rd-iconbtn rd-rule-del', iconCls: 'x-fa fa-trash', tooltip: 'Remove this rule',
                        handler: function (b) { me.removeRule(b.up('container[ruleNr]')); } }
                ]
            }, {
                xtype   : 'container',
                cls     : 'rd-form2',
                layout  : 'auto',
                items   : [
                    Ext.apply({ xtype: 'selectfield', itemId: 'if_condition', label: 'If', autoSelect: false, value: cond,
                        options: [
                            { text: 'Daily usage is over', value: 'day_usage' },
                            { text: 'Weekly usage is over', value: 'week_usage' },
                            { text: 'Monthly usage is over', value: 'month_usage' },
                            { text: 'Time of day is', value: 'time_of_day' }
                        ], listeners: { change: function (f) { me.syncRule(f.up('container[ruleNr]')); } } }, F),
                    {
                        xtype   : 'container',
                        itemId  : 'usage',
                        cls     : 'rd-form2',
                        layout  : 'auto',
                        items   : [
                            Ext.apply({ xtype: 'numberfield', itemId: 'data_amount', label: 'Amount', minValue: 0, decimals: 2, required: true,
                                value: d && d.data_amount !== null && d.data_amount !== undefined ? parseFloat(d.data_amount) : 1 }, F),
                            Ext.apply({ xtype: 'selectfield', itemId: 'data_unit', label: 'Unit', autoSelect: false,
                                options: [{ text: 'MB', value: 'mb' }, { text: 'GB', value: 'gb' }], value: (d && d.data_unit) || 'gb' }, F)
                        ]
                    }, {
                        xtype   : 'container',
                        itemId  : 'tod',
                        cls     : 'rd-form2',
                        layout  : 'auto',
                        items   : [
                            Ext.apply({ xtype: 'selectfield', itemId: 'time_start', label: 'From', autoSelect: false,
                                options: S.timeOptions(d && Rd.view.profiles.vcProfile.hhmm(d.time_start)), value: d ? Rd.view.profiles.vcProfile.hhmm(d.time_start) : '08:00', required: true }, F),
                            Ext.apply({ xtype: 'selectfield', itemId: 'time_end', label: 'To', autoSelect: false,
                                options: S.timeOptions(d && Rd.view.profiles.vcProfile.hhmm(d.time_end)), value: d ? Rd.view.profiles.vcProfile.hhmm(d.time_end) : '17:00', required: true }, F)
                        ]
                    }
                ]
            }, {
                xtype   : 'container',
                cls     : 'rd-form2',
                layout  : 'auto',
                items   : [
                    Ext.apply({ xtype: 'selectfield', itemId: 'action', label: 'Then', autoSelect: false, value: action,
                        options: [
                            { text: 'Block traffic', value: 'block' },
                            { text: 'Decrease speed by', value: 'decrease_speed' },
                            { text: 'Increase speed by', value: 'increase_speed' }
                        ], listeners: { change: function (f) { me.syncRule(f.up('container[ruleNr]')); } } }, F),
                    Ext.apply({ xtype: 'numberfield', itemId: 'action_amount', label: 'Percent (%)', minValue: 1, decimals: 0, required: true,
                        value: d && d.action_amount ? parseInt(d.action_amount, 10) : 1 }, F)
                ]
            }, {
                xtype   : 'container',
                cls     : 'rd-form2',
                layout  : 'auto',
                items   : [
                    Ext.apply({ xtype: 'textfield', itemId: 'ip_pool', label: 'IP pool', placeholder: 'Optional', autoComplete: false, value: (d && d.ip_pool) || '' }, F),
                    Ext.apply({ xtype: 'numberfield', itemId: 'vlan', label: 'VLAN', placeholder: 'Optional', minValue: 1, maxValue: 4094, decimals: 0,
                        value: d && d.vlan ? parseInt(d.vlan, 10) : null }, F)
                ]
            }]
        });
        me.syncRule(row);
        me.numberRules();
        return row;
    },

    removeRule: function (row) {
        if (row) {
            this.lookup('rules').remove(row, true);
            this.numberRules();
            this.markDirty();
        }
    },

    numberRules: function () {
        var rules = this.lookup('rules').items.getRange();
        rules.forEach(function (r, i) { r.down('#name').setLabel('Rule ' + (i + 1) + ' name'); });
        this.lookup('rulesHint').setHtml(rules.length ? 'Each rule changes the speed (or blocks) once a user passes a usage amount, or during a time of day.' :
            'No rules yet: users get the FUP speed all the time.');
    },

    syncRule: function (row) {
        var tod = row.down('#if_condition').getValue() === 'time_of_day', block = row.down('#action').getValue() === 'block';
        row.down('#usage').setHidden(tod);
        row.down('#tod').setHidden(!tod);
        row.down('#action_amount').setHidden(block);
    },

    /**
     * What Classic's pnlEditProfileFup posts. fup_enabled is 'true' / 'false'; for_system and
     * fup_bursting_on count as on when present. Rules: existing ones as edit_<id>_<field>, new
     * ones as add_<n>_<field> (the backend deletes the rules that are not sent). As in Classic,
     * a rule sends either its usage amount or its times, and the percentage only when it is
     * not a block.
     */
    collectFup: function () {
        var me = this, p = {}, v = function (r) { return me.lookup(r).getValue(); }, vlan = v('fupVlan');
        p.id   = me.profileId;
        p.name = String(v('name') || '').trim();
        if (me.api().isRoot() && v('forSystem')) { p.for_system = 'for_system'; }
        p.fup_enabled = v('fupOn') ? 'true' : 'false';
        p.fup_upload_amount     = v('fupUpAmount');
        p.fup_upload_unit       = v('fupUpUnit');
        p.fup_download_amount   = v('fupDownAmount');
        p.fup_download_unit     = v('fupDownUnit');
        if (v('burstOn')) {
            p.fup_bursting_on     = 'fup_bursting_on';
            p.fup_burst_limit     = v('burstLimit');
            p.fup_burst_time      = v('burstTime');
            p.fup_burst_threshold = v('burstThreshold');
        }
        p.fup_ip_pool   = String(v('fupIpPool') || '').trim();
        p.fup_vlan      = vlan === null || vlan === undefined ? '' : vlan;
        p.session_limit = v('fupSessions') || 0;

        me.lookup('rules').items.each(function (row) {
            var pre = row.ruleId ? 'edit_' + row.ruleId + '_' : 'add_' + row.ruleNr + '_', g = function (id) { return row.down('#' + id).getValue(); },
                rv = g('vlan');
            p[pre + 'name']         = String(g('name') || '').trim();
            p[pre + 'if_condition'] = g('if_condition');
            if (g('if_condition') === 'time_of_day') {
                p[pre + 'time_start'] = g('time_start');
                p[pre + 'time_end']   = g('time_end');
            } else {
                p[pre + 'data_amount'] = g('data_amount');
                p[pre + 'data_unit']   = g('data_unit');
            }
            p[pre + 'action'] = g('action');
            if (g('action') !== 'block') {
                p[pre + 'action_amount'] = g('action_amount');
            }
            p[pre + 'ip_pool'] = String(g('ip_pool') || '').trim();
            p[pre + 'vlan']    = rv === null || rv === undefined ? '' : rv;
        });
        return p;
    },

    // ------------------------------------------------------------ Field events

    markDirty: function (field) {
        if (this.loading) {
            return;
        }

        this.setDirty(true);
    },

    setDirty: function (on) {
        this.dirty = on;
        this.lookup('dirtyFlag').setHidden(!on);
    },

    onToggle: function (t, on) {
        var me = this, ref = t.getReference(), U = Rd.util.Ui;
        // Basic and advanced data / time limits exclude each other (Classic switches the other off)
        var other = { dataOn: 'advDataOn', advDataOn: 'dataOn', timeOn: 'advTimeOn', advTimeOn: 'timeOn' }[ref];
        if (on && other && !me.loading && me.lookup(other).getValue()) {
            me.lookup(other).setValue(false);
            U.toast('Switched the ' + (/^adv/.test(other) ? 'advanced ' : 'basic ') + (/ata/.test(other) ? 'data' : 'time') + ' limit off');
        }
        me.syncSimple();
        me.syncFup();
    },

    onSegChange: function () {
        this.syncSimple();
        this.markDirty();
    },

    onPerDay: function (f) {
        var k = f.getReference().replace('PerDay', ''), m = this.lookup(k + 'PerMonth');
        if ((m.getValue() || 0) < (f.getValue() || 0)) { m.setValue(f.getValue()); }
    },

    onPerMonth: function (f) {
        var k = f.getReference().replace('PerMonth', ''), d = this.lookup(k + 'PerDay');
        if ((d.getValue() || 0) > (f.getValue() || 0)) { d.setValue(f.getValue()); }
    },

    syncSimple: function () {
        var me = this, v = function (r) { return me.lookup(r).getValue(); };
        ['data', 'time'].forEach(function (k) {
            var topUp = v(k + 'Reset') === 'top_up';
            me.lookup(k + 'Box').setHidden(!v(k + 'On'));
            me.lookup(k + 'TopUp').setHidden(!topUp);
            me.lookup(k + 'AmountRow').setHidden(topUp);
            me.lookup(k + 'CapRow').setHidden(topUp);
            me.lookup(k + 'MacRow').setHidden(topUp);
        });
        ['speed', 'session', 'advData', 'advTime'].forEach(function (k) {
            me.lookup(k + 'Box').setHidden(!v(k + 'On'));
        });
        [1, 2, 3].forEach(function (n) {
            var span = v('slot' + n + 'Span') || 'disabled';
            me.lookup('slot' + n + 'Box').setHidden(span === 'disabled');
            me.lookup('slot' + n + 'DaysRow').setHidden(span !== 'specific');
        });
    },

    syncFup: function () {
        var me = this, on = me.lookup('fupOn').getValue();
        me.lookup('fupBox').setHidden(!on);
        me.lookup('burstBox').setHidden(!me.lookup('burstOn').getValue());
        me.lookup('rules').setDisabled(!on);
        me.lookup('addRuleBtn').setDisabled(!on);
    },

    // ------------------------------------------------------------ Save

    /** Checks the visible, switched on parts of the current editor. Returns false and shows the first problem. */
    validate: function () {
        var me = this, bad = [], v = function (r) { return me.lookup(r).getValue(); },
            need = function (f, ok, msg) {
                if (!ok) { f.setError(msg); bad.push(f); }
            },
            num = function (f, min, max) {
                var x = f.getValue();
                need(f, x !== null && x !== undefined && x !== '' && x >= min && x <= max, 'From ' + min + ' to ' + max);
            };

        me.lookup('form').getFields(false).forEach(function (f) { if (f.setError) { f.setError(null); } });
        need(me.lookup('name'), !!String(v('name') || '').trim(), 'Name this profile');

        if (me.mode === 'simple') {
            if (v('dataOn') && v('dataReset') !== 'top_up') { num(me.lookup('dataAmount'), 1, 999); }
            if (v('timeOn') && v('timeReset') !== 'top_up') { num(me.lookup('timeAmount'), 1, 120); }
            if (v('speedOn')) { num(me.lookup('speedUpAmount'), 0.01, 1023); num(me.lookup('speedDownAmount'), 0.01, 1023); }
            if (v('sessionOn')) { num(me.lookup('sessionLimit'), 1, 120); }
            if (v('advDataOn')) { num(me.lookup('advDataAmount'), 1, 999); }
            if (v('advTimeOn')) { num(me.lookup('advTimeAmount'), 1, 120); }
            [1, 2, 3].forEach(function (n) {
                var span = v('slot' + n + 'Span');
                if (span && span !== 'disabled') {
                    need(me.lookup('slot' + n + 'Start'), !!v('slot' + n + 'Start'), 'Pick a time');
                    need(me.lookup('slot' + n + 'End'), !!v('slot' + n + 'End'), 'Pick a time');
                    if (span === 'specific' && !(v('slot' + n + 'Days') || []).length) {
                        bad.push(me.lookup('slot' + n + 'Start'));
                        Rd.util.Ui.toast('Slot ' + n + ': pick at least one day');
                    }
                }
            });
        } else if (v('fupOn')) {
            num(me.lookup('fupUpAmount'), 0.01, 1023);
            num(me.lookup('fupDownAmount'), 0.01, 1023);
            if (v('burstOn')) {
                num(me.lookup('burstLimit'), 1, 200);
                num(me.lookup('burstTime'), 1, 600);
                num(me.lookup('burstThreshold'), 1, 200);
            }
            if (v('fupVlan') !== null && v('fupVlan') !== undefined && v('fupVlan') !== '') { num(me.lookup('fupVlan'), 1, 4094); }
            me.lookup('rules').items.each(function (row) {
                var g = function (id) { return row.down('#' + id); };
                need(g('name'), !!String(g('name').getValue() || '').trim(), 'Name this rule');
                if (g('if_condition').getValue() === 'time_of_day') {
                    need(g('time_start'), !!g('time_start').getValue(), 'Pick a time');
                    need(g('time_end'), !!g('time_end').getValue(), 'Pick a time');
                } else {
                    num(g('data_amount'), 0.01, 1048576);
                }
                if (g('action').getValue() !== 'block') { num(g('action_amount'), 1, 1000); }
                if (g('vlan').getValue() !== null && g('vlan').getValue() !== undefined && g('vlan').getValue() !== '') { num(g('vlan'), 1, 4094); }
            });
        }
        if (bad.length) {
            me.showField(bad[0]);
            return false;
        }
        return true;
    },

    showField: function (f) {
        var card = f.up('[itemId=general],[itemId=limits],[itemId=slots],[itemId=advanced],[itemId=fupspeed],[itemId=rules]');
        if (card) { this.lookup('tabs').setActiveItem(card); }
    },

    showFirstError: function () {
        var bad = this.lookup('form').getFields(false).filter(function (f) { return f.getError && f.getError(); })[0];
        if (bad) { this.showField(bad); }
    },

    onSave: function () {
        var me = this, api = me.api(), isNew = !me.profileId, btn = me.lookup('saveBtn'), job, p, name, fupOff;
        if (!me.validate()) {
            return;
        }
        if (me.mode === 'fup') {
            p = me.collectFup();
            fupOff = me.fupWasOn && p.fup_enabled === 'false';
            job = api.fupEdit(p);
        } else {
            p = me.collectSimple();
            job = isNew ? api.simpleAdd(p) : api.simpleEdit(p);
        }
        name = p.name;
        btn.disable();
        job.then(function () {
            btn.enable();
            api.changed();
            Rd.util.Ui.toast(isNew ? 'Created profile ' + name : (fupOff ? 'Switched FUP off for ' + name : 'Saved ' + name));
            me.setDirty(false);
            if (me.store) { me.store.load(); }
            if (isNew && me.lookup('addMore').getValue()) {
                // Classic's "Add multiple": keep the drawer, start the next one
                me.loading = true;
                me.lookup('name').setValue('');
                me.loading = false;
                me.setDirty(false);
                me.lookup('tabs').setActiveItem(0);
                me.lookup('name').focus();
                return;
            }
            me.close();
        }, function (err) {
            btn.enable();
            Rd.util.Ui.markErrors(me.lookup('form'), err);
            me.showFirstError();
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not save'));
        });
    },

    onDelete: function () {
        var me = this, U = Rd.util.Ui, label = me.simple.name || (me.record && me.record.get('name')) || 'this profile',
            sys = me.simple.for_system;
        U.confirm('Delete profile', 'Delete <b>' + U.esc(label) + '</b>? This cannot be undone.' +
            (sys ? '<br><br><b>It is system wide</b>: deleting removes it from every cloud.' : ''), function (btn) {
            if (btn !== 'yes') { return; }
            me.api().del([me.profileId]).then(function () {
                U.toast('Deleted ' + label);
                me.api().changed();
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
