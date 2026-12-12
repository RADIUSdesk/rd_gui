/**
 * Monitor › Overview of one AP profile: its access points as cards (online or not, admin
 * state, last seen, the last 24 hours, where they report from, their SSIDs and users of the
 * past hour), offline ones first. A card opens the AP's own page. Classic has no such screen
 * (its profile has only the Edit tab); the data is the APs list's (aps/index filtered on the
 * profile).
 */
Ext.define('Rd.view.aps.pnlApProfileOverview', {
    extend      : 'Ext.Container',
    xtype       : 'pnlApProfileOverview',

    requires    : [
        'Rd.view.meshes.MeshMonitor',
        'Rd.view.meshes.pnlMeshNodes',
        'Rd.view.aps.gridApList',
        'Rd.view.aps.vcApProfileOverview'
    ],

    config      : {
        apProfileId : null
    },

    controller  : 'vcApProfileOverview',
    cls         : 'rd-panel rd-mon',
    layout      : { type: 'vbox', align: 'stretch' },

    constructor: function (config) {
        config = Ext.apply({}, config);
        config.items = [Rd.view.meshes.MeshMonitor.toolbar('Access points', [], true), {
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
                reference   : 'cards',
                cls         : 'rd-mon-nodes'
            }]
        }];
        this.callParent([config]);
    }
});
