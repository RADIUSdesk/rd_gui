/**
 * Monitor › Commands of an AP (Classic's gridApViewActions): run a predefined or typed command
 * on it and see what was sent with the replies (the form of Rd.view.meshes.pnlMeshNodeCmd, in
 * place instead of a drawer), and restart it.
 */
Ext.define('Rd.view.aps.pnlApCommands', {
    extend      : 'Ext.Container',
    xtype       : 'pnlApCommands',

    requires    : ['Rd.view.meshes.pnlMeshNodeCmd', 'Rd.view.aps.vcApCommands'],

    config      : { apId: null },

    statics: {
        /**
         * Ask, then send Restart to the APs (Classic's Restart): each reboots at its next report.
         * aps: [{ id, name, reboot_flag }]. As in Classic it is a toggle: an AP that waits to reboot
         * (after an edit, say) has that reboot called off.
         */
        confirmRestart: function (aps, done) {
            var U = Rd.util.Ui, p;
            if (!aps.length) { return; }
            p = Rd.view.meshes.MeshMonitor.restartPlan(aps, ['access point', 'access points'], ['It reboots when it next reports to the server; Wi-Fi drops for a minute or two.', 'They reboot when they next report to the server; Wi-Fi drops for a minute or two.']);
            U.confirm(p.title, p.html, function (b) {
                if (b !== 'yes') { return; }
                Rd.getApplication().getController('cAps').restart(aps.map(function (a) { return a.id; })).then(function () {
                    U.toast(p.toast);
                    if (done) { done(); }
                }, function (err) {
                    U.toast(U.errorText(err, 'Could not send the restart'));
                    if (done) { done(); }
                });
            });
        }
    },

    controller  : 'vcApCommands',
    cls         : 'rd-panel rd-meshcmd',
    layout      : { type: 'vbox', align: 'stretch' },

    constructor: function (config) {
        config = Ext.apply({}, config);
        config.items = [{
            xtype   : 'container',
            cls     : 'rd-toolbar',
            layout  : { type: 'hbox', align: 'center' },
            items   : [
                { xtype: 'component', cls: 'rd-topo-title', html: '<b>Commands</b>', flex: 1 },
                { xtype: 'button', cls: 'rd-btn', iconCls: 'x-fa fa-power-off', text: 'Restart', handler: 'onRestart' }
            ]
        }, {
            xtype       : 'container',
            cls         : 'rd-d-body rd-meshcmd-body rd-apcmd-body',
            flex        : 1,
            scrollable  : 'y',
            layout      : { type: 'vbox', align: 'stretch' },
            items       : Rd.view.meshes.pnlMeshNodeCmd.bodyItems()
        }];
        this.callParent([config]);
    }
});
