/**
 * Configure › Device of one access point: its row as Configure › Devices of its profile shows
 * it; the AP drawer (Rd.view.aps.pnlApDevice) opens on it straight away and on a tap.
 */
Ext.define('Rd.view.aps.pnlApConfigDevice', {
    extend      : 'Rd.view.aps.pnlApDevices',
    xtype       : 'pnlApConfigDevice',

    requires    : [
        'Rd.view.aps.pnlApDevices',
        'Rd.view.aps.vcApConfigDevice'
    ],

    config      : {
        apId    : null
    },

    controller  : 'vcApConfigDevice',

    initialize: function () {
        this.callParent();
        this.down('[reference=search]').hide();
        this.down('button[text=Add access point]').hide();
    }
});
