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
         * Ask, then flag the APs to reboot at their next report (Classic's Restart). aps: [{ id, name,
         * reboot_flag }]. The backend flips the flag, so an AP that already waits to reboot (after an
         * edit, say) is left out: sending it would call its reboot off.
         */
        confirmRestart: function (aps, done) {
            var U = Rd.util.Ui, todo = aps.filter(function (a) { return !a.reboot_flag; }), ids = todo.map(function (a) { return a.id; }),
                names = todo.map(function (a) { return a.name; }), who = ids.length === 1 ? '<b>' + U.esc(names[0]) + '</b>' : ids.length + ' access points',
                waiting = aps.length - todo.length;
            if (!ids.length) {
                U.toast(aps.length === 1 ? aps[0].name + ' already reboots at its next report' : 'These already reboot at their next report');
                return;
            }
            U.confirm('Restart', 'Restart ' + who + '?<br><br>' + (ids.length === 1 ? 'It reboots when it next reports' : 'They reboot when they next report') +
                ' to the server; Wi-Fi drops for a minute or two.' + (waiting ? '<br><br>' + waiting + (waiting === 1 ? ' other already reboots' : ' others already reboot') + ' at the next report.' : ''), function (b) {
                if (b !== 'yes') { return; }
                Rd.getApplication().getController('cAps').restart(ids).then(function () {
                    U.toast('Restart sent to ' + (ids.length === 1 ? names[0] : ids.length + ' access points'));
                    if (done) { done(); }
                }, function (err) {
                    U.toast(U.errorText(err, 'Could not restart'));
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
