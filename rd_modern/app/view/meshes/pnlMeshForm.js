/**
 * Base of the form screens of one mesh (Configure › General, Mesh settings, ...): a scrolling
 * form of sections, and a footer with Undo changes and Save that stays in reach. Subclasses
 * give formItems(S, F) (S(title, sub, items) makes a section, F the field defaults), SAVE_TEXT,
 * and a controller extending Rd.view.meshes.vcMeshForm.
 */
Ext.define('Rd.view.meshes.pnlMeshForm', {
    extend      : 'Ext.Container',

    config      : {
        meshId  : null
    },

    cls         : 'rd-panel rd-meshform',
    layout      : { type: 'vbox', align: 'stretch' },

    SAVE_TEXT   : 'Save',

    constructor: function (config) {
        config = Ext.apply({}, config);
        config.items = this.buildItems();
        this.callParent([config]);
    },

    formItems: function () {
        return [];
    },

    buildItems: function () {
        var F = { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false, autoComplete: false, autoCapitalize: false },
            S = function (title, sub, items) {
                return {
                    xtype   : 'container',
                    cls     : 'rd-meshsec',
                    layout  : 'auto',
                    items   : [{
                        xtype: 'component', cls: 'rd-meshsec-h', html: '<h2>' + title + '</h2>' + (sub ? '<p>' + sub + '</p>' : '')
                    }].concat(items)
                };
            };
        return [{
            xtype       : 'formpanel',
            reference   : 'form',
            cls         : 'rd-meshform-body',
            flex        : 1,
            scrollable  : 'y',
            layout      : 'auto',
            items       : this.formItems(S, F)
        }, {
            xtype       : 'container',
            cls         : 'rd-meshform-foot',
            layout      : { type: 'hbox', align: 'center' },
            items: [
                { xtype: 'component', reference: 'status', cls: 'rd-hint', flex: 1 },
                { xtype: 'component', reference: 'dirtyFlag', cls: 'rd-dirty', html: '● Unsaved changes', hidden: true },
                { xtype: 'button', reference: 'revertBtn', cls: 'rd-btn', text: 'Undo changes', handler: 'onRevert', disabled: true },
                { xtype: 'button', reference: 'saveBtn', cls: 'rd-btn primary', text: this.SAVE_TEXT, handler: 'onSave', disabled: true }
            ]
        }];
    },

    statics: {
        /** A choice of a few options with a label (not a field: the controller reads it by reference). */
        seg: function (ref, label, items, extra) {
            return Ext.apply({
                xtype   : 'container',
                cls     : 'rd-field rd-segfield',
                layout  : { type: 'vbox', align: 'start' },
                items   : [
                    { xtype: 'component', cls: 'rd-lbl', html: label },
                    {
                        xtype       : 'segmentedbutton',
                        reference   : ref,
                        cls         : 'rd-seg',
                        allowDepress: false,
                        items       : items.map(function (i) { return { text: i[1], value: i[0] }; }),
                        listeners   : { change: 'onSegChange' }
                    }
                ]
            }, extra);
        },

        /** A switch row: title and a line under it, toggle on the right. */
        toggle: function (name, title, sub, extra) {
            return Ext.apply({
                xtype   : 'container',
                cls     : 'rd-switch',
                layout  : { type: 'hbox', align: 'center' },
                items   : [
                    { xtype: 'component', flex: 1, html: '<div class="t">' + title + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') },
                    { xtype: 'togglefield', name: name, reference: name, cls: 'rd-toggle' }
                ]
            }, extra);
        }
    }
});
