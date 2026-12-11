/**
 * Configure › General of one mesh (Classic's pnlMeshGeneral): name, the group (the network
 * of the cloud the mesh belongs to, for the overviews and maps), alerts and overviews.
 */
Ext.define('Rd.view.meshes.pnlMeshGeneral', {
    extend      : 'Rd.view.meshes.pnlMeshForm',
    xtype       : 'pnlMeshGeneral',

    requires    : [
        'Rd.view.meshes.vcMeshGeneral'
    ],

    controller  : 'vcMeshGeneral',
    SAVE_TEXT   : 'Save general',

    formItems: function (S, F) {
        var T = Rd.view.meshes.pnlMeshForm.toggle;
        return [S('General', 'The name of the mesh and where it belongs', [{
            xtype   : 'container',
            cls     : 'rd-form2',
            layout  : 'auto',
            defaults: F,
            items: [{
                xtype           : 'textfield',
                name            : 'name',
                label           : 'Name',
                required        : true,
                requiredMessage : 'Give the mesh a name',
                maxLength       : 128
            }, {
                xtype   : 'container',
                cls     : 'rd-field',
                layout  : { type: 'hbox', align: 'start' },
                items: [{
                    xtype       : 'component',
                    reference   : 'group',
                    cls         : 'rd-meshgroup',
                    flex        : 1
                }, {
                    xtype       : 'button',
                    cls         : 'rd-btn',
                    text        : 'Change',
                    iconCls     : 'x-fa fa-sitemap',
                    handler     : 'onPickGroup'
                }]
            }]
        }]), S('Monitoring', null, [
            T('enable_alerts', 'Alerts', 'Send alerts when nodes of this mesh go down or come back'),
            T('enable_overviews', 'Include in overviews', 'Show this mesh on the network overview and its maps')
        ])];
    }
});
