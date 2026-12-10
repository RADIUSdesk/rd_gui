/**
 * "Import CSV" for Permanent users (Classic's winPermanentUserImport): a right-side drawer over the
 * list with the sample CSV, a file picker and the result, plus the way to the failures report.
 * Not routed. Rd.view.permanentUsers.pnlPermanentUsersImport.open(listStore)
 */
Ext.define('Rd.view.permanentUsers.pnlPermanentUsersImport', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlPermanentUsersImport',

    requires    : [
        'Rd.view.permanentUsers.vcPermanentUsersImport'
    ],

    statics: {
        open: function (store) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.permanentUsers.pnlPermanentUsersImport');
                Ext.Viewport.add(d);
            }
            d.show();
            d.getController().start(store);
            return d;
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.hide();
            }
        }
    },

    controller  : 'vcPermanentUsersImport',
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
            xtype   : 'component',
            reference: 'busyNote',
            cls     : 'rd-imp-note',
            hidden  : true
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
            { xtype: 'button', reference: 'failBtn', cls: 'rd-btn ghost', text: 'Previous failures', iconCls: 'x-fa fa-list-ol', handler: 'onFailures' },
            { xtype: 'component', flex: 1 },
            { xtype: 'button', reference: 'closeBtn', cls: 'rd-btn', text: 'Cancel', handler: 'onClose' },
            { xtype: 'button', reference: 'importBtn', cls: 'rd-btn primary', text: 'Import', iconCls: 'x-fa fa-upload', disabled: true, handler: 'onImport' }
        ]
    }]
});
