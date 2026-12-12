/**
 * Configure › Devices of an AP profile (Classic's gridAccessPointAps): the profile's access
 * points with their model, MAC, SSIDs and how they get online. Tap one to edit it in the AP
 * drawer (Rd.view.aps.pnlApDevice); add or delete access points here. Its page in Monitor is
 * one tap further, on the AP page.
 */
Ext.define('Rd.view.aps.pnlApDevices', {
    extend      : 'Rd.view.meshes.pnlMeshNodes',
    xtype       : 'pnlApDevices',

    requires    : [
        'Rd.view.meshes.pnlMeshNodes',
        'Rd.view.aps.vcApDevices',
        'Rd.view.aps.pnlApDevice'
    ],

    config      : {
        apProfileId : null
    },

    controller  : 'vcApDevices',

    initialize: function () {
        this.callParent();
        this.down('[reference=title]').setHtml('<b>Access points</b>');
        this.down('button[text=Add node]').setText('Add access point');
        // Admin state of the picked access points (Classic's Activate / Suspend / Deactivate)
        this.insert(1, {
            xtype   : 'container',
            reference: 'adminBar',
            cls     : 'rd-adminbar',
            hidden  : true,
            layout  : { type: 'hbox', align: 'center', wrap: true },
            items   : [
                { xtype: 'component', reference: 'adminText', flex: 1, minWidth: 160 },
                { xtype: 'button', cls: 'rd-btn', text: 'Activate', iconCls: 'x-fa fa-play', handler: 'onAdmin', rdState: 'active', reference: 'admin_active' },
                { xtype: 'button', cls: 'rd-btn', text: 'Suspend', iconCls: 'x-fa fa-pause', handler: 'onAdmin', rdState: 'suspended', margin: '0 0 0 8', reference: 'admin_suspended' },
                { xtype: 'button', cls: 'rd-btn', text: 'Deactivate', iconCls: 'x-fa fa-stop', handler: 'onAdmin', rdState: 'inactive', margin: '0 0 0 8', reference: 'admin_inactive' },
                { xtype: 'button', cls: 'rd-btn ghost', text: 'Clear', handler: 'onClearPicks', margin: '0 0 0 8', reference: 'adminClear' }
            ]
        });
    }
});
