/** Monitor › Commands of an AP (Rd.view.aps.pnlApCommands). */
Ext.define('Rd.view.aps.vcApCommands', {
    extend  : 'Rd.view.meshes.vcMeshNodeCmd',
    alias   : 'controller.vcApCommands',

    requires: ['Rd.view.meshes.vcMeshNodeCmd'],

    init: function () {
        var me = this;
        me.callParent();
        me.getView().on('activate', function () { if (me.o) { me.loadHistory(); } });
        me.load();
    },

    cAps: function () {
        return Rd.getApplication().getController('cAps');
    },

    load: function () {
        var me = this, id = me.getView().getApId();
        me.cAps().summary(id).then(function (a) {
            if (me.destroyed) { return; }
            me.ap = a;
            me.start({ nodes: [{ id: id, name: a ? a.name : 'Access point ' + id }], history: true, api: me.cAps(), words: me.cAps().CMD_WORDS });
        });
    },

    /** In place: no head to fill and nothing to close. */
    renderHead: Ext.emptyFn,

    close: Ext.emptyFn,

    onRestart: function () {
        var me = this, id = me.getView().getApId();
        if (!me.o) { return; }
        // Fresh: the flag may have changed since the screen opened
        me.cAps().summary(id).then(function (a) {
            if (me.destroyed) { return; }
            Rd.view.aps.pnlApCommands.confirmRestart([{ id: id, name: me.o.nodes[0].name, reboot_flag: a && a.reboot_flag }], function () {
                var page = me.getView().up('pnlAp');       // The head shows the pending restart
                if (page && page.getController().loadSummary) { page.getController().loadSummary(); }
            });
        });
    }
});
