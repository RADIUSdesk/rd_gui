/**
 * Settings drawer. Loads settings_view.json, and saves with exactly the parameters the
 * Classic form (winDashboardSettings) posts. Like Classic, fields that are switched off
 * (disabled) are not sent, and the backend then clears those settings.
 */
Ext.define('Rd.view.settings.vcSettings', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcSettings',

    control: {
        'field'     : { change: 'markDirty' }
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
        this.callParent();
    },

    cs: function () {
        return Rd.getApplication().getController('cSettings');
    },

    // ------------------------------------------------------------ Open / load

    start: function () {
        var me = this, view = me.getView(), S = Rd.util.Session, token = {};
        me.loadToken = token;
        me.loading = true;
        me.setDirty(false);
        me.lookup('discard').hide();
        me.lookup('tabs').setActiveItem(0);
        me.renderHead();
        me.lookup('apiKey').setHtml(Rd.util.Ui.esc(S.data && S.data.token || ''));
        me.lookup('cloud').setOptions((S.clouds || []).map(function (c) { return { text: c.name, value: c.id }; }));
        me.lookup('logoFile').setValue(null);
        view.show();
        view.setMasked({ xtype: 'loadmask', message: 'Loading settings…' });

        me.cs().load().then(function (r) {
            if (me.loadToken !== token || view.destroyed) { return; }
            me.populate(r.data, r.timezones);
        }, function (err) {
            if (me.loadToken !== token || view.destroyed) { return; }
            view.setMasked(false);
            me.loading = false;
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load your settings'));
        });
    },

    renderHead: function () {
        var me = this, U = Rd.util.Ui, d = Rd.util.Session.data || {}, u = d.user || {};
        me.lookup('head').setHtml('<div class="row"><div class="rd-avatar lg">' + '<i class="x-fa fa-cog"></i>' + '</div>' +
            '<div class="who"><h3>Settings</h3><div class="s">' + U.esc(u.username || '') + ' · your own preferences</div></div>' +
            '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>');
        me.lookup('head').el.down('[data-act=close]').on('click', function () { me.onCancel(); });
    },

    populate: function (d, timezones) {
        var me = this, ov = d['overviews_to_include[]'] || [], tz = me.lookup('timezone');

        me.orig = d;
        tz.getStore().setData(timezones);
        tz.setValue(d.timezone_id || null);
        me.lookup('cloud').setValue(d.cloud_id || Rd.util.Session.cloudId);
        me.lookup('ovMesh').setValue(ov.indexOf('meshdesk_overview') !== -1);
        me.lookup('ovRadius').setValue(ov.indexOf('radius_overview') !== -1);
        me.lookup('compact').setValue(!!d.compact_view);

        me.lookup('wlActive').setValue(!!d.wl_active && d.wl_active !== '0');
        me.lookup('wlHeader').setValue(d.wl_header || '');
        me.lookup('wlBg').setValue(me.toColor(d.wl_h_bg, '#ffffff'));
        me.lookup('wlFg').setValue(me.toColor(d.wl_h_fg, '#4b4c4c'));
        me.lookup('wlFooter').setValue(d.wl_footer || '');
        me.lookup('wlImgActive').setValue(d.wl_img_active === true || d.wl_img_active === 'wl_img_active' || d.wl_img_active == 1);
        me.lookup('logoImg').setHtml(d.wl_img ? '<img src="' + Rd.util.Ui.esc(d.wl_img) + '" alt="Current logo">' : '<span class="rd-muted">No logo</span>');

        me.lookup('email').setValue(d.email || '');
        me.lookup('alertActive').setValue(!!d.alert_activate);
        me.lookup('alertFreq').setValue(d.alert_frequency || 1);

        me.loadRealms(d.cloud_id, d.realm_id);
        me.syncEnabled();
        me.updatePreview();
        me.getView().setMasked(false);
        me.loading = false;
        me.setDirty(false);
    },

    /** 'fff' / 'ffffff' / '#ffffff' → '#ffffff' (what <input type=color> needs) */
    toColor: function (v, def) {
        v = String(v || '').replace('#', '').trim();
        if (/^[0-9a-f]{3}$/i.test(v)) {
            v = v.replace(/(.)/g, '$1$1');
        }
        return /^[0-9a-f]{6}$/i.test(v) ? '#' + v.toLowerCase() : def;
    },

    loadRealms: function (cloudId, value) {
        var me = this, sel = me.lookup('realm');
        if (!cloudId) {
            return;
        }
        me.cs().loadRealms(cloudId).then(function (items) {
            if (sel.destroyed) { return; }
            var was = me.loading;
            me.loading = true;
            sel.setOptions(items.map(function (r) { return { text: r.name, value: r.id }; }));
            sel.setValue(value !== undefined && value !== null ? value : (items[0] ? items[0].id : null));
            me.loading = was;
        });
    },

    // ------------------------------------------------------------ Field logic (same rules as Classic)

    syncEnabled: function () {
        var me = this, wl = me.lookup('wlActive').getValue(), img = me.lookup('wlImgActive').getValue(),
            hasEmail = !!(me.lookup('email').getValue() || '').trim(), alerts = me.lookup('alertActive').getValue();

        // White labeling: everything follows Activate; the file picker also needs Include logo
        ['wlHeader', 'wlBg', 'wlFg', 'wlFooter', 'wlImgActive'].forEach(function (r) { me.lookup(r).setDisabled(!wl); });
        me.lookup('logoFile').setDisabled(!(wl && img));
        me.lookup('wlBody').toggleCls('rd-off', !wl);

        // Alerts need an email; the frequency needs alerts on
        me.lookup('alertActive').setDisabled(!hasEmail);
        me.lookup('alertRow').toggleCls('rd-off', !hasEmail);
        me.lookup('alertFreq').setDisabled(!(hasEmail && alerts));

        // Default realm only with the RADIUS data usage overview
        me.lookup('realmRow').setHidden(!me.lookup('ovRadius').getValue());
    },

    onWlActive: function () { this.syncEnabled(); },
    onWlImgActive: function () { this.syncEnabled(); },
    onAlertToggle: function () { this.syncEnabled(); },
    onEmailChange: function () { this.syncEnabled(); },
    onRadiusToggle: function () { this.syncEnabled(); },

    onCloudChange: function (f, v) {
        if (!this.loading) {
            this.loadRealms(v, null);
        }
    },

    onLogoPick: function () {
        this.markDirty();
    },

    updatePreview: function () {
        var me = this, U = Rd.util.Ui;
        me.lookup('wlPreview').setHtml('<div class="bar" style="background:' + U.esc(me.lookup('wlBg').getValue() || '#ffffff') +
            ';color:' + U.esc(me.lookup('wlFg').getValue() || '#000000') + '">' + U.esc(me.lookup('wlHeader').getValue() || 'Header') + '</div>');
    },

    markDirty: function (field) {
        var ref = field && field.getReference && field.getReference();
        if (ref === 'wlBg' || ref === 'wlFg' || ref === 'wlHeader') {
            this.updatePreview();
        }
        if (this.loading) {
            return;
        }
        this.setDirty(true);
    },

    setDirty: function (on) {
        this.dirty = on;
        this.lookup('dirtyFlag').setHidden(!on);
    },

    onCopyKey: function () {
        var k = (Rd.util.Session.data && Rd.util.Session.data.token) || '';
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(k).then(function () { Rd.util.Ui.toast('API key copied'); },
                function () { Rd.util.Ui.toast('Could not copy: select the key and copy it'); });
        } else {
            Rd.util.Ui.toast('Could not copy: select the key and copy it');
        }
    },

    // ------------------------------------------------------------ Save

    /** The same fields the Classic form posts (disabled ones are left out, as a form does). */
    collect: function () {
        var me = this, p = {}, ov = [], v = function (r) { return me.lookup(r).getValue(); },
            hex = function (r) { return String(v(r) || '').replace('#', ''); };

        if (v('ovRadius')) { ov.push('radius_overview'); }
        if (v('ovMesh'))   { ov.push('meshdesk_overview'); }
        p['overviews_to_include[]'] = ov.length ? ov : '';
        p.cloud_id          = v('cloud');
        p.changed_cloud_id  = v('cloud');
        if (v('ovRadius') && v('realm') !== null && v('realm') !== undefined) {
            p.realm_id = v('realm');
        }
        p.timezone_id = v('timezone');
        if (v('compact')) {
            p.compact_view = 'compact_view';
        }

        if (v('wlActive')) {
            p.wl_active     = 'on';
            p.wl_header     = v('wlHeader') || '';
            p.wl_h_bg       = hex('wlBg');
            p.wl_h_fg       = hex('wlFg');
            p.wl_footer     = v('wlFooter') || '';
            if (v('wlImgActive')) {
                p.wl_img_active = 'on';
            }
        }
        p.wl_img_file = (me.orig && me.orig.wl_img_file) || '';

        p.email = (v('email') || '').trim();
        if (p.email && v('alertActive')) {
            p.alert_activate  = 'alert_activate';
            p.alert_frequency = v('alertFreq');
        }
        return p;
    },

    validate: function () {
        var me = this, bad = null, freq;
        ['cloud', 'timezone', 'email'].forEach(function (r) {
            var f = me.lookup(r);
            if (!f.validate() && !bad) { bad = f; }
        });
        freq = me.lookup('alertFreq');
        if (!freq.getDisabled()) {
            var n = freq.getValue();
            if (!(n >= 1 && n <= 12)) {
                freq.setError('Enter 1 to 12');
                bad = bad || freq;
            }
        }
        if (bad) {
            me.lookup('tabs').setActiveItem(bad.up('#overviews') || bad.up('#wl') || bad.up('#alerts') || 0);
            bad.focus();
        }
        return !bad;
    },

    onSave: function () {
        var me = this, view = me.getView(), S = Rd.util.Session, files, file = null, params;
        if (!me.validate()) {
            return;
        }
        params = me.collect();
        files = me.lookup('logoFile').getFiles && me.lookup('logoFile').getFiles();
        if (!me.lookup('logoFile').getDisabled() && files && files.length) {
            file = files[0];
        }
        view.setMasked({ xtype: 'loadmask', message: 'Saving…' });
        me.cs().save(params, file).then(function (j) {
            view.setMasked(false);
            // settings_submit answers with the white label now in force (as Classic uses it)
            if (S.data && j && j.data && j.data.hName !== undefined) {
                S.data.white_label = j.data;
                Ext.fireEvent('rdbranding');
            }
            // Compact view folds the side menu (data.compact is what login / check_token send)
            if (S.data && !!S.data.compact !== !!params.compact_view) {
                S.data.compact = !!params.compact_view;
                Ext.fireEvent('rdcompact', S.data.compact);
            }
            // New default cloud is used from the next sign-in / reload, as in Classic
            if (S.data && S.data.user) {
                S.data.user.cloud_id   = params.cloud_id;
                S.data.user.timezone_id = params.timezone_id;
            }
            me.setDirty(false);
            Rd.util.Ui.toast('Settings saved');
            me.close();
        }, function (err) {
            view.setMasked(false);
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not save your settings'));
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

    /** silent: the route already moved on (back button, link), so do not change the hash. */
    close: function (silent) {
        this.loadToken = null;
        this.lookup('discard').hide();
        this.getView().setMasked(false);
        this.getView().hide();
        if (!silent) {
            this.cs().close();
        }
    }
});
