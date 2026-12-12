/**
 * Unknown nodes list. Add to mesh (also a row tap): pick a mesh, then the node drawer with the
 * MAC filled in; saving it adds the node and takes it off this list. Redirect: send the device
 * to another server. Delete: forget it (it comes back when it asks again). Add to AP profile
 * waits for APdesk in the Modern GUI.
 */
Ext.define('Rd.view.meshes.vcUnknownNodes', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcUnknownNodes',

    requires: [
        'Rd.store.sUnknownNodes'
    ],

    STORE       : 'Rd.store.sUnknownNodes',
    API         : 'cUnknownNodes',
    COLS_KEY    : 'rd-unknown-nodes-columns-v1',
    NOUN        : ['unknown node', 'unknown nodes'],
    TITLE       : 'Unknown nodes',
    LABEL_FIELD : 'mac',
    SEARCH_FIELD: 'mac',

    ACTIONS: {
        back        : { place: 'head', text: 'Mesh networks', icon: 'fa-arrow-left', fn: 'onBack', cls: 'ghost' },
        nodes       : { place: 'head', text: 'Mesh nodes', icon: 'fa-sitemap', fn: 'onNodes' },
        attachMesh  : { place: 'bulk', text: 'Add to mesh', icon: 'fa-plus', fn: 'onAttachSel', single: true, cls: 'primary' },
        attachAp    : { place: 'bulk', text: 'Add to AP profile', icon: 'fa-wifi', fn: 'onAttachApSel', single: true },
        redirect    : { place: 'bulk', text: 'Redirect', icon: 'fa-random', fn: 'onRedirectSel', single: true },
        'delete'    : { place: 'bulk', text: 'Delete', icon: 'fa-trash', fn: 'onBulkDelete', cls: 'danger' }
    },

    renderActions: function (rights) {
        if (rights) {
            var ids = ['back', 'nodes'].concat(rights.ids);
            rights = Ext.apply({}, { ids: ids, has: function (id) { return ids.indexOf(id) !== -1; } }, rights);
        }
        this.callParent([rights]);
    },

    headHtml: function (total) {
        var U = Rd.util.Ui, S = Rd.util.Session;
        return '<div class="rd-crumb">' + U.esc(S.cloudName || '') + ' › <a href="#cloud/' + S.cloudId + '/meshes">Mesh networks</a></div>' +
            '<h1>' + U.esc(this.TITLE) + '</h1><p>' + this.countHtml(total) + ' · devices that asked for a config but are in no mesh or AP profile</p>';
    },

    onBack: function () {
        this.redirectTo(Rd.getApplication().getController('cMeshes').listHash());
    },

    onNodes: function () {
        this.redirectTo(Rd.getApplication().getController('cMeshNodeLists').listHash());
    },

    onBulkDelete: function () {
        var me = this, U = Rd.util.Ui, sel = me.selected(), ids = me.ids(), what = me.plural(ids.length);
        if (!ids.length) { return; }
        U.confirm('Delete ' + me.NOUN[ids.length === 1 ? 0 : 1],
            'Forget ' + (ids.length === 1 ? '<b class="mono">' + U.esc(sel[0].get('mac')) + '</b>' : what) + '? ' +
            (ids.length === 1 ? 'It comes back here when it next asks' : 'They come back here when they next ask') + ' for a config.',
            function (btn) {
                if (btn !== 'yes') { return; }
                me.api().del(ids).then(function () {
                    U.toast('Deleted ' + what);
                    me.onClearSelection();
                    me.store.load();
                }, function (err) {
                    U.toast(U.errorText(err, 'Could not delete'));
                    me.store.load();
                });
            });
    },

    onRowTap: function (grid, loc) {
        var me = this, rights = me.api().currentRights;
        if (!loc.record || (loc.column && loc.column.isSelectionColumn) ||
            (loc.event && Ext.fly(loc.event.target).up('.x-selectioncolumn,.x-checkcell,.x-selection-column,.x-checkbox-el', 6))) {
            return;
        }
        if (rights && !rights.fallback && !rights.has('attachMesh')) {
            return;
        }
        me.afterRowTap(function () { me.attach(loc.record); });
    },

    onAttachSel: function () {
        var r = this.one();
        if (r) { this.attach(r); }
    },

    onAttachApSel: function () {
        var r = this.one();
        if (r) { this.attach(r, true); }
    },

    /**
     * Pick a mesh (or with ap, an AP profile), then the node drawer of that mesh (the AP drawer
     * of that profile) with the MAC filled in.
     */
    attach: function (r, ap) {
        var me = this, U = Rd.util.Ui, dlg, K = ap ?
            { title: 'Add to an AP profile', field: 'AP profile', pick: 'Pick an AP profile', what: 'an access point', none: 'This cloud has no AP profile yet',
                unit: 'access point', load: 'apProfiles', err: 'Could not load the AP profiles', drawer: Rd.view.aps.pnlApDevice } :
            { title: 'Add to a mesh', field: 'Mesh', pick: 'Pick a mesh', what: 'a node', none: 'This cloud has no mesh yet',
                unit: 'node', load: 'meshes', err: 'Could not load the meshes', drawer: Rd.view.meshes.pnlMeshNode };
        dlg = Ext.create({
            xtype       : 'dialog',
            cls         : 'rd-dialog',
            title       : K.title,
            width       : 440,
            closable    : true,
            alwaysOnTop : true,
            layout      : { type: 'vbox', align: 'stretch' },
            defaults    : { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under' },
            items: [{
                xtype   : 'component',
                cls     : 'rd-hint',
                html    : 'Add <b class="mono">' + U.esc(r.get('mac')) + '</b> as ' + K.what + '. Next you pick its model and name; it gets its settings the next time it asks.'
            }, {
                xtype       : 'combobox',
                itemId      : 'mesh',
                label       : K.field,
                placeholder : 'Loading…',
                required    : true,
                queryMode   : 'local',
                anyMatch    : true,
                forceSelection: true,
                displayField: 'name',
                valueField  : 'id',
                itemTpl     : '<div class="rd-hwopt"><div><b>{name:htmlEncode}</b><div class="s">{nodes} ' + K.unit + '<tpl if="nodes != 1">s</tpl></div></div></div>',
                store       : { fields: ['id', 'name', 'nodes'], data: [] }
            }],
            buttons: [{
                text    : 'Cancel',
                cls     : 'rd-btn',
                handler : function () { dlg.destroy(); }
            }, {
                text    : 'Next',
                cls     : 'rd-btn primary',
                itemId  : 'next',
                disabled: true,
                handler : function () {
                    var f = dlg.down('#mesh'), m = f.getSelection();
                    if (!m) { f.setError(K.pick); return; }
                    dlg.destroy();
                    K.drawer.open(m.get('id'), null, function () {
                        Rd.util.Ui.toast('Added ' + r.get('mac') + ' to ' + m.get('name') + '. It gets its settings the next time it asks.');
                        me.onClearSelection();
                        me.store.load();
                    }, { mac: r.get('mac'), name: r.get('name') || '', rdSub: 'Into ' + m.get('name') + ', from unknown nodes' });
                }
            }]
        });
        dlg.show();
        me.api()[K.load]().then(function (list) {
            var f;
            if (dlg.destroyed) { return; }
            f = dlg.down('#mesh');
            f.getStore().setData(list);
            f.setPlaceholder(list.length ? K.pick : K.none);
            if (list.length === 1) { f.setValue(list[0].id); }
            dlg.down('#next').setDisabled(!list.length);
        }, function (err) {
            if (dlg.destroyed) { return; }
            U.toast(U.errorText(err, K.err));
        });
    },

    onRedirectSel: function () {
        var me = this, U = Rd.util.Ui, r = me.one(), dlg;
        if (!r) { return; }
        dlg = Ext.create({
            xtype       : 'dialog',
            cls         : 'rd-dialog',
            title       : 'Redirect to another server',
            width       : 460,
            closable    : true,
            alwaysOnTop : true,
            layout      : { type: 'vbox', align: 'stretch' },
            defaults    : { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under' },
            items: [{
                xtype   : 'component',
                cls     : 'rd-hint',
                html    : 'The next time <b class="mono">' + U.esc(r.get('mac')) + '</b> asks for a config, it is told to ask this server from then on. ' +
                    'Use it for a device that belongs to another RADIUSdesk server.'
            }, {
                xtype       : 'textfield',
                itemId      : 'server',
                label       : 'Server (name or IP address)',
                placeholder : 'radiusdesk.example.com',
                required    : true,
                value       : r.get('new_server') || '',
                validators  : function (v) {
                    v = String(v || '').trim();
                    if (!v) { return 'Enter the server'; }
                    if (/^[a-z]+:\/\//i.test(v)) { return 'Only the name, without http:// or https://'; }
                    return /^[A-Za-z0-9.\-]+(:\d{1,5})?$/.test(v) ? true : 'A host name or IP address, like radiusdesk.example.com';
                }
            }, {
                xtype       : 'segmentedbutton',
                itemId      : 'proto',
                cls         : 'rd-seg',
                allowDepress: false,
                value       : r.get('new_server_protocol') || 'https',
                items       : [{ text: 'HTTPS', value: 'https' }, { text: 'HTTP', value: 'http' }]
            }],
            buttons: [{
                text    : 'Cancel',
                cls     : 'rd-btn',
                handler : function () { dlg.destroy(); }
            }, {
                text    : 'Redirect',
                cls     : 'rd-btn primary',
                handler : function (btn) {
                    var f = dlg.down('#server'), server = String(f.getValue() || '').trim();
                    if (!f.validate()) { return; }
                    btn.disable();
                    me.api().redirect(r.getId(), server, dlg.down('#proto').getValue()).then(function () {
                        U.toast(r.get('mac') + ' goes to ' + server + ' the next time it asks');
                        dlg.destroy();
                        me.store.load();
                    }, function (err) {
                        btn.enable();
                        U.toast(U.errorText(err, 'Could not save the redirect'));
                    });
                }
            }]
        });
        dlg.show();
    }
});
