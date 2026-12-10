/**
 * Right-side drawer to add or rename an SSID of a realm (Classic's winRealmSsidAdd and
 * winRealmSsidEdit), from the PMKs page.
 *
 *   Rd.view.realms.pnlRealmSsid.open(ssid, listController)   // ssid null = add
 *   Rd.view.realms.pnlRealmSsid.confirmDelete(ssid, listController)
 */
Ext.define('Rd.view.realms.pnlRealmSsid', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlRealmSsid',

    requires    : [
        'Rd.view.realms.vcRealmSsid'
    ],

    statics: {
        open: function (ssid, list) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.realms.pnlRealmSsid');
                Ext.Viewport.add(d);
            }
            d.getController().edit(ssid, list);
            return d;
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.getController().close();
            }
        },

        /** Asks, then deletes the SSID and with it its PMKs. */
        confirmDelete: function (ssid, list, done) {
            var U = Rd.util.Ui, api = Rd.getApplication().getController('cRealmPmks');
            api.pmkCount(ssid.id).then(function (n) { return n; }, function () { return null; }).then(function (n) {
                U.confirm('Delete SSID', 'Delete SSID <b>' + U.esc(ssid.name) + '</b>' +
                    (n ? ' and its <b>' + n + ' PMK' + (n === 1 ? '' : 's') + '</b>' : '') + '? This cannot be undone.<br><br>' +
                    'Private PSK clients on that SSID can then no longer be told apart.', function (btn) {
                    if (btn !== 'yes') { return; }
                    api.delSsid(ssid.id).then(function () {
                        U.toast('Deleted SSID ' + ssid.name);
                        if (done) { done(); }
                        if (list && !list.destroyed) { list.ssidsChanged(0); }
                    }, function (err) {
                        U.toast(U.errorText(err, 'Could not delete'));
                    });
                });
            });
        }
    },

    controller  : 'vcRealmSsid',
    side        : 'right',
    cls         : 'rd-drawer rd-rvlan rd-rssid',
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
            xtype           : 'textfield',
            name            : 'name',
            reference       : 'name',
            label           : 'SSID name',
            labelAlign      : 'top',
            cls             : 'rd-field',
            errorTarget     : 'under',
            clearable       : false,
            autoComplete    : false,
            autoCapitalize  : false,
            required        : true,
            requiredMessage : 'Enter the SSID name',
            maxLength       : 32,
            validators      : function (v) {
                return !v || String(v).length <= 32 ? true : 'An SSID is at most 32 characters';
            },
            listeners       : { change: 'markDirty' }
        }, {
            xtype       : 'component',
            reference   : 'hint',
            cls         : 'rd-hint'
        }, {
            xtype       : 'component',
            reference   : 'info'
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
            { xtype: 'button', reference: 'saveBtn', cls: 'rd-btn primary', text: 'Save', handler: 'onSave' }
        ]
    }]
});
