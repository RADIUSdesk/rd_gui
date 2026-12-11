/**
 * Base controller of the mesh form screens (Rd.view.meshes.pnlMeshForm): loads the values
 * (load(meshId) → promise of an object), fills the fields of the same name, keeps track of
 * changes, and saves (save(meshId, values) → promise). Subclasses add fill / collect hooks for
 * fields that are not plain name → value.
 */
Ext.define('Rd.view.meshes.vcMeshForm', {
    extend  : 'Ext.app.ViewController',

    control: {
        'field': { change: 'markDirty' }
    },

    init: function () {
        this.reload();
    },

    api: function () {
        return Rd.getApplication().getController('cMeshes');
    },

    /** The id the screen is for (a mesh; subclasses on other pages, such as an AP profile's, give theirs). */
    recordId: function () {
        return this.getView().getMeshId();
    },

    field: function (name) {
        return this.lookup('form').down('field[name=' + name + ']');
    },

    /** Hooks */
    load: function (meshId) { return Ext.Promise.resolve({}); },
    save: function (meshId, values) { return Ext.Promise.resolve(); },
    afterFill: function (d) {},
    afterSave: function () {},
    SAVED_TEXT: 'Saved',

    reload: function () {
        var me = this, view = me.getView();
        view.setMasked({ xtype: 'loadmask', message: 'Loading…' });
        me.load(me.recordId()).then(function (d) {
            if (me.destroyed) { return; }
            view.setMasked(false);
            me.loaded = d;
            me.fill(d);
        }, function (err) {
            if (me.destroyed) { return; }
            view.setMasked(false);
            me.lookup('status').setHtml('<span class="rd-err">' + Rd.util.Ui.esc(Rd.util.Ui.errorText(err, 'Could not load')) + '</span>');
        });
    },

    fill: function (d) {
        var me = this;
        me.filling = true;
        me.lookup('form').getFields(false).forEach(function (f) {
            var n = f.getName && f.getName();
            if (!n || d[n] === undefined) { return; }
            if (f.isXType('togglefield') || f.isXType('checkboxfield')) {
                f.setValue(d[n] === true || d[n] === 1 || d[n] === '1' || d[n] === 'true');
            } else {
                f.setValue(d[n]);
            }
            if (f.setError) { f.setError(null); }
        });
        me.afterFill(d);
        me.sync();
        me.filling = false;
        me.setDirty(false);
        me.lookup('saveBtn').setDisabled(false);
    },

    /** The values of the fields that are on (not disabled). */
    values: function () {
        var out = {};
        this.lookup('form').getFields(false).forEach(function (f) {
            var n = f.getName && f.getName();
            if (n && !f.getDisabled()) {
                out[n] = f.getValue();
            }
        });
        return out;
    },

    /** Segments (pnlMeshForm.seg) count as changes too; subclasses may add more. */
    onSegChange: function () {
        this.markDirty();
        this.sync();
    },

    /** Hook: show / hide fields that depend on others. */
    sync: function () {},

    markDirty: function () {
        if (!this.filling && this.loaded) { this.setDirty(true); }
    },

    setDirty: function (on) {
        this.dirty = on;
        this.lookup('dirtyFlag').setHidden(!on);
        this.lookup('revertBtn').setDisabled(!on);
        if (on) { this.lookup('status').setHtml(''); }
    },

    onRevert: function () {
        if (this.loaded) { this.fill(this.loaded); }
    },

    validate: function () {
        var bad = null;
        this.lookup('form').getFields(false).forEach(function (f) {
            if (bad || f.getDisabled() || f.isHidden(true) || !f.validate) { return; }
            if (!f.validate()) { bad = f; }
        });
        if (bad) { bad.focus(); }
        return !bad;
    },

    onSave: function () {
        var me = this, U = Rd.util.Ui, view = me.getView();
        if (!me.loaded || !me.validate()) { return; }
        view.setMasked({ xtype: 'loadmask', message: 'Saving…' });
        me.save(me.recordId(), me.values()).then(function () {
            if (me.destroyed) { return; }
            view.setMasked(false);
            U.toast(me.SAVED_TEXT);
            me.lookup('status').setHtml('Saved ' + Ext.Date.format(new Date(), 'H:i'));
            me.afterSave();
            me.reload();
        }, function (err) {
            if (me.destroyed) { return; }
            view.setMasked(false);
            U.markErrors(me.lookup('form'), err);
            U.toast(err && err.errors && Ext.Object.getSize(err.errors) ?
                'Could not save: ' + String(Ext.Object.getValues(err.errors)[0]).trim() : U.errorText(err, 'Could not save'));
        });
    },

    /** The page head shows the mesh's (or AP profile's) name and counts: refresh it after a save. */
    refreshPage: function () {
        var page = this.getView().up('pnlMesh') || this.getView().up('pnlSidePage');
        if (page) { page.getController().loadSummary(); }
    }
});
