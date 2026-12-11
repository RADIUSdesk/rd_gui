/**
 * Picks a mesh's group: one of the networks of the current cloud (Classic's winSelectCloud,
 * limited to the current cloud as Classic limits it). The networks come from the clouds tree
 * (cMeshes.networks).
 *
 *   Rd.view.meshes.pnlMeshGroupPick.pick(currentNetworkId, function (net) { ... })
 *   net: { id: 'Networks_<id>', name, site }
 */
Ext.define('Rd.view.meshes.pnlMeshGroupPick', {
    statics: {
        pick: function (current, done) {
            var U = Rd.util.Ui, dlg, cmb, cur = String(current || '').replace(/^\w+?_/, '');
            dlg = Ext.create({
                xtype       : 'dialog',
                cls         : 'rd-dialog',
                title       : 'Group',
                width       : 460,
                closable    : true,
                alwaysOnTop : true,
                layout      : { type: 'vbox', align: 'stretch' },
                items: [{
                    xtype   : 'component',
                    cls     : 'rd-hint',
                    html    : 'The network in ' + U.esc(Rd.util.Session.cloudName || 'this cloud') + ' this mesh belongs to. Sites and networks are set up in the Classic GUI (Clouds).'
                }, {
                    xtype       : 'combobox',
                    itemId      : 'net',
                    label       : 'Network',
                    labelAlign  : 'top',
                    cls         : 'rd-field',
                    errorTarget : 'under',
                    queryMode   : 'local',
                    displayField: 'label',
                    valueField  : 'id',
                    anyMatch    : true,
                    forceSelection: true,
                    clearable   : false,
                    placeholder : 'Loading…',
                    store       : { fields: ['id', 'name', 'site', 'label'], data: [] }
                }],
                buttons: [{
                    text    : 'Cancel',
                    cls     : 'rd-btn',
                    handler : function () { dlg.destroy(); }
                }, {
                    text    : 'Use this network',
                    cls     : 'rd-btn primary',
                    handler : function () {
                        var r = cmb.getSelection();
                        if (!r) {
                            cmb.setError('Pick a network');
                            return;
                        }
                        dlg.destroy();
                        done({ id: r.get('id'), name: r.get('name'), site: r.get('site') });
                    }
                }]
            });
            cmb = dlg.down('#net');
            dlg.show();
            Rd.getApplication().getController('cMeshes').networks().then(function (list) {
                var hit;
                if (dlg.destroyed) { return; }
                cmb.getStore().setData(list.map(function (n) { return Ext.apply({ label: n.site + ' › ' + n.name }, n); }));
                cmb.setPlaceholder(list.length ? 'Pick or type to search' : 'This cloud has no networks yet');
                hit = Ext.Array.findBy(list, function (n) { return String(n.id).replace(/^\w+?_/, '') === cur; });
                if (hit) { cmb.setValue(hit.id); }
            }, function (err) {
                if (dlg.destroyed) { return; }
                cmb.setPlaceholder('');
                cmb.setError(U.errorText(err, 'Could not load the networks'));
            });
        }
    }
});
