/**
 * A thing on its own page with a side menu, as a mesh's page (Rd.view.meshes.pnlMesh): page
 * head (crumb back to its list, name, a line of status) and a side menu of screens, each a
 * card created the first time it is shown. Used by an AP profile's and an AP's page.
 * Subclasses set the controller (a Rd.view.common.vcSidePage) and require their screens.
 */
Ext.define('Rd.view.common.pnlSidePage', {
    extend      : 'Ext.Container',
    xtype       : 'pnlSidePage',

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
