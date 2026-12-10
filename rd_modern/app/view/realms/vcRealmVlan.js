/**
 * VLAN drawer (Rd.view.realms.pnlRealmVlan). Adds a range or one VLAN to the realm of the
 * page (cRealmVlans.realm), or edits one. A range only adds the numbers the realm does not
 * have yet: they are counted first, so the toast can say how many were added.
 */
Ext.define('Rd.view.realms.vcRealmVlan', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcRealmVlan',

    control: {
        'field': { change: 'markDirty' }
    },

    init: function () {
        var me = this;
        me.keyHandler = function (e) {
            if (e.key === 'Escape' && !me.getView().getHidden() && !(Ext.Msg && Ext.Msg.isVisible && Ext.Msg.isVisible())) {
                me.onCancel();
            }
        };
        document.addEventListener('keydown', me.keyHandler);
        me.lookup('users').el.on('click', function (e) {
            var a = e.target && e.target.closest && e.target.closest('[data-username]');
            if (a) {
                e.preventDefault();
                me.api().openUser(a.getAttribute('data-username'));
            }
        });
    },

    destroy: function () {
        document.removeEventListener('keydown', this.keyHandler);
        this.callParent();
    },

    api: function () {
        return Rd.getApplication().getController('cRealmVlans');
    },

    field: function (name) {
        return this.lookup('form').down('field[name=' + name + ']');
    },

    // ------------------------------------------------------------ Open

    edit: function (id, store) {
        var me = this, view = me.getView(), isNew = !id;
        me.store  = store;
        me.vlanId = id || null;
        me.item   = {};
        me.loading = true;
        me.lookup('discard').hide();
        me.lookup('mode').setValue('range');
        me.fill({ vlan_start: 1, vlan_end: 10, vlan: 1, name: '', comment: '' });
        me.lookup('modeBox').setHidden(!isNew);
        me.syncMode();
        me.applyRights();
        me.renderHead();
        me.renderUsers();
        me.setDirty(false);
        view.show();
        if (isNew) {
            me.loading = false;
            me.syncHint();
            Ext.defer(function () { var f = me.lookup('start'); if (!f.destroyed) { f.focus(); } }, 300);
            return;
        }
        view.setMasked({ xtype: 'loadmask', message: 'Loading…' });
        me.loadToken = {};
        (function (token) {
            me.api().view(id).then(function (d) {
                if (me.loadToken !== token || view.destroyed) { return; }
                view.setMasked(false);
                if (!d) {
                    me.loading = false;
                    Rd.util.Ui.toast('This realm has no VLAN with id ' + id);
                    me.close();
                    return;
                }
                me.item = d;
                me.fill(d);
                me.renderHead();
                me.renderUsers();
                me.syncHint();
                me.loading = false;
                me.setDirty(false);
            }, function (err) {
                if (me.loadToken !== token || view.destroyed) { return; }
                view.setMasked(false);
                me.loading = false;
                Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load this VLAN'));
            });
        })(me.loadToken);
    },

    fill: function (d) {
        var me = this, was = me.loading;
        me.loading = true;
        ['vlan_start', 'vlan_end', 'vlan'].forEach(function (k) {
            if (d[k] !== undefined) { me.field(k).setValue(parseInt(d[k], 10)); me.field(k).setError(null); }
        });
        ['name', 'comment'].forEach(function (k) { me.field(k).setValue(d[k] || ''); me.field(k).setError(null); });
        me.loading = was;
    },

    isRange: function () {
        return !this.vlanId && this.lookup('mode').getValue() === 'range';
    },

    syncMode: function () {
        var me = this, range = me.isRange(), show = function (ref, on) {
            var c = me.lookup(ref);
            c.setHidden(!on);
            c.setDisabled(!on);
        };
        show('rangeBox', range);
        show('oneBox', !range);
        me.syncHint();
    },

    onModeChange: function () {
        this.syncMode();
        if (!this.loading) {
            this.setDirty(true);
        }
    },

    onNumChange: function () {
        this.syncHint();
    },

    syncHint: function () {
        var me = this, U = Rd.util.Ui, h = me.lookup('hint'), a, b, n, d = me.item || {};
        if (me.isRange()) {
            a = me.field('vlan_start').getValue();
            b = me.field('vlan_end').getValue();
            n = a && b && b >= a ? b - a + 1 : 0;
            h.setHtml(n ? 'Adds VLANs ' + a + ' to ' + b + ' (' + Ext.util.Format.number(n, '0,000') + ').' +
                ' Numbers this realm already has are skipped.' + (n > 500 ? ' A range this big takes a while.' : '') :
                'Pick the first and last VLAN number.');
        } else if (!me.vlanId) {
            h.setHtml('Adds one VLAN, with a name and a comment.');
        } else {
            h.setHtml((d.permanent_users || []).length && me.field('vlan').getValue() !== d.vlan ?
                'The users below get the new number from their next session.' : '');
        }
        h.setHidden(!h.getHtml());
    },

    // ------------------------------------------------------------ Rendering

    applyRights: function () {
        var me = this, isNew = !me.vlanId, rights = me.api().currentRights, can = function (id) {
                return !rights || rights.fallback || rights.has(id);
            }, ro = isNew ? !can('add') : !can('edit');
        me.readOnly = ro;
        me.lookup('form').getFields(false).forEach(function (f) { if (f.setReadOnly) { f.setReadOnly(ro); } });
        me.lookup('mode').setDisabled(ro);
        me.lookup('saveBtn').setHidden(ro);
        me.lookup('saveBtn').setText(isNew ? 'Add' : 'Save changes');
        me.lookup('cancelBtn').setText(ro ? 'Close' : 'Cancel');
        me.lookup('delBtn').setHidden(isNew || !can('delete'));
    },

    renderHead: function () {
        var me = this, U = Rd.util.Ui, r = me.api().realm || {}, d = me.item || {}, isNew = !me.vlanId;
        me.lookup('head').setHtml('<div class="row"><div class="rd-avatar lg">' + U.icon('tag') + '</div><div class="who"><h3>' +
            (isNew ? 'Add VLANs' : 'VLAN ' + U.esc(d.vlan !== undefined ? d.vlan : '')) + '</h3><div class="s">' +
            (isNew ? 'To ' : '') + U.esc(r.name || 'this realm') + (!isNew && d.name ? ' · ' + U.esc(d.name) : '') + '</div></div>' +
            '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>');
        me.lookup('head').el.down('[data-act=close]').on('click', function () { me.onCancel(); });
    },

    renderUsers: function () {
        var list = (this.item && this.item.permanent_users) || [];
        this.lookup('users').setHtml(this.vlanId ? '<div class="rd-section-t">Assigned to</div><p>' +
            Rd.view.realms.gridRealmVlans.usersHtml(list, true) + '</p>' +
            (list.length ? '' : '<p class="rd-hint">No permanent user has this VLAN. Give one to a user in the user\'s drawer (Classic for now).</p>') : '');
    },

    // ------------------------------------------------------------ Dirty

    markDirty: function () {
        if (!this.loading) { this.setDirty(true); }
    },

    setDirty: function (on) {
        this.dirty = on;
        this.lookup('dirtyFlag').setHidden(!on);
    },

    // ------------------------------------------------------------ Save

    validate: function () {
        var me = this, bad = null, a, b;
        me.lookup('form').getFields(false).forEach(function (f) {
            if (bad || f.getDisabled() || f.isHidden(true) || !f.validate) { return; }
            if (!f.validate()) { bad = f; }
        });
        if (!bad && me.isRange()) {
            a = me.field('vlan_start').getValue();
            b = me.field('vlan_end').getValue();
            if (b < a) {
                bad = me.field('vlan_end');
                bad.setError('Must be ' + a + ' or more');
            }
        }
        if (bad) { bad.focus(); }
        return !bad;
    },

    onSave: function () {
        var me = this, view = me.getView(), api = me.api(), U = Rd.util.Ui, job, a, b, v;
        if (me.readOnly || !me.validate()) {
            return;
        }
        view.setMasked({ xtype: 'loadmask', message: 'Saving…' });
        if (me.isRange()) {
            a = me.field('vlan_start').getValue();
            b = me.field('vlan_end').getValue();
            job = api.numbersIn(a, b).then(function (have) {
                var n = b - a + 1 - have.length;
                if (!n) {
                    throw { message: 'This realm already has every VLAN from ' + a + ' to ' + b };
                }
                return api.addRange(a, b).then(function () {
                    return 'Added ' + n + ' VLAN' + (n === 1 ? '' : 's') + (have.length ? ' (' + have.length + ' already there)' : '');
                });
            });
        } else {
            v = { vlan: me.field('vlan').getValue(), name: String(me.field('name').getValue() || '').trim(), comment: String(me.field('comment').getValue() || '').trim() };
            job = (me.vlanId ? api.edit(Ext.apply({ id: me.vlanId }, v)) : api.addOne(v)).then(function () {
                return (me.vlanId ? 'Saved' : 'Added') + ' VLAN ' + v.vlan;
            });
        }
        job.then(function (msg) {
            view.setMasked(false);
            U.toast(msg);
            if (me.store) { me.store.load(); }
            me.setDirty(false);
            me.close();
        }, function (err) {
            view.setMasked(false);
            U.markErrors(me.lookup('form'), err);
            U.toast(err && err.errors && Ext.Object.getSize(err.errors) ?
                'Could not save: ' + String(Ext.Object.getValues(err.errors)[0]).trim() :
                U.errorText(err, 'Could not save'));
        });
    },

    onDelete: function () {
        var me = this, U = Rd.util.Ui, d = me.item || {}, n = (d.permanent_users || []).length;
        U.confirm('Delete VLAN', 'Delete VLAN <b>' + U.esc(d.vlan) + '</b>? This cannot be undone.' +
            (n ? '<br><br><b>' + n + ' permanent user' + (n === 1 ? '' : 's') + '</b> ' + (n === 1 ? 'has' : 'have') + ' it: they then get no VLAN.' : ''),
            function (btn) {
                if (btn !== 'yes') { return; }
                me.api().del([me.vlanId]).then(function () {
                    U.toast('Deleted VLAN ' + d.vlan);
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
