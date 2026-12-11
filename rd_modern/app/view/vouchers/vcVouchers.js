/**
 * Vouchers list. The shared list behaviour (filters, chips, columns, paging, rights-based
 * actions) is in Rd.view.common.vcList; this adds the vouchers' toolbar filters (Realm,
 * Status) and actions (add, PDF, password, email details).
 */
Ext.define('Rd.view.vouchers.vcVouchers', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcVouchers',

    requires: [
        'Rd.store.sVouchers'
    ],

    STORE       : 'Rd.store.sVouchers',
    API         : 'cVouchers',
    COLS_KEY    : 'rd-vouchers-columns-v1',
    NOUN        : ['voucher', 'vouchers'],
    TITLE       : 'Vouchers',
    LABEL_FIELD : 'name',
    SEARCH_FIELD: 'name',

    ACTIONS: {
        upload      : { place: 'head', text: 'Import CSV',    icon: 'fa-upload',     todo: true },
        csv         : { place: 'head', text: 'Export CSV',    icon: 'fa-download',   fn: 'onExport' },
        pdf         : { place: 'head', text: 'PDF',           icon: 'fa-file-pdf',   fn: 'onPdf' },
        add         : { place: 'head', text: 'Add vouchers',  icon: 'fa-plus',       fn: 'onAdd', cls: 'primary' },
        edit        : { place: 'bulk', text: 'Edit',          icon: 'fa-pen',        fn: 'onEditSel', single: true },
        password    : { place: 'bulk', text: 'Password',      icon: 'fa-lock',       fn: 'onPasswordSel', single: true },
        email       : { place: 'bulk', text: 'Email details', icon: 'fa-envelope',   fn: 'onEmailSel', single: true },
        pdfSel      : { place: 'bulk', text: 'PDF',           icon: 'fa-file-pdf',   fn: 'onPdf' },
        test_radius : { place: 'bulk', text: 'Test RADIUS',   icon: 'fa-heartbeat',  fn: 'onTestRadius', single: true },
        graph       : { place: 'bulk', text: 'Graphs',        icon: 'fa-chart-bar',  fn: 'onGraph', single: true },
        'delete'    : { place: 'bulk', text: 'Delete',        icon: 'fa-trash',      fn: 'onBulkDelete', cls: 'danger' }
    },

    /**
     * Classic's Add and PDF buttons cover more than one place here: Add's menu has
     * "Import CSV List" (not ported: shown dashed), and PDF also prints just the selection.
     */
    renderActions: function (rights) {
        if (rights) {
            var ids = rights.ids.slice();
            if (rights.has('add') && ids.indexOf('upload') === -1) { ids.push('upload'); }
            if (rights.has('pdf') && ids.indexOf('pdfSel') === -1) { ids.push('pdfSel'); }
            rights = Ext.apply({}, { ids: ids, has: function (id) { return ids.indexOf(id) !== -1; } }, rights);
        }
        this.callParent([rights]);
    },

    // ------------------------------------------------------------ Toolbar filters

    toolbarFilters: function () {
        var me = this, f = [], realm = me.selValue('fRealm'), status = me.selValue('fStatus');
        if (realm) {
            f.push({ id: 'realm', property: 'realm', operator: 'like', value: realm });
        }
        if (status) {
            f.push({ id: 'status', property: 'status', operator: 'in', value: [status] });
        }
        return f;
    },

    clearToolbar: function () {
        this.lookup('fRealm').setValue('');
        this.lookup('fStatus').setValue('');
    },

    fillLookups: function (lk) {
        this.fillRealmSelect(this.lookup('fRealm'), lk.realms);
    },

    onCloudReset: function () {
        this.lookup('fRealm').setValue('');
    },

    // ------------------------------------------------------------ Actions

    onAdd: function () {
        Rd.view.vouchers.pnlVoucher.open(null, this.store);
    },

    /** Opens the voucher on its Status tab, where the password is changed. */
    onPasswordSel: function () {
        var r = this.one();
        if (!r) { return; }
        if (r.get('password') === r.get('name')) {
            Rd.util.Ui.toast('Single field vouchers have no separate password');
            return;
        }
        Rd.view.vouchers.pnlVoucher.openTab = 'status';
        this.redirectTo(this.api().itemHash(r.getId()));
    },

    /** Classic's Graphs: usage of the selected one, in a drawer over the list. */
    onGraph: function () {
        var r = this.one();
        if (r) {
            Rd.view.common.pnlUsageSheet.open({ graphType: 'voucher', item: r.get('name'), title: r.get('name'), sub: 'Voucher · usage', icon: 'ticket', mono: true });
        }
    },

    /** Classic's RADIUS client window, for the selected voucher. */
    onTestRadius: function () {
        var r = this.one();
        if (r) {
            Rd.view.common.pnlRadiusTest.open({ userType: 'voucher', id: r.getId(), name: r.get('name') });
        }
    },

    onEmailSel: function () {
        var me = this, r = me.one();
        if (!r) { return; }
        me.emailDialog('Email voucher details',
            'Sends voucher <b class="mono">' + Rd.util.Ui.esc(r.get('name')) + '</b> by email.',
            '',
            function (email, message) { return me.api().emailDetails(r.getId(), email, message); });
    },

    /**
     * Classic's winVoucherPdf: page format, language, orientation, logo / QR code / nothing,
     * and what to include. With a selection it can print just those; otherwise it prints every
     * voucher that matches the current filters.
     */
    onPdf: function () {
        var me = this, api = me.api(), sel = me.ids(), dlg;
        if (!me.store.getCount()) {
            Rd.util.Ui.toast('Nothing to print: the list is empty');
            return;
        }
        api.loadPdfOptions().then(function (o) {
            var d = o.defaults, inc = function (name, label) {
                return {
                    xtype   : 'container',
                    cls     : 'rd-check',
                    layout  : { type: 'hbox', align: 'center' },
                    items   : [
                        { xtype: 'component', flex: 1, html: label },
                        { xtype: 'togglefield', cls: 'rd-toggle', itemId: name, value: d[name] !== false }
                    ]
                };
            };
            dlg = Ext.create({
                xtype       : 'dialog',
                cls         : 'rd-dialog',
                title       : 'Vouchers as PDF',
                width       : 480,
                maxHeight   : '90%',
                scrollable  : 'y',
                closable    : true,
                alwaysOnTop : true,
                layout      : { type: 'vbox', align: 'stretch' },
                defaults    : { labelAlign: 'top', cls: 'rd-field', clearable: false },
                items: [{
                    xtype   : 'component',
                    cls     : 'rd-hint',
                    html    : sel.length ? '' : (me.store.getFilters().getCount() ?
                        'Prints every voucher that matches the current filters.' : 'Prints every voucher in this cloud.')
                }, {
                    xtype   : 'container',
                    cls     : 'rd-check',
                    hidden  : !sel.length,
                    layout  : { type: 'hbox', align: 'center' },
                    items   : [
                        { xtype: 'component', flex: 1, html: '<div class="t">Only the ' + sel.length + ' selected</div><div class="s">Switch off to print every voucher that matches the filters</div>' },
                        { xtype: 'togglefield', cls: 'rd-toggle', itemId: 'selected_only', value: true }
                    ]
                }, {
                    xtype       : 'selectfield',
                    itemId      : 'format',
                    label       : 'Page format',
                    displayField: 'name',
                    valueField  : 'id',
                    store       : { fields: ['id', 'name'], data: o.formats },
                    value       : d.format || (o.formats[0] && o.formats[0].id)
                }, {
                    xtype   : 'container',
                    cls     : 'rd-form2',
                    layout  : 'auto',
                    defaults: { labelAlign: 'top', cls: 'rd-field', clearable: false },
                    items   : [{
                        xtype       : 'selectfield',
                        itemId      : 'language',
                        label       : 'Language',
                        displayField: 'text',
                        valueField  : 'id',
                        store       : { fields: ['id', 'text'], data: o.languages.length ? o.languages : [{ id: d.language, text: d.language }] },
                        value       : d.language
                    }, {
                        xtype   : 'selectfield',
                        itemId  : 'orientation',
                        label   : 'Orientation',
                        options : [{ text: 'Portrait', value: 'P' }, { text: 'Landscape', value: 'L' }],
                        value   : d.orientation || 'P'
                    }]
                }, {
                    xtype   : 'container',
                    cls     : 'rd-field',
                    layout  : { type: 'vbox', align: 'start' },
                    items   : [
                        { xtype: 'component', cls: 'rd-lbl', html: 'Show on each voucher' },
                        {
                            xtype       : 'segmentedbutton',
                            itemId      : 'logo_or_qr',
                            cls         : 'rd-seg',
                            allowDepress: false,
                            value       : d.logo_or_qr || 'logo',
                            items       : [
                                { text: 'Logo', value: 'logo' },
                                { text: 'QR code', value: 'qr' },
                                { text: 'Nothing', value: 'nothing' }
                            ]
                        }
                    ]
                }, {
                    xtype: 'component', cls: 'rd-section-t', html: 'Include'
                },
                inc('date', 'Date'),
                inc('t_and_c', 'Terms and conditions'),
                inc('social_media', 'Social media'),
                inc('realm_detail', 'Realm detail'),
                inc('profile_detail', 'Profile detail'),
                inc('extra_fields', 'Extra field')],
                buttons: [{
                    text    : 'Cancel',
                    cls     : 'rd-btn',
                    handler : function () { dlg.destroy(); }
                }, {
                    text    : 'Open PDF',
                    cls     : 'rd-btn primary',
                    handler : function () {
                        var opts = {}, only = sel.length && dlg.down('#selected_only').getValue();
                        ['format', 'language', 'orientation'].forEach(function (k) { opts[k] = dlg.down('#' + k).getValue(); });
                        opts.logo_or_qr = dlg.down('#logo_or_qr').getValue();
                        ['date', 't_and_c', 'social_media', 'realm_detail', 'profile_detail', 'extra_fields'].forEach(function (k) {
                            opts[k] = !!dlg.down('#' + k).getValue();
                        });
                        api.exportPdf(opts, only ? sel : null, me.store);
                        dlg.destroy();
                    }
                }]
            });
            dlg.show();
        }, function (err) {
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load the PDF options'));
        });
    }
});
