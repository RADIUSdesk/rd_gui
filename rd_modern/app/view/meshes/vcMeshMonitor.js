/**
 * Base of the Monitor screens' controllers: the shared span (Rd.view.meshes.MeshMonitor), the
 * one-tap reload button and the auto reload menu beside it (as on the Overview), and a reload when the screen comes back
 * with another span. A screen implements load() and may implement onTheme().
 */
Ext.define('Rd.view.meshes.vcMeshMonitor', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcMeshMonitor',

    init: function () {
        var me = this, M = Rd.view.meshes.MeshMonitor;
        me.span = M.span();
        me.quiet = true;
        me.lookup('spanSeg').setValue(me.span);
        me.quiet = false;
        me.setReloadMenu();
        me.getView().on('activate', me.onActivate, me);
        Ext.on('rdtheme', me.onTheme, me);
        me.load();
    },

    destroy: function () {
        Ext.un('rdtheme', this.onTheme, this);
        this.setAutoReload(0);
        this.callParent();
    },

    api: function () {
        return Rd.getApplication().getController('cMeshes');
    },

    meshId: function () {
        return this.getView().getMeshId();
    },

    /** Back on this screen: take the span another screen picked. */
    onActivate: function () {
        var span = Rd.view.meshes.MeshMonitor.span();
        if (span !== this.span && !this.lookup('spanSeg').getHidden()) {
            this.span = span;
            this.quiet = true;
            this.lookup('spanSeg').setValue(span);
            this.quiet = false;
            this.load();
        }
    },

    onSpanChange: function (seg, v) {
        if (this.quiet || !v || v === this.span) { return; }
        this.span = v;
        Rd.view.meshes.MeshMonitor.setSpan(v);
        this.load();
    },

    onTheme: Ext.emptyFn,

    load: Ext.emptyFn,

    /** Spin the reload icon while busy. */
    busy: function (on) {
        var b = this.lookup('reloadBtn');
        if (b && !b.destroyed) { b.setIconCls('x-fa fa-sync-alt' + (on ? ' fa-spin' : '')); }
    },

    onReload: function () {
        var page = this.getView().up('pnlMesh') || this.getView().up('pnlSidePage');
        this.load();
        if (page) { page.getController().loadSummary(); }
    },

    setReloadMenu: function () {
        var me = this, opts = [[0, 'Off'], [30, 'Every 30 seconds'], [60, 'Every minute'], [300, 'Every 5 minutes']];
        me.lookup('autoBtn').setMenu({
            cls     : 'rd-menu',
            items   : opts.map(function (o) {
                return {
                    text    : o[1],
                    group   : 'rdAutoMon' + me.getView().getId(),
                    xtype   : 'menuradioitem',
                    value   : o[0],
                    checked : (me.autoSecs || 0) === o[0],
                    handler : function () { me.setAutoReload(o[0]); }
                };
            })
        });
    },

    /** Only reloads while the screen is on screen (the cards stay alive in the background). */
    setAutoReload: function (secs) {
        var me = this, info = me.lookup('autoInfo'), btn = me.lookup('autoBtn');
        if (me.autoTimer) {
            clearInterval(me.autoTimer);
            me.autoTimer = null;
        }
        me.autoSecs = secs || 0;
        if (me.autoSecs) {
            me.autoTimer = setInterval(function () {
                if (!me.destroyed && me.getView().isVisible(true) && !Ext.Msg.isVisible()) { me.load(true); }
            }, me.autoSecs * 1000);
        }
        if (info && !info.destroyed) {
            info.setHidden(!me.autoSecs);
            info.setHtml(me.autoSecs ? 'Auto reload: ' + (me.autoSecs < 60 ? me.autoSecs + 's' : (me.autoSecs / 60) + ' min') : '');
        }
        if (btn && !btn.destroyed) {
            btn.toggleCls('rd-on', !!me.autoSecs);
        }
    },

    /** An error in place of the screen's body (first load) or as a toast (reloads). */
    fail: function (err, what, target) {
        var U = Rd.util.Ui, t = U.errorText(err, 'Could not load ' + what);
        if (target && !this.loaded) {
            target.setHtml('<div class="rd-placeholder"><p class="rd-err">' + U.esc(t) + '</p></div>');
        } else {
            U.toast(t);
        }
    }
});
