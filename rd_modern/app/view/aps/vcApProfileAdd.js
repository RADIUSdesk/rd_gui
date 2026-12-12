/** New AP profile drawer (Rd.view.aps.pnlApProfileAdd). */
Ext.define('Rd.view.aps.vcApProfileAdd', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcApProfileAdd',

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
        return Rd.getApplication().getController('cApProfiles');
    },

    start: function (store) {
        var me = this, U = Rd.util.Ui;
        me.store = store;
        me.loading = true;
        me.lookup('discard').hide();
        me.lookup('name').setValue('');
        me.lookup('name').setError(null);
        me.loading = false;
        me.setDirty(false);
        me.lookup('head').setHtml('<div class="row"><div class="rd-avatar lg">' + U.icon('ap') + '</div><div class="who"><h3>New AP profile</h3>' +
            '<div class="s">In ' + U.esc(Rd.util.Session.cloudName || 'this cloud') + '</div></div>' +
            '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>');
        me.lookup('head').el.down('[data-act=close]').on('click', function () { me.onCancel(); });
        me.getView().show();
        Ext.defer(function () { var f = me.lookup('name'); if (!f.destroyed) { f.focus(); } }, 300);
    },

    markDirty: function () {
        if (!this.loading) { this.setDirty(!!String(this.lookup('name').getValue() || '').trim()); }
    },

    setDirty: function (on) {
        this.dirty = on;
        this.lookup('dirtyFlag').setHidden(!on);
    },

    onSave: function () {
        var me = this, U = Rd.util.Ui, view = me.getView(), f = me.lookup('name'),
            name = String(f.getValue() || '').trim();
        if (!f.validate() || !name) {
            f.setError('Give the profile a name');
            f.focus();
            return;
        }
        view.setMasked({ xtype: 'loadmask', message: 'Adding…' });
        me.api().add(name).then(function () {
            view.setMasked(false);
            U.toast('Added profile ' + name);
            if (me.store) { me.store.load(); }
            if (me.lookup('another').getValue()) {
                me.loading = true;
                f.setValue('');
                me.loading = false;
                me.setDirty(false);
                f.focus();
                return;
            }
            me.setDirty(false);
            me.close();
        }, function (err) {
            view.setMasked(false);
            U.markErrors(me.lookup('form'), err);
            U.toast(err && err.errors && Ext.Object.getSize(err.errors) ?
                'Could not add: ' + String(Ext.Object.getValues(err.errors)[0]).trim() :
                U.errorText(err, 'Could not add the profile'));
        });
    },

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

    close: function () {
        this.lookup('discard').hide();
        this.getView().setMasked(false);
        this.getView().hide();
    }
});
