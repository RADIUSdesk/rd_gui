/** SSID drawer (Rd.view.realms.pnlRealmSsid). */
Ext.define('Rd.view.realms.vcRealmSsid', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcRealmSsid',

    init: function () {
        var me = this;
        me.keyHandler = function (e) {
            if (e.key === 'Escape' && !me.getView().getHidden() && !(Ext.Msg && Ext.Msg.isVisible && Ext.Msg.isVisible())) {
                me.onCancel();
            }
            if (e.key === 'Enter' && !me.getView().getHidden() && e.target && e.target.closest && e.target.closest('.rd-rssid')) {
                me.onSave();
            }
        };
        document.addEventListener('keydown', me.keyHandler);
    },

    destroy: function () {
        document.removeEventListener('keydown', this.keyHandler);
        this.callParent();
    },

    api: function () {
        return Rd.getApplication().getController('cRealmPmks');
    },

    edit: function (ssid, list) {
        var me = this, U = Rd.util.Ui, api = me.api(), r = api.realm || {}, rights = api.currentRights,
            can = function (id) { return !rights || rights.fallback || rights.has(id); }, isNew = !ssid;
        me.ssid = ssid;
        me.list = list;
        me.loading = true;
        me.lookup('discard').hide();
        me.lookup('name').setValue(ssid ? ssid.name : '');
        me.lookup('name').setError(null);
        me.lookup('name').setReadOnly(isNew ? !can('add') : !can('edit'));
        me.loading = false;
        me.setDirty(false);
        me.lookup('head').setHtml('<div class="row"><div class="rd-avatar lg">' + U.icon('wifi') + '</div><div class="who"><h3>' +
            (isNew ? 'Add SSID' : 'SSID ' + U.esc(ssid.name)) + '</h3><div class="s">' + (isNew ? 'To ' : '') + U.esc(r.name || 'this realm') + '</div></div>' +
            '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>');
        me.lookup('head').el.down('[data-act=close]').on('click', function () { me.onCancel(); });
        me.lookup('hint').setHtml(isNew ?
            'Exactly as the access points broadcast it: the name is part of each PMK. Each permanent user of ' + U.esc(r.name || 'this realm') + ' with a PPSK gets a PMK for it.' :
            'Renaming works out every PMK of this SSID again. Use the name the access points broadcast.');
        me.lookup('info').setHtml('');
        me.lookup('saveBtn').setText(isNew ? 'Add SSID' : 'Save changes');
        me.lookup('saveBtn').setHidden(me.lookup('name').getReadOnly());
        me.lookup('delBtn').setHidden(isNew || !can('delete'));
        if (!isNew) {
            api.pmkCount(ssid.id).then(function (n) {
                if (me.ssid === ssid) { me.lookup('info').setHtml('<p class="rd-hint">' + n + ' PMK' + (n === 1 ? '' : 's') + ' for this SSID.</p>'); }
            });
        }
        me.getView().show();
        Ext.defer(function () { var f = me.lookup('name'); if (!f.destroyed && !f.getReadOnly()) { f.focus(); } }, 300);
    },

    markDirty: function () {
        if (!this.loading) { this.setDirty(true); }
    },

    setDirty: function (on) {
        this.dirty = on;
        this.lookup('dirtyFlag').setHidden(!on);
    },

    onSave: function () {
        var me = this, U = Rd.util.Ui, api = me.api(), f = me.lookup('name'), name = String(f.getValue() || ''), view = me.getView(), job;
        if (f.getReadOnly()) { return; }
        if (!name.trim()) { f.setValue(''); }
        if (!f.validate()) { f.focus(); return; }
        if (me.ssid && name === me.ssid.name) { me.setDirty(false); me.close(); return; }
        view.setMasked({ xtype: 'loadmask', message: me.ssid ? 'Saving and working out the PMKs…' : 'Adding and working out the PMKs…' });
        job = me.ssid ? api.editSsid(me.ssid.id, name) : api.addSsid(name);
        job.then(function () {
            return api.ssids();
        }).then(function (list) {
            var s = list.filter(function (x) { return x.name === name; })[0];
            return s ? api.pmkCount(s.id).then(function (n) { return { s: s, n: n }; }) : { s: null, n: null };
        }).then(function (res) {
            view.setMasked(false);
            U.toast((me.ssid ? 'Saved' : 'Added') + ' SSID ' + name + (res.n !== null ? ' (' + res.n + ' PMK' + (res.n === 1 ? '' : 's') + ')' : ''));
            me.setDirty(false);
            me.close();
            if (me.list && !me.list.destroyed) { me.list.ssidsChanged(res.s ? res.s.id : 0); }
        }, function (err) {
            view.setMasked(false);
            U.markErrors(me.lookup('form'), err);
            U.toast(err && err.errors && Ext.Object.getSize(err.errors) ?
                'Could not save: ' + String(Ext.Object.getValues(err.errors)[0]).trim() : U.errorText(err, 'Could not save'));
        });
    },

    onDelete: function () {
        var me = this;
        Rd.view.realms.pnlRealmSsid.confirmDelete(me.ssid, me.list, function () { me.setDirty(false); me.close(); });
    },

    onCancel: function () {
        if (this.dirty) { this.lookup('discard').show(); return; }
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
