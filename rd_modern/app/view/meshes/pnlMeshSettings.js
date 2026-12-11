/**
 * Configure › Mesh settings (Classic's pnlMeshSettings): how the nodes form the mesh
 * backbone (802.11s or ad-hoc, optional encryption) and the batman-adv settings. Nodes pick
 * these up the next time they fetch their configuration.
 */
Ext.define('Rd.view.meshes.pnlMeshSettings', {
    extend      : 'Rd.view.meshes.pnlMeshForm',
    xtype       : 'pnlMeshSettings',

    requires    : [
        'Rd.view.meshes.vcMeshSettings'
    ],

    controller  : 'vcMeshSettings',
    SAVE_TEXT   : 'Save mesh settings',

    formItems: function (S, F) {
        var P = Rd.view.meshes.pnlMeshForm, T = P.toggle;
        return [{
            xtype   : 'component',
            cls     : 'rd-note info rd-meshnote',
            html    : 'Nodes use these settings from the next time they fetch their configuration. Every node of the mesh needs the same settings to stay linked.'
        }, S('Backbone', 'How the nodes link to each other', [{
            xtype   : 'container',
            cls     : 'rd-form2',
            layout  : 'auto',
            defaults: F,
            items: [
                P.seg('connectivity', 'Connectivity', [['mesh_point', '802.11s'], ['IBSS', 'Ad-hoc']]),
                { xtype: 'component', cls: 'rd-hint', reference: 'conHint' }
            ]
        }, T('encryption', 'Encryption', 'Encrypt the 802.11s backbone. Not for nodes with 4 MB flash.', { reference: 'encRow' }), {
            xtype   : 'container',
            cls     : 'rd-form2',
            reference: 'keyBox',
            layout  : 'auto',
            defaults: F,
            items: [{
                xtype           : 'textfield',
                name            : 'encryption_key',
                label           : 'Key',
                cls             : 'rd-field rd-mono',
                required        : true,
                requiredMessage : 'Enter a key of at least 8 characters',
                minLength       : 8,
                maxLength       : 63,
                validators      : function (v) { return String(v || '').length >= 8 ? true : 'At least 8 characters'; }
            }]
        }]), S('Routing (batman-adv)', 'The defaults suit most meshes', [{
            xtype   : 'container',
            cls     : 'rd-form2',
            layout  : 'auto',
            defaults: F,
            items: [
                P.seg('routing_algo', 'Routing algorithm', [['BATMAN_V', 'BATMAN V'], ['BATMAN_IV', 'BATMAN IV']]),
                { xtype: 'component', cls: 'rd-hint', reference: 'algoHint' },
                {
                    xtype: 'numberfield', name: 'orig_interval', label: 'OGM interval (ms)', minValue: 1, maxValue: 20000, decimals: 0,
                    required: true, requiredMessage: 'Enter 1 to 20000'
                }, {
                    xtype: 'numberfield', name: 'gw_sel_class', label: 'Gateway switching', minValue: 1, maxValue: 255, decimals: 0,
                    required: true, requiredMessage: 'Enter 1 to 255'
                }
            ]
        },
            T('ap_isolation', 'AP isolation', 'Clients may not talk to each other across the mesh'),
            T('bridge_loop_avoidance', 'Bridge loop avoidance', 'Needed when more than one node bridges to the same LAN'),
            T('aggregated_ogms', 'Aggregation', 'Send routing messages (OGMs) together'),
            T('bonding', 'Bonding', 'Spread traffic over more than one link to a neighbour'),
            T('fragmentation', 'Fragmentation', 'Split packets that are too big for a link'),
            T('distributed_arp_table', 'Distributed ARP table', 'Answer ARP requests from the mesh, so fewer go out as broadcasts')
        ])];
    }
});
