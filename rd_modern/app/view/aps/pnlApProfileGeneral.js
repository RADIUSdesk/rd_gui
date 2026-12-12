/**
 * Configure › General of one AP profile (Classic's pnlApGeneral): name, alerts and overviews.
 * Form layout from Rd.view.meshes.pnlMeshForm.
 */
Ext.define('Rd.view.aps.pnlApProfileGeneral', {
    extend      : 'Rd.view.meshes.pnlMeshForm',
    xtype       : 'pnlApProfileGeneral',

    requires    : [
        'Rd.view.meshes.pnlMeshForm',
        'Rd.view.aps.vcApProfileGeneral'
    ],

    config      : {
        apProfileId : null
    },

    controller  : 'vcApProfileGeneral',
    SAVE_TEXT   : 'Save general',

    formItems: function (S, F) {
        var T = Rd.view.meshes.pnlMeshForm.toggle;
        return [S('General', 'The name of the profile', [{
            xtype   : 'container',
            cls     : 'rd-form2',
            layout  : 'auto',
            defaults: F,
            items: [{
                xtype           : 'textfield',
                name            : 'name',
                label           : 'Name',
                required        : true,
                requiredMessage : 'Give the profile a name',
                maxLength       : 128
            }]
        }]), S('Monitoring', null, [
            T('enable_alerts', 'Alerts', 'Send alerts when access points of this profile go down or come back'),
            T('enable_overviews', 'Include in overviews', 'Show this profile\'s access points on the network overview and its maps')
        ])];
    }
});
