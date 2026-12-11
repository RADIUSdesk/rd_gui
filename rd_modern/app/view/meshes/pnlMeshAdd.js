/**
 * Right-side drawer to add a mesh network (an Ext.Sheet). Classic's winMeshAdd: the cloud,
 * a name, and "Create multiple items" (here: Add another, which keeps the drawer open).
 * Everything else about a mesh (its SSIDs, exit points and settings) is set up on the mesh's
 * own page once it exists.
 *
 *   Rd.view.meshes.pnlMeshAdd.open(store)
 */
Ext.define('Rd.view.meshes.pnlMeshAdd', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlMeshAdd',

    requires    : [
        'Rd.view.meshes.vcMeshAdd'
    ],

    statics: {
        open: function (store) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.meshes.pnlMeshAdd');
                Ext.Viewport.add(d);
            }
            d.getController().start(store);
            return d;
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.getController().close(true);
            }
        }
    },

    controller  : 'vcMeshAdd',
    side        : 'right',
    cls         : 'rd-drawer rd-meshadd',
    modal       : true,
    hideOnMaskTap: false,
    padding     : 0,
    width       : 460,
    layout      : { type: 'vbox', align: 'stretch' },

    items: [{
        xtype       : 'component',
        reference   : 'head',
        cls         : 'rd-d-head'
    }, {
        xtype       : 'formpanel',
        reference   : 'form',
        cls         : 'rd-d-form rd-d-body',
        flex        : 1,
        scrollable  : 'y',
        layout      : 'auto',
        items: [{
            xtype       : 'container',
            cls         : 'rd-form2',
            layout      : 'auto',
            items: [{
                xtype       : 'textfield',
                name        : 'name',
                reference   : 'name',
                label       : 'Name',
                labelAlign  : 'top',
                cls         : 'rd-field full',
                errorTarget : 'under',
                clearable   : false,
                autoComplete: false,
                required    : true,
                requiredMessage: 'Give the mesh a name',
                maxLength   : 128,
                listeners   : { change: 'markDirty', action: 'onSave' }
            }]
        }, {
            xtype       : 'container',
            cls         : 'rd-switch',
            layout      : { type: 'hbox', align: 'center' },
            items: [
                { xtype: 'component', flex: 1, html: '<div class="t">Add another</div><div class="s">Keep this drawer open to add the next mesh</div>' },
                { xtype: 'togglefield', reference: 'another', cls: 'rd-toggle' }
            ]
        }, {
            xtype       : 'component',
            cls         : 'rd-hint',
            html        : 'The mesh gets its own backbone SSID. Add its SSIDs (entry points), exit points and nodes on the mesh\'s page afterwards.'
        }]
    }, {
        xtype       : 'container',
        reference   : 'discard',
        cls         : 'rd-discard',
        hidden      : true,
        layout      : { type: 'hbox', align: 'center', wrap: true },
        items: [
            { xtype: 'component', flex: 1, minWidth: 160, html: 'Discard your unsaved changes?' },
            { xtype: 'button', cls: 'rd-btn', text: 'Keep editing', handler: 'onKeepEditing' },
            { xtype: 'button', cls: 'rd-btn danger', text: 'Discard', handler: 'onDiscard' }
        ]
    }, {
        xtype   : 'container',
        cls     : 'rd-d-foot',
        layout  : { type: 'hbox', align: 'center' },
        items: [
            { xtype: 'component', reference: 'dirtyFlag', cls: 'rd-dirty', html: '● Unsaved changes', hidden: true },
            { xtype: 'component', flex: 1 },
            { xtype: 'button', cls: 'rd-btn', text: 'Cancel', handler: 'onCancel' },
            { xtype: 'button', reference: 'saveBtn', cls: 'rd-btn primary', text: 'Add mesh', handler: 'onSave' }
        ]
    }]
});
