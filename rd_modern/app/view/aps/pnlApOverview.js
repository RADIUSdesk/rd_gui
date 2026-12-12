/**
 * Monitor › Overview of one access point: Classic's "Access point" card of its View tab
 * (aps/get-info: online or not, public and LAN address, its SSIDs with users and data of the
 * past hour, the newest client) with what the APs list knows of it (profile, admin state, MAC,
 * config fetched, the last 24 hours) and how it gets online: for a Wi-Fi client or LTE uplink,
 * the latest signal and link detail.
 */
Ext.define('Rd.view.aps.pnlApOverview', {
    extend      : 'Ext.Container',
    xtype       : 'pnlApOverview',

    requires    : [
        'Rd.view.meshes.MeshMonitor',
        'Rd.view.meshes.pnlMeshNodes',
        'Rd.view.meshes.gridMeshNodeList',
        'Rd.view.aps.gridApList',
        'Rd.view.aps.vcApOverview'
    ],

    config      : {
        apId    : null
    },

    controller  : 'vcApOverview',
    cls         : 'rd-panel rd-mon',
    layout      : { type: 'vbox', align: 'stretch' },

    constructor: function (config) {
        config = Ext.apply({}, config);
        config.items = [Rd.view.meshes.MeshMonitor.toolbar('Overview', [{
            xtype       : 'component',
            cls         : 'rd-muted',
            html        : 'Clients and data of the past hour'
        }], true), {
            xtype       : 'container',
            flex        : 1,
            scrollable  : 'y',
            cls         : 'rd-mon-body',
            layout      : { type: 'vbox', align: 'stretch' },
            items: [{
                xtype       : 'component',
                reference   : 'kpis',
                cls         : 'rd-mon-kpis'
            }, {
                xtype       : 'component',
                reference   : 'body',
                cls         : 'rd-apov'
            }]
        }];
        this.callParent([config]);
    }
});
