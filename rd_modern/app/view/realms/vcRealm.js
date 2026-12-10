/**
 * Realm drawer (Rd.view.realms.pnlRealm): loads the realm (view.json) and what uses it,
 * and saves with add / edit, as Classic's winRealmAdd and pnlRealmDetail do.
 */
Ext.define('Rd.view.realms.vcRealm', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcRealm',

    control: {
        'field': { change: 'markDirty' }
    },

    TEXT    : ['name', 'suffix', 'phone', 'fax', 'cell', 'email', 'url', 'street_no', 'street', 'town_suburb', 'city', 'country',
               'twitter', 'facebook', 'youtube', 'google_plus', 'linkedin', 't_c_title', 't_c_content'],
    NUM     : ['lat', 'lon'],
    BOOL    : ['suffix_permanent_users', 'suffix_vouchers', 'suffix_devices'],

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
        return Rd.getApplication().getController('cRealms');
    },

    field: function (name) {
        return this.lookup('form').down('field[name=' + name + ']');
    },

    // ------------------------------------------------------------ Open

    /** id: realm id, or null for a new realm. store: the list store. */
    edit: function (id, store) {
        var me = this, view = me.getView(), isNew = !id, api = me.api(), rec = id && store ? store.getById(id) : null;

        me.store    = store;
        me.realmId  = id || null;
        me.realm    = rec ? rec.getData() : {};
        me.counts   = undefined;
        me.loading  = true;

        me.lookup('discard').hide();
        me.lookup('tabs').setActiveItem(0);
        me.fill(isNew ? {} : me.realm);
        me.applyRights();
        me.renderHead();
        me.renderUse();
        me.syncSuffix();
        me.setDirty(false);
        me.lookup('tabs').items.each(function (t) { if (t.getScrollable && t.getScrollable()) { t.getScrollable().scrollTo(0, 0); } });

        view.show();
        if (isNew) {
            me.loading = false;
            me.focusName();
            return;
        }
        view.setMasked({ xtype: 'loadmask', message: 'Loading…' });
        me.loadToken = {};
        (function (token) {
            api.view(id).then(function (d) {
                if (me.loadToken !== token || view.destroyed) { return; }
                view.setMasked(false);
                if (!d) {
                    me.loading = false;
                    Rd.util.Ui.toast('This cloud has no realm ' + id);
                    me.close();
                    return;
                }
                me.realm = d;
                me.fill(d);
                me.renderHead();
                me.syncSuffix();
                me.loading = false;
                me.setDirty(false);
            }, function (err) {
                if (me.loadToken !== token || view.destroyed) { return; }
                view.setMasked(false);
                me.loading = false;
                Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load this realm'));
            });
            api.counts(id).then(function (c) {
                if (me.loadToken !== token || view.destroyed) { return; }
                me.counts = c;
                me.renderUse();
                me.renderHead();
            });
        })(me.loadToken);
    },

    focusName: function () {
        var f = this.lookup('name');
        Ext.defer(function () { if (!f.destroyed && !f.getReadOnly()) { f.focus(); } }, 300);
    },

    fill: function (d) {
        var me = this, was = me.loading;
        me.loading = true;
        me.TEXT.forEach(function (k) {
            var f = me.field(k);
            f.setValue(d[k] === null || d[k] === undefined ? '' : String(d[k]));
            f.setError(null);
        });
        me.NUM.forEach(function (k) {
            var f = me.field(k), v = parseFloat(d[k]);
            f.setValue(isNaN(v) ? 0 : v);
            f.setError(null);
        });
        me.BOOL.forEach(function (k) {
            me.field(k).setValue(d[k] === true || d[k] === 1 || d[k] === '1');
        });
        me.loading = was;
    },

    /** Like Classic: the backend's update / delete rights (list rows) and the toolbar rights. */
    applyRights: function () {
        var me = this, isNew = !me.realmId, rights = me.api().currentRights, can = function (id) {
                return !rights || rights.fallback || rights.has(id);
            }, ro, canDel;
        ro = isNew ? !can('add') : (!can('edit') || me.realm.update === false);
        canDel = !isNew && can('delete') && me.realm['delete'] !== false;
        me.readOnly = ro;
        me.lookup('roNote').setHtml(ro ? 'You may look at this realm, but not change it.' : '');
        me.lookup('roNote').setHidden(!ro);
        me.lookup('form').getFields(false).forEach(function (f) {
            if (f.setReadOnly) { f.setReadOnly(ro); }
            if (f.isXType('togglefield')) { f.setDisabled(ro); }
        });
        me.lookup('saveBtn').setHidden(ro);
        me.lookup('saveBtn').setText(isNew ? 'Create realm' : 'Save changes');
        me.lookup('cancelBtn').setText(ro ? 'Close' : 'Cancel');
        me.lookup('delBtn').setHidden(!canDel);
        me.lookup('useBox').setHidden(isNew);
    },

    // ------------------------------------------------------------ Rendering

    renderHead: function () {
        var me = this, U = Rd.util.Ui, api = me.api(), d = me.realm || {}, isNew = !me.realmId, html, pills = [], logo, c = me.counts;
        logo = !isNew && d.icon_file_name ? api.logoUrl(d.icon_file_name) : null;
        html = '<div class="row"><div class="rd-avatar lg' + (logo ? ' rd-logo' : '') + '">' +
            (logo ? '<img src="' + U.esc(logo) + '" alt="" onerror="this.remove()">' : '') + U.icon('realm') + '</div><div class="who"><h3>' +
            (isNew ? 'New realm' : U.esc(d.name || ('Realm ' + me.realmId))) + '</h3><div class="s">' +
            (isNew ? 'In ' : '') + U.esc(Rd.util.Session.cloudName || '') + '</div></div>' +
            '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>';
        if (!isNew) {
            if (d.suffix) { pills.push('<span class="rd-tag mono">@' + U.esc(d.suffix) + '</span>'); }
            if (c && c.users !== null) { pills.push('<span class="rd-tag">' + c.users + ' ' + (c.users === 1 ? 'user' : 'users') + '</span>'); }
            if (c && c.vouchers !== null) { pills.push('<span class="rd-tag">' + c.vouchers + ' ' + (c.vouchers === 1 ? 'voucher' : 'vouchers') + '</span>'); }
        }
        if (pills.length) {
            html += '<div class="pills">' + pills.join('') + '</div>';
        }
        me.lookup('head').setHtml(html);
        me.lookup('head').el.down('[data-act=close]').on('click', function () { me.onCancel(); });
    },

    /** General tab: what belongs to the realm (and goes when it is deleted). */
    renderUse: function () {
        var me = this, U = Rd.util.Ui, c = me.counts, base = '#cloud/' + Rd.util.Session.cloudId + '/', row;
        if (!me.realmId) {
            me.lookup('useInfo').setHtml('');
            return;
        }
        if (c === undefined) {
            me.lookup('useInfo').setHtml('<p class="rd-muted">Counting…</p>');
            return;
        }
        row = function (n, label, href) {
            return '<tr><td>' + (href ? '<a class="rd-link" href="' + href + '">' + label + '</a>' : label) + '</td><td class="num">' +
                (n === null ? '<span class="rd-muted">?</span>' : Ext.util.Format.number(n, '0,000')) + '</td></tr>';
        };
        me.lookup('useInfo').setHtml('<table class="rd-ctable"><tbody>' +
            row(c.users, 'Permanent users', base + 'users') +
            row(c.vouchers, 'Vouchers', base + 'vouchers') +
            row(c.devices, 'BYOD devices', null) +
            row(c.vlans, 'VLANs', base + 'realms/' + me.realmId + '/vlans') +
            row(c.pmks, 'PMKs', base + 'realms/' + me.realmId + '/pmks') +
            '<tr><td><a class="rd-link" href="' + base + 'realms/' + me.realmId + '/passpoint">Passpoint profile</a></td><td class="num">' +
                (c.passpoint === null ? '<span class="rd-muted">?</span>' : (c.passpoint ? 'Set up' : '<span class="rd-muted">None</span>')) + '</td></tr>' +
            '</tbody></table><p class="rd-hint">They belong to the realm: deleting the realm deletes them too.</p>');
    },

    /** The suffix toggles only matter with a suffix; the hint shows what a name becomes. */
    syncSuffix: function () {
        var me = this, U = Rd.util.Ui, s = String(me.lookup('suffix').getValue() || '').trim();
        me.lookup('suffixHint').setHtml(s ?
            'New names get it after an @: <span class="mono">alice</span> becomes <span class="mono">alice@' + U.esc(s) + '</span> where it is switched on below.' :
            'Optional. With a suffix, new names made in this realm can get <span class="mono">@suffix</span> added (switched on below).');
        ['sufUsers', 'sufVouchers', 'sufDevices'].forEach(function (r) {
            me.lookup(r).up('container').toggleCls('rd-dim', !s);
        });
        me.syncMap();
    },

    syncMap: function () {
        var lat = this.lookup('lat').getValue(), lon = this.lookup('lon').getValue();
        this.lookup('mapLink').setHtml(lat || lon ?
            '<a class="rd-link" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=' + encodeURIComponent(lat) + '&mlon=' + encodeURIComponent(lon) + '#map=15/' + encodeURIComponent(lat) + '/' + encodeURIComponent(lon) + '">Show on a map</a>' :
            'Decimal degrees. 0, 0 means no position.');
    },

    onGraph: function () {
        var d = this.realm || {};
        if (this.realmId) {
            Rd.view.common.pnlUsageSheet.open({ graphType: 'realm', item: this.realmId, title: d.name, sub: 'Realm · usage', icon: 'realm', mono: false });
        }
    },

    markDirty: function (field) {
        if (this.loading) { return; }
        if (field && (field.getName() === 'suffix')) { this.syncSuffix(); }
        if (field && (field.getName() === 'lat' || field.getName() === 'lon')) { this.syncMap(); }
        this.setDirty(true);
    },

    setDirty: function (on) {
        this.dirty = on;
        this.lookup('dirtyFlag').setHidden(!on);
    },

    // ------------------------------------------------------------ Save

    validate: function () {
        var me = this, tabs = me.lookup('tabs'), bad = null, name = me.lookup('name');
        if (!String(name.getValue() || '').trim()) {
            name.setValue('');
        }
        me.lookup('form').getFields(false).forEach(function (f) {
            if (f.validate && !f.validate() && !bad) { bad = f; }
        });
        if (bad) {
            tabs.setActiveItem(['#general', '#contact', '#address', '#social', '#terms'].map(function (q) { return bad.up(q); }).filter(Boolean)[0] || 0);
            bad.focus();
        }
        return !bad;
    },

    /** The fields as Classic's form posts them: the suffix boxes only when on. */
    collect: function () {
        var me = this, p = {};
        me.TEXT.forEach(function (k) { p[k] = String(me.field(k).getValue() || '').trim(); });
        me.NUM.forEach(function (k) { var v = me.field(k).getValue(); p[k] = v === null || v === undefined || v === '' ? 0 : v; });
        me.BOOL.forEach(function (k) { if (me.field(k).getValue()) { p[k] = k; } });
        if (me.realmId) {
            p.id = me.realmId;
        }
        return p;
    },

    onSave: function () {
        var me = this, view = me.getView(), api = me.api(), U = Rd.util.Ui, isNew = !me.realmId, p;
        if (me.readOnly || !me.validate()) {
            return;
        }
        p = me.collect();
        view.setMasked({ xtype: 'loadmask', message: 'Saving…' });
        (isNew ? api.add(p) : api.edit(p)).then(function () {
            view.setMasked(false);
            U.toast((isNew ? 'Created ' : 'Saved ') + p.name);
            api.changed();
            if (me.store) { me.store.load(); }
            me.setDirty(false);
            me.close();
        }, function (err) {
            view.setMasked(false);
            U.markErrors(me.lookup('form'), err);
            if (err && err.errors && err.errors.name) {
                me.lookup('tabs').setActiveItem(0);
            }
            // The backend says "Could not create item" for edits too: name the field's problem instead
            U.toast(err && err.errors && Ext.Object.getSize(err.errors) ?
                'Could not save the realm: ' + String(Ext.Object.getValues(err.errors)[0]).trim() :
                U.errorText(err, 'Could not save the realm'));
        });
    },

    onDelete: function () {
        var me = this, U = Rd.util.Ui, api = me.api(), d = me.realm || {}, name = d.name || ('realm ' + me.realmId);
        api.counts(me.realmId).then(function (c) {
            var t = api.countsText(c), msg = 'Delete <b>' + U.esc(name) + '</b>? This cannot be undone.';
            if (t) {
                msg += '<br><br><b>This also deletes ' + t + '</b>. They belong to the realm, so they go with it.';
            } else if (c.users === null || c.vouchers === null || c.devices === null) {
                msg += '<br><br>Could not count its users and vouchers: any it has are deleted too.';
            } else {
                msg += '<br><br>No permanent users, vouchers or BYOD devices use it.';
            }
            msg += '<br><br>Its VLANs, PMKs and Passpoint settings are deleted as well.';
            U.confirm('Delete realm', msg, function (btn) {
                if (btn !== 'yes') { return; }
                api.del([me.realmId]).then(function () {
                    U.toast('Deleted ' + name);
                    api.changed();
                    me.setDirty(false);
                    if (me.store) { me.store.load(); }
                    me.close();
                }, function (err) {
                    U.toast(U.errorText(err, 'Could not delete'));
                });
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
