/**
 * Right-side drawer to add an AP profile (an Ext.Sheet). Classic's winApProfileAdd: the
 * cloud, a name, and "Create multiple items" (here: Add another, which keeps the drawer open).
 * Everything else about a profile (its SSIDs, exit points, settings and access points) is set
 * up on the profile's own page once it exists.
 *
 *   Rd.view.aps.pnlApProfileAdd.open(store)
 */
Ext.define('Rd.view.aps.pnlApProfileAdd', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlApProfileAdd',

    requires    : [
        'Rd.view.aps.vcApProfileAdd'
    ],

    statics: {
        open: function (store) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.aps.pnlApProfileAdd');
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

    controller  : 'vcApProfileAdd',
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
                requiredMessage: 'Give the profile a name',
                maxLength   : 128,
                listeners   : { change: 'markDirty', action: 'onSave' }
            }]
        }, {
            xtype       : 'container',
            cls         : 'rd-switch',
            layout      : { type: 'hbox', align: 'center' },
            items: [
                { xtype: 'component', flex: 1, html: '<div class="t">Add another</div><div class="s">Keep this drawer open to add the next profile</div>' },
                { xtype: 'togglefield', reference: 'another', cls: 'rd-toggle' }
            ]
        }, {
            xtype       : 'component',
            cls         : 'rd-hint',
            html        : 'Add its SSIDs, exit points and access points on the profile\'s page afterwards.'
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
            { xtype: 'button', reference: 'saveBtn', cls: 'rd-btn primary', text: 'Add profile', handler: 'onSave' }
        ]
    }]
});
