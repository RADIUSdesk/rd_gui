/**
 * "Upload CSV list" of the APs list (Classic's winApImport): a right-side drawer with the AP
 * profile the APs go into, the CSV file, its columns and the result.
 *   Rd.view.aps.pnlApImport.open(listStore)
 */
Ext.define('Rd.view.aps.pnlApImport', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlApImport',

    requires    : ['Rd.view.aps.vcApImport'],

    statics: {
        open: function (store) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.aps.pnlApImport');
                Ext.Viewport.add(d);
            }
            d.show();
            d.getController().start(store);
            return d;
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) { d.hide(); }
        }
    },

    controller  : 'vcApImport',
    side        : 'right',
    cls         : 'rd-drawer rd-import',
    modal       : true,
    hideOnMaskTap: true,
    padding     : 0,
    width       : 560,
    maxWidth    : '100%',
    layout      : { type: 'vbox', align: 'stretch' },

    items: [{
        xtype       : 'component',
        reference   : 'head',
        cls         : 'rd-d-head'
    }, {
        xtype       : 'container',
        cls         : 'rd-d-body',
        flex        : 1,
        scrollable  : 'y',
        layout      : { type: 'vbox', align: 'stretch' },
        items: [{
            xtype       : 'combobox',
            reference   : 'profile',
            label       : 'Into AP profile',
            labelAlign  : 'top',
            cls         : 'rd-field',
            errorTarget : 'under',
            placeholder : 'Loading…',
            queryMode   : 'local',
            anyMatch    : true,
            forceSelection: true,
            displayField: 'name',
            valueField  : 'id',
            itemTpl     : '<div class="rd-hwopt"><div><b>{name:htmlEncode}</b><div class="s">{nodes} access point<tpl if="nodes != 1">s</tpl></div></div></div>',
            store       : { fields: ['id', 'name', 'nodes'], data: [] },
            listeners   : { change: 'onProfile' }
        }, {
            xtype   : 'component',
            reference: 'pick',
            cls     : 'rd-imp-pick'
        }, {
            xtype   : 'component',
            reference: 'status',
            cls     : 'rd-imp-status',
            hidden  : true
        }, {
            xtype   : 'component',
            reference: 'help',
            cls     : 'rd-imp-help'
        }]
    }, {
        xtype   : 'container',
        cls     : 'rd-d-foot',
        layout  : { type: 'hbox', align: 'center' },
        items: [
            { xtype: 'component', flex: 1 },
            { xtype: 'button', reference: 'closeBtn', cls: 'rd-btn', text: 'Cancel', handler: 'onClose' },
            { xtype: 'button', reference: 'importBtn', cls: 'rd-btn primary', text: 'Upload', iconCls: 'x-fa fa-upload', disabled: true, handler: 'onImport' }
        ]
    }]
});
