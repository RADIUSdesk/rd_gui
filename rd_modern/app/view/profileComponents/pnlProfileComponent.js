/**
 * Right-side drawer to add a profile component or edit one (an Ext.Sheet). Classic splits
 * this over four windows (component add / edit, attribute add / edit); here it is one form:
 *
 *   Component    name (fixed once made: the attributes and profiles link to it by name),
 *                System wide (root), the profiles that use it
 *   Attributes   the RADIUS check and reply attributes: type, vendor + attribute pickers
 *                (the FreeRADIUS dictionaries, as Classic), tag, operator, value, comment.
 *                Add, change and remove any number of them, then Save once.
 *
 *   Rd.view.profileComponents.pnlProfileComponent.open(id, store)   // id null = new component
 *   Rd.view.profileComponents.pnlProfileComponent.hideIfOpen()
 */
Ext.define('Rd.view.profileComponents.pnlProfileComponent', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlProfileComponent',

    requires    : [
        'Rd.view.profileComponents.vcProfileComponent'
    ],

    statics: {
        open: function (id, store) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.profileComponents.pnlProfileComponent');
                Ext.Viewport.add(d);
            }
            d.getController().edit(id, store);
            return d;
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.getController().close(true);
            }
        },

        /** Classic's operator list (winProfileComponentEntryAdd / Edit). */
        OPS: ['=', ':=', '+=', '==', '-=', '<=', '>=', '!*']
    },

    controller  : 'vcProfileComponent',
    side        : 'right',
    cls         : 'rd-drawer rd-profile rd-pcomp',
    modal       : true,
    hideOnMaskTap: false,
    padding     : 0,
    width       : 640,
    layout      : { type: 'vbox', align: 'stretch' },

    constructor: function (config) {
        config = Ext.apply({}, config);
        config.items = this.buildItems();
        this.callParent([config]);
    },

    F: { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false },

    /** One attribute (a radgroupcheck or radgroupreply row). Filled by vcProfileComponent.addEntry. */
    entryConfig: function () {
        var F = this.F, ops = Rd.view.profileComponents.pnlProfileComponent.OPS, tags = [], i;
        for (i = 0; i <= 31; i++) { tags.push({ text: String(i), value: i }); }
        return {
            xtype   : 'container',
            cls     : 'rd-rule rd-entry',
            isEntry : true,
            layout  : 'auto',
            items   : [{
                // Collapsed: one line (type, attribute, operator, value, comment); tap to edit
                xtype   : 'container',
                itemId  : 'sumRow',
                cls     : 'rd-entry-sumrow',
                layout  : { type: 'hbox', align: 'center' },
                items   : [{
                    xtype   : 'component',
                    itemId  : 'sum',
                    cls     : 'rd-entry-sum',
                    flex    : 1,
                    listeners: { element: 'element', click: 'onEntrySumTap' }
                }, {
                    xtype   : 'button',
                    itemId  : 'toggle',
                    cls     : 'rd-iconbtn',
                    iconCls : 'x-fa fa-pen',
                    tooltip : 'Edit this attribute',
                    handler : 'onEntryToggle'
                }, {
                    xtype   : 'button',
                    itemId  : 'remove',
                    cls     : 'rd-iconbtn rd-rule-del',
                    iconCls : 'x-fa fa-trash',
                    tooltip : 'Remove this attribute',
                    handler : 'onRemoveEntry'
                }]
            }, {
                xtype   : 'container',
                itemId  : 'fields',
                layout  : 'auto',
                items   : [{
                    xtype   : 'container',
                    cls     : 'rd-entry-head',
                    layout  : { type: 'hbox', align: 'center' },
                    items   : [{
                        xtype       : 'segmentedbutton',
                        itemId      : 'type',
                        cls         : 'rd-seg',
                        allowDepress: false,
                        value       : 'check',
                        items       : [{ text: 'Check', value: 'check' }, { text: 'Reply', value: 'reply' }],
                        listeners   : { change: 'onEntryChange' }
                    }, {
                        xtype   : 'component',
                        itemId  : 'typeHint',
                        cls     : 'rd-hint',
                        flex    : 1
                    }]
                }, {
                    xtype   : 'container',
                    cls     : 'rd-form2',
                    layout  : 'auto',
                    items   : [
                        Ext.apply({
                            xtype       : 'combobox',
                            itemId      : 'vendor',
                            label       : 'Vendor',
                            placeholder : 'Pick one to browse its attributes',
                            queryMode   : 'local',
                            valueField  : 'id',
                            displayField: 'name',
                            forceSelection: true,
                            anyMatch    : true,
                            typeAhead   : false,
                            autoSelect  : false,
                            isFormField : false,     // Only a browsing aid: not part of what is saved
                            itemTpl     : '<div>{name}</div><tpl if="has_number"><div class="rd-muted rd-small">PEN {number}</div></tpl>',
                            listeners   : { select: 'onVendorSelect' }
                        }, F),
                        Ext.apply({
                            xtype       : 'combobox',
                            itemId      : 'attribute',
                            label       : 'Attribute',
                            required    : true,
                            requiredMessage: 'Pick or type an attribute',
                            placeholder : 'e.g. Session-Timeout',
                            queryMode   : 'local',
                            valueField  : 'name',
                            displayField: 'name',
                            forceSelection: false,
                            anyMatch    : true,
                            typeAhead   : false,
                            autoSelect  : false,
                            store       : { fields: ['id', 'name', 'number', 'type', 'has_tag'], data: [] },
                            itemTpl     : '<div>{name}<tpl if="has_tag"> <i class="x-fa fa-tag rd-muted"></i></tpl></div><div class="rd-muted rd-small">No {number} · {type}</div>',
                            listeners   : { select: 'onAttributeSelect' }
                        }, F)
                    ]
                }, {
                    xtype   : 'container',
                    cls     : 'rd-form3',
                    layout  : 'auto',
                    items   : [
                        Ext.apply({ xtype: 'selectfield', itemId: 'tag', label: 'Tag', autoSelect: false, hidden: true, options: tags, value: 0 }, F),
                        Ext.apply({ xtype: 'selectfield', itemId: 'op', label: 'Operator', autoSelect: false,
                            options: ops.map(function (o) { return { text: o, value: o }; }), value: ':=' }, F),
                        Ext.apply({ xtype: 'textfield', itemId: 'value', label: 'Value', required: true, requiredMessage: 'Give a value', autoComplete: false }, F)
                    ]
                },
                Ext.apply({ xtype: 'textfield', itemId: 'comment', label: 'Comment', placeholder: 'Optional', autoComplete: false }, F)
                ]
            }]
        };
    },

    buildItems: function () {
        var me = this, F = me.F;
        return [{
            xtype       : 'component',
            reference   : 'head',
            cls         : 'rd-d-head'
        }, {
            xtype       : 'formpanel',
            reference   : 'form',
            cls         : 'rd-d-form',
            flex        : 1,
            layout      : 'fit',
            padding     : 0,
            scrollable  : false,
            items       : [{
            xtype       : 'container',
            reference   : 'body',
            cls         : 'rd-d-body',
            scrollable  : 'y',
            layout      : 'auto',
            items       : [{
                xtype   : 'component',
                reference: 'sysWarn',
                cls     : 'rd-note warn',
                hidden  : true
            }, {
                xtype   : 'component',
                reference: 'ownedNote',
                cls     : 'rd-note',
                hidden  : true
            }, {
                xtype   : 'component',
                cls     : 'rd-section-t',
                html    : 'Component'
            }, Ext.apply({
                xtype       : 'textfield',
                reference   : 'name',
                name        : 'name',
                label       : 'Name',
                required    : true,
                requiredMessage: 'Give the component a name',
                autoComplete: false
            }, F), {
                xtype   : 'component',
                reference: 'nameHint',
                cls     : 'rd-hint'
            }, {
                xtype   : 'container',
                reference: 'forSystemRow',
                cls     : 'rd-switch',
                layout  : { type: 'hbox', align: 'center' },
                items   : [
                    { xtype: 'component', reference: 'forSystemText', flex: 1, html: '<div class="t">System wide</div><div class="s">Every cloud can use this component</div>' },
                    { xtype: 'togglefield', reference: 'forSystem', cls: 'rd-toggle' }
                ]
            }, {
                xtype   : 'component',
                reference: 'usedBy'
            }, {
                xtype   : 'component',
                cls     : 'rd-section-t',
                html    : 'Attributes'
            }, {
                xtype   : 'component',
                reference: 'entriesHint',
                cls     : 'rd-hint'
            }, {
                xtype   : 'container',
                reference: 'entries',
                cls     : 'rd-rules',
                layout  : 'auto'
            }, {
                xtype   : 'button',
                reference: 'addEntryBtn',
                cls     : 'rd-btn',
                iconCls : 'x-fa fa-plus',
                text    : 'Add attribute',
                handler : 'onAddEntry'
            }]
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
                { xtype: 'button', reference: 'delBtn', cls: 'rd-btn ghost danger', text: 'Delete', handler: 'onDelete' },
                { xtype: 'component', reference: 'dirtyFlag', cls: 'rd-dirty', html: '● Unsaved changes', hidden: true },
                { xtype: 'component', flex: 1 },
                { xtype: 'button', reference: 'cancelBtn', cls: 'rd-btn', text: 'Cancel', handler: 'onCancel' },
                { xtype: 'button', reference: 'saveBtn', cls: 'rd-btn primary', text: 'Save changes', handler: 'onSave' }
            ]
        }];
    }
});
