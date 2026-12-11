/**
 * One mesh on its own page: page head (crumb back to Mesh networks, name, node counts) and a
 * side menu with Classic's two mesh menus in one: Monitor (Classic's "View" tab) and
 * Configure (Classic's "Edit" tab). Each screen is a card, created the first time it is
 * shown; screens not in the Modern GUI yet show a pointer to the Classic GUI.
 * Routed by Rd.controller.cMeshes (#cloud/:cloudId/meshes/:meshId[/:part]).
 */
Ext.define('Rd.view.meshes.pnlMesh', {
    extend      : 'Ext.Container',
    xtype       : 'pnlMesh',

    requires    : [
        'Rd.view.meshes.vcMesh',
        'Rd.view.meshes.pnlMeshOverview',
        'Rd.view.meshes.pnlMeshGeneral',
        'Rd.view.meshes.pnlMeshSettings',
        'Rd.view.meshes.pnlMeshEntries',
        'Rd.view.meshes.pnlMeshExits',
        'Rd.view.meshes.pnlMeshNodeSettings',
        'Rd.view.meshes.pnlMeshNodes',
        'Rd.view.meshes.pnlMeshMap',
        'Rd.view.meshes.pnlMeshSsidDevices',
        'Rd.view.meshes.pnlMeshNodeDevices',
        'Rd.view.meshes.pnlMeshNodeNodes',
        'Rd.view.meshes.pnlMeshNodeDetails'
    ],

    controller  : 'vcMesh',
    cls         : 'rd-page rd-page-fill rd-meshpage',
    layout      : { type: 'vbox', align: 'stretch' },

    items: [{
        xtype   : 'container',
        cls     : 'rd-wrap rd-wrap-fill',
        flex    : 1,
        layout  : { type: 'vbox', align: 'stretch' },
        items: [{
            xtype   : 'container',
            cls     : 'rd-pagehead',
            layout  : { type: 'hbox', align: 'end' },
            items: [{
                xtype       : 'component',
                reference   : 'head',
                flex        : 1,
                html        : '<div class="rd-crumb">&nbsp;</div><h1>&nbsp;</h1><p>&nbsp;</p>'
            }]
        }, {
            xtype   : 'container',
            cls     : 'rd-meshbody',
            flex    : 1,
            layout  : { type: 'hbox', align: 'stretch' },
            items: [{
                xtype       : 'component',
                reference   : 'menu',
                cls         : 'rd-panel rd-sidemenu',
                width       : 220,
                scrollable  : 'y'
            }, {
                xtype       : 'container',
                reference   : 'cards',
                cls         : 'rd-meshcards',
                flex        : 1,
                layout      : { type: 'card', animation: false }
            }]
        }]
    }]
});
