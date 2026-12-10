/**
 * Profiles list. The shared list behaviour (filters, chips, columns, paging, rights-based
 * actions) is in Rd.view.common.vcList; this adds the profile actions:
 * New profile, Edit (simple editor), FUP (FUP editor), Components (Classic's Advanced edit)
 * and Delete. Profile components opens that screen; a component chip in the list opens
 * that component.
 */
Ext.define('Rd.view.profiles.vcProfiles', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcProfiles',

    requires: [
        'Rd.store.sProfiles'
    ],

    STORE       : 'Rd.store.sProfiles',
    API         : 'cProfiles',
    COLS_KEY    : 'rd-profiles-columns-v1',
    NOUN        : ['profile', 'profiles'],
    TITLE       : 'Profiles',
    LABEL_FIELD : 'name',
    SEARCH_FIELD: 'name',

    ACTIONS: {
        profile_components: { place: 'head', text: 'Profile components', icon: 'fa-puzzle-piece', fn: 'onProfileComponents' },
        add             : { place: 'head', text: 'New profile',  icon: 'fa-plus',      fn: 'onAdd', cls: 'primary' },
        edit            : { place: 'bulk', text: 'Edit',         icon: 'fa-pen',       fn: 'onEditSel', single: true },
        fup             : { place: 'bulk', text: 'FUP',          icon: 'fa-handshake', fn: 'onFupSel', single: true },
        advanced_edit   : { place: 'bulk', text: 'Components',   icon: 'fa-cogs',      fn: 'onComponents' },
        'delete'        : { place: 'bulk', text: 'Delete',       icon: 'fa-trash',     fn: 'onBulkDelete', cls: 'danger' }
    },

    // ------------------------------------------------------------ Toolbar filters

    /*
     * Classic's grid has a System Wide filter (for_system == true), but the backend fails on
     * it: CommonQueryFlat::_common_filter has `if($model = 'PrivatePskEntries')` (an assignment),
     * so the query filters on PrivatePsks.cloud_id and MySQL refuses it (Unknown column).
     * Add the filter here again once the backend compares with ==.
     */

    // ------------------------------------------------------------ Actions

    onAdd: function () {
        Rd.view.profiles.pnlProfile.open(null, this.store);
    },

    onProfileComponents: function () {
        this.redirectTo(Rd.getApplication().getController('cProfileComponents').listHash());
    },

    /** A tap on a component chip opens that component; elsewhere on the row, the profile. */
    onRowTap: function (grid, loc) {
        var t = loc.event && loc.event.target, chip = t && t.closest && t.closest('[data-comp]'), me = this;
        if (chip && loc.record) {
            me.afterRowTap(function () {
                Rd.getApplication().getController('cProfileComponents').openByName(chip.getAttribute('data-comp'));
            });
            return;
        }
        me.callParent(arguments);
    },

    onEditSel: function () {
        var r = this.one();
        if (r) {
            Rd.view.profiles.pnlProfile.openMode = 'simple';
            this.redirectTo(this.api().itemHash(r.getId()));
        }
    },

    onFupSel: function () {
        var r = this.one();
        if (r) {
            Rd.view.profiles.pnlProfile.openMode = 'fup';
            this.redirectTo(this.api().itemHash(r.getId()));
        }
    },

    /** As the shared delete, but says so when system wide profiles are in the selection. */
    onBulkDelete: function () {
        var me = this, sel = me.selected(), ids = me.ids(), what = me.plural(ids.length),
            sys = sel.filter(function (r) { return r.get('for_system'); }).length;
        if (!ids.length) { return; }
        Rd.util.Ui.confirm('Delete profiles', 'Delete ' + what + '? This cannot be undone.' +
            (sys ? '<br><br><b>' + (sys === 1 ? 'One of them is' : sys + ' of them are') + ' system wide</b>: deleting removes ' +
                (sys === 1 ? 'it' : 'them') + ' from every cloud.' : ''),
            function (btn) {
                if (btn !== 'yes') { return; }
                me.api().del(ids).then(function () {
                    Rd.util.Ui.toast('Deleted ' + what);
                    me.api().changed();
                    me.onClearSelection();
                    me.store.load();
                }, function (err) {
                    Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not delete'));
                    me.store.load();
                });
            });
    },

    /**
     * Classic's Advanced edit (winComponentManage): add a profile component to every selected
     * profile (with a priority, 1 to 5, higher wins) or take one away from them.
     * The backend also sets each selected profile's cloud: system wide when root ticks
     * System wide, else the current cloud (so a system wide profile moves into this cloud).
     */
    onComponents: function () {
        var me = this, api = me.api(), sel = me.selected(), ids = me.ids(), root = api.isRoot(),
            sys = sel.filter(function (r) { return r.get('for_system'); }).length, dlg, U = Rd.util.Ui;
        if (!ids.length) { return; }

        dlg = Ext.create({
            xtype       : 'dialog',
            cls         : 'rd-dialog',
            title       : 'Components of ' + me.plural(ids.length),
            width       : 460,
            closable    : true,
            alwaysOnTop : true,
            layout      : { type: 'vbox', align: 'stretch' },
            defaults    : { labelAlign: 'top', cls: 'rd-field', clearable: false, errorTarget: 'under' },
            items: [{
                xtype   : 'component',
                cls     : 'rd-hint',
                html    : ids.length === 1 ? 'Changes the components of <b>' + U.esc(sel[0].get('name')) + '</b>.' :
                    'Makes the same change to each selected profile.'
            }, {
                xtype   : 'container',
                cls     : 'rd-field',
                layout  : { type: 'vbox', align: 'start' },
                items   : [
                    { xtype: 'component', cls: 'rd-lbl', html: 'Action' },
                    {
                        xtype       : 'segmentedbutton',
                        itemId      : 'rb',
                        cls         : 'rd-seg',
                        allowDepress: false,
                        value       : 'add',
                        items       : [
                            { text: 'Add a component', value: 'add' },
                            { text: 'Remove a component', value: 'remove' }
                        ],
                        listeners   : {
                            change: function (seg, v) { dlg.down('#priority').setHidden(v !== 'add'); }
                        }
                    }
                ]
            }, {
                xtype       : 'selectfield',
                itemId      : 'component',
                label       : 'Profile component',
                displayField: 'name',
                valueField  : 'id',
                autoSelect  : false,
                required    : true,
                placeholder : 'Loading…',
                store       : { fields: ['id', 'name'], data: [] }
            }, {
                xtype       : 'spinnerfield',
                itemId      : 'priority',
                label       : 'Priority (higher takes priority)',
                minValue    : 1,
                maxValue    : 5,
                stepValue   : 1,
                decimals    : 0,
                value       : 5
            }, {
                xtype   : 'container',
                cls     : 'rd-switch',
                hidden  : !root,
                layout  : { type: 'hbox', align: 'center' },
                items   : [
                    { xtype: 'component', flex: 1, html: '<div class="t">System wide</div><div class="s">Off: the profiles belong to ' + U.esc(Rd.util.Session.cloudName || 'this cloud') + '</div>' },
                    { xtype: 'togglefield', itemId: 'for_system', cls: 'rd-toggle', value: sys > 0 && sys === ids.length }
                ]
            }, {
                xtype   : 'component',
                cls     : 'rd-hint rd-warnhint',
                hidden  : root || !sys,
                html    : (sys === 1 ? 'One selected profile is' : sys + ' selected profiles are') + ' system wide. ' +
                    'Saving moves ' + (sys === 1 ? 'it' : 'them') + ' into ' + U.esc(Rd.util.Session.cloudName || 'this cloud') +
                    ' (the backend does this, as in the Classic GUI).'
            }],
            buttons: [{
                text    : 'Cancel',
                cls     : 'rd-btn',
                handler : function () { dlg.destroy(); }
            }, {
                text    : 'Apply',
                cls     : 'rd-btn primary',
                handler : function (btn) {
                    var cmp = dlg.down('#component'), rb = dlg.down('#rb').getValue(), p;
                    if (!cmp.getValue()) {
                        cmp.setError('Pick a component');
                        return;
                    }
                    p = { rb: rb, component_id: cmp.getValue() };
                    if (rb === 'add') {
                        p.priority = Math.max(1, Math.min(5, parseInt(dlg.down('#priority').getValue(), 10) || 5));
                    }
                    if (root && dlg.down('#for_system').getValue()) {
                        p.for_system = 'for_system';
                    }
                    btn.disable();
                    api.manageComponents(ids, p).then(function () {
                        U.toast((rb === 'add' ? 'Added ' : 'Removed ') + cmp.getSelection().get('name') + (rb === 'add' ? ' to ' : ' from ') + me.plural(ids.length));
                        api.changed();
                        dlg.destroy();
                        me.store.load();
                    }, function (err) {
                        btn.enable();
                        U.toast(U.errorText(err, 'Could not change the components'));
                    });
                }
            }]
        });
        dlg.show();
        api.loadComponents().then(function (items) {
            var c = dlg.down('#component');
            if (dlg.destroyed) { return; }
            c.getStore().setData(items.map(function (i) { return { id: i.id, name: i.name }; }));
            c.setPlaceholder(items.length ? 'Pick one' : 'No profile components in this cloud');
        }, function (err) {
            if (!dlg.destroyed) {
                dlg.down('#component').setPlaceholder('Could not load');
                U.toast(U.errorText(err, 'Could not load the profile components'));
            }
        });
    }
});
