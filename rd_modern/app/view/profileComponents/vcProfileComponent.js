/**
 * Profile component drawer (Rd.view.profileComponents.pnlProfileComponent): loads the
 * component with its attributes (index-data-view), lets you change any number of them, and
 * on Save makes the calls Classic's windows make, one at a time:
 *   new component  add (name, for_system), then add-comp for each attribute
 *   System wide    edit (id, for_system) when root changed it
 *   attributes     delete-comp for removed ones, edit-comp for changed ones, add-comp for new ones
 * If a call fails, the drawer reloads what the backend has, so it never shows unsaved
 * attributes as saved.
 */
Ext.define('Rd.view.profileComponents.vcProfileComponent', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcProfileComponent',

    control: {
        'field': { change: 'markDirty' }
    },

    init: function () {
        var me = this;
        me.keyHandler = function (e) {
            if (e.key === 'Escape' && !me.getView().getHidden()) {
                me.onCancel();
            }
        };
        document.addEventListener('keydown', me.keyHandler);
        me.vendorStore = Ext.create('Ext.data.Store', { fields: ['id', 'name', 'has_number', 'number'], data: [] });
    },

    destroy: function () {
        document.removeEventListener('keydown', this.keyHandler);
        Ext.destroy(this.vendorStore);
        this.callParent();
    },

    api: function () {
        return Rd.getApplication().getController('cProfileComponents');
    },

    // ------------------------------------------------------------ Open

    /** id: component id, or null for a new component. store: the list store. */
    edit: function (id, store) {
        var me = this, view = me.getView(), isNew = !id, api = me.api(), jobs;

        me.store    = store;
        me.compId   = id || null;
        me.record   = id && store ? store.getById(id) : null;
        me.comp     = { name: me.record ? me.record.get('name') : '', for_system: me.record ? me.record.get('for_system') : false, entries: [] };
        me.usage    = null;
        me.loading  = true;

        me.lookup('discard').hide();
        me.lookup('entries').removeAll(true, true);
        me.removed = [];
        me.lookup('name').setError(null);
        me.lookup('name').setValue(me.comp.name);
        me.lookup('forSystem').setValue(false);
        me.lookup('sysWarn').hide();
        me.lookup('ownedNote').hide();
        me.lookup('usedBy').setHtml('');
        me.setReadOnly(false);
        me.syncForm();
        me.renderHead();
        me.setDirty(false);
        me.lookup('body').getScrollable().scrollTo(0, 0);

        view.show();
        view.setMasked({ xtype: 'loadmask', message: 'Loading…' });

        jobs = [
            isNew ? Ext.Promise.resolve(null) : api.view(id),
            api.loadVendors().then(null, function () { return []; }),
            isNew ? Ext.Promise.resolve(null) : api.loadUsage().then(null, function () { return null; })
        ];
        me.loadToken = {};
        (function (token) {
            Ext.Promise.all(jobs).then(function (res) {
                if (me.loadToken !== token || view.destroyed) { return; }
                if (!isNew && !res[0]) {
                    view.setMasked(false);
                    me.loading = false;
                    Rd.util.Ui.toast('This cloud has no profile component ' + id);
                    me.close();
                    return;
                }
                me.populate(res[0], res[1], res[2]);
            }, function (err) {
                if (me.loadToken !== token || view.destroyed) { return; }
                view.setMasked(false);
                me.loading = false;
                Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load this profile component'));
            });
        })(me.loadToken);
    },

    populate: function (comp, vendors, usage) {
        var me = this, api = me.api(), U = Rd.util.Ui, isNew = !me.compId, root = api.isRoot(), rights = api.currentRights, own;

        me.loading = true;
        if (vendors && vendors.length && !me.vendorStore.getCount()) {
            me.vendorStore.setData(vendors);
        }
        if (comp) {
            me.comp = comp;
        }
        me.usage = usage;
        me.lookup('entries').removeAll(true, true);
        me.removed = [];
        me.lookup('name').setValue(me.comp.name);
        me.lookup('forSystem').setValue(!!me.comp.for_system);
        (me.comp.entries || []).forEach(function (e) { me.addEntry(e); });

        // Like Classic (rightsCheck): only root changes system wide components
        me.readOnlyWhy = null;
        if (!isNew && me.comp.for_system && !root) {
            me.readOnlyWhy = '<b>This component is system wide.</b> Only root can change it (as in the Classic GUI).';
        } else if (rights && !rights.fallback && !rights.has(isNew ? 'add' : 'edit')) {
            me.readOnlyWhy = 'You may look at this component, but not change it.';
        }
        me.lookup('sysWarn').setHtml(me.readOnlyWhy || '');
        me.lookup('sysWarn').setHidden(!me.readOnlyWhy);
        me.setReadOnly(!!me.readOnlyWhy);

        own = !isNew && api.ownedBy(me.comp.name);
        if (own) {
            me.lookup('ownedNote').setHtml('The <b>' + own.editor + '</b> of profile <a href="#' + api.listHash().replace(/profile-components$/, 'profiles') + '/' + own.profileId + '">' +
                own.profileId + '</a> keeps this component: saving that profile rewrites these attributes. Change them there if you can.');
        }
        me.lookup('ownedNote').setHidden(!own);
        me.renderUsage();
        me.syncForm();
        me.renderHead();
        me.getView().setMasked(false);
        me.loading = false;
        me.setDirty(false);
    },

    // ------------------------------------------------------------ Rendering

    syncForm: function () {
        var me = this, isNew = !me.compId, root = me.api().isRoot(), rights = me.api().currentRights,
            n = me.lookup('entries').items.getCount();
        me.lookup('name').setReadOnly(!isNew || !!me.readOnlyWhy);
        me.lookup('name').toggleCls('rd-ro', !isNew || !!me.readOnlyWhy);
        me.lookup('nameHint').setHtml(isNew ? 'Profiles and attributes link to a component by its name, so it can\'t be changed later.' :
            'The name can\'t be changed: profiles and attributes link to the component by name (Classic shows it read only too).');
        me.lookup('forSystemRow').setHidden(!root);
        me.lookup('forSystemText').setHtml('<div class="t">System wide</div><div class="s">' + (me.lookup('forSystem').getValue() ?
            'Every cloud can use this component' : 'Off: it belongs to ' + Rd.util.Ui.esc(Rd.util.Session.cloudName || 'this cloud')) + '</div>');
        me.lookup('entriesHint').setHtml(n ? 'Check attributes must match for a user to get in; reply attributes are sent back to the NAS.' :
            (me.readOnlyWhy ? 'This component has no attributes.' : 'No attributes yet. Check attributes must match for a user to get in; reply attributes are sent back to the NAS.'));
        me.lookup('delBtn').setHidden(isNew || !!me.readOnlyWhy || !!(rights && !rights.fallback && !rights.has('delete')));
        me.lookup('saveBtn').setText(isNew ? 'Create component' : 'Save changes');
    },

    setReadOnly: function (ro) {
        var me = this;
        me.lookup('forSystem').setDisabled(ro);
        me.lookup('addEntryBtn').setHidden(ro);
        me.lookup('saveBtn').setHidden(ro);
        me.lookup('cancelBtn').setText(ro ? 'Close' : 'Cancel');
        me.lookup('entries').items.each(function (c) { me.setEntryReadOnly(c, ro); });
    },

    setEntryReadOnly: function (c, ro) {
        ['vendor', 'attribute', 'tag', 'op', 'value', 'comment'].forEach(function (k) { c.down('#' + k).setReadOnly(ro); });
        c.down('#vendor').setHidden(ro);
        c.down('#type').setDisabled(ro);
        c.down('#remove').setHidden(ro);
        if (c.expanded !== undefined) {
            this.setExpanded(c, c.expanded);
        }
    },

    renderHead: function () {
        var me = this, U = Rd.util.Ui, isNew = !me.compId, html, chk = 0, rpl = 0, pills = [];
        if (isNew) {
            html = '<div class="row"><div class="rd-avatar lg">' + U.icon('puzzle') + '</div><div class="who"><h3>New profile component</h3>' +
                '<div class="s">In ' + U.esc(Rd.util.Session.cloudName || '') + '</div></div>';
        } else {
            (me.comp.entries || []).forEach(function (e) { if (e.type === 'check') { chk++; } else { rpl++; } });
            html = '<div class="row"><div class="rd-avatar lg">' + U.icon('puzzle') + '</div>' +
                '<div class="who"><h3>' + U.esc(me.comp.name || ('Component ' + me.compId)) + '</h3><div class="s">' +
                (me.comp.for_system ? 'System wide' : U.esc(Rd.util.Session.cloudName || '')) + '</div></div>';
            pills.push(chk + ' check');
            pills.push(rpl + ' reply');
        }
        html += '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>';
        if (pills.length) {
            html += '<div class="pills">' + pills.map(function (p) { return '<span class="rd-tag">' + U.esc(p) + '</span>'; }).join('') + '</div>';
        }
        me.lookup('head').setHtml(html);
        me.lookup('head').el.down('[data-act=close]').on('click', function () { me.onCancel(); });
    },

    /** The profiles of this cloud that use the component, with links to them. */
    renderUsage: function () {
        var me = this, U = Rd.util.Ui, list, base;
        if (!me.compId) {
            me.lookup('usedBy').setHtml('');
            return;
        }
        if (!me.usage) {
            me.lookup('usedBy').setHtml('<p class="rd-hint">Could not work out which profiles use it.</p>');
            return;
        }
        list = me.usage[me.comp.name] || [];
        base = '#cloud/' + Rd.util.Session.cloudId + '/profiles/';
        me.lookup('usedBy').setHtml('<div class="rd-lbl rd-usedby-l">Used by</div>' + (list.length ?
            '<table class="rd-ctable"><thead><tr><th>Profile</th><th>Priority</th></tr></thead><tbody>' + list.map(function (p) {
                return '<tr><td><a href="' + base + U.esc(p.id) + '">' + U.esc(p.name) + '</a></td><td class="num">' + U.esc(p.priority) + '</td></tr>';
            }).join('') + '</tbody></table>' :
            '<p class="rd-muted rd-usedby-none">No profile in ' + U.esc(Rd.util.Session.cloudName || 'this cloud') + (me.comp.for_system ? ' (profiles of other clouds may use it)' : '') + '.</p>'));
    },

    // ------------------------------------------------------------ Attributes

    onAddEntry: function () {
        var c = this.addEntry(null);
        this.markDirty();
        this.syncForm();
        c.down('#attribute').focus();
        this.lookup('body').getScrollable().ensureVisible(c.el);
    },

    /** Adds an attribute card; d is a loaded attribute ({ id: 'chk_1', type, attribute, op, value, comment }) or null. */
    addEntry: function (d) {
        var me = this, c, attr = d ? String(d.attribute || '') : '', tag = null, m, wasLoading = me.loading;
        me.loading = true;
        c = me.lookup('entries').add(me.getView().entryConfig());
        c.entryId = d ? d.id : null;
        c.down('#vendor').setStore({ type: 'chained', source: me.vendorStore });
        // Tagged attributes are stored as "Name:tag" (Classic's Attribute Tag)
        m = /^(.*):(\d+)$/.exec(attr);
        if (m) {
            attr = m[1];
            tag = parseInt(m[2], 10);
        }
        if (d) {
            c.down('#type').setValue(d.type === 'reply' ? 'reply' : 'check');
            c.down('#attribute').setValue(attr);
            me.setOp(c, d.op || ':=');
            c.down('#value').setValue(d.value === null || d.value === undefined ? '' : String(d.value));
            c.down('#comment').setValue(d.comment || '');
        }
        c.down('#tag').setValue(tag === null ? 0 : tag);
        me.showTag(c, tag !== null);
        c.original = d ? me.collectEntry(c) : null;
        // Loaded attributes show as one line each; a new one opens for editing
        me.setExpanded(c, !d);
        me.syncEntry(c);
        if (me.readOnlyWhy) {
            me.setEntryReadOnly(c, true);
        }
        me.loading = wasLoading;
        return c;
    },

    /** Operators outside Classic's list (set elsewhere) still show. */
    setOp: function (c, op) {
        var f = c.down('#op'), s = f.getStore();
        if (!s.findRecord('value', op, 0, false, true, true)) {
            s.add({ text: op, value: op });
        }
        f.setValue(op);
    },

    syncEntry: function (c) {
        var U = Rd.util.Ui, reply = c.down('#type').getValue() === 'reply', e = this.collectEntry(c), changed = c.entryId && c.original && !this.sameEntry(e, c.original);
        c.toggleCls('is-reply', reply);
        c.down('#typeHint').setHtml(reply ? 'Sent to the NAS' : 'Must match to get in');
        c.down('#sum').setHtml('<span class="rd-tag rd-etype">' + (reply ? 'Reply' : 'Check') + '</span>' +
            '<span class="mono">' + (e.attribute ? U.esc(e.attribute + (e.attribute_tag !== undefined ? ':' + e.attribute_tag : '')) : '<i class="rd-muted">no attribute</i>') +
            ' <b>' + U.esc(e.op || '') + '</b> ' + U.esc(e.value) + '</span>' +
            (e.comment ? '<span class="rd-muted rd-ecomment">' + U.esc(e.comment) + '</span>' : '') +
            (!c.entryId ? '<span class="rd-tag rd-enew">New</span>' : (changed ? '<span class="rd-tag rd-enew">Changed</span>' : '')));
    },

    setExpanded: function (c, on) {
        c.expanded = !!on;
        c.down('#fields').setHidden(!on);
        c.toggleCls('is-open', !!on);
        c.down('#toggle').setIconCls(on ? 'x-fa fa-chevron-up' : 'x-fa fa-pen');
        c.down('#toggle').setTooltip(on ? 'Fold this attribute' : (this.readOnlyWhy ? 'Show this attribute' : 'Edit this attribute'));
    },

    onEntryToggle: function (btn) {
        var c = btn.up('container[isEntry]');
        this.setExpanded(c, !c.expanded);
    },

    onEntrySumTap: function (e) {
        var c = Ext.getCmp(Ext.fly(e.target).up('.rd-entry').id);
        if (c && !c.expanded) {
            this.setExpanded(c, true);
        }
    },

    showTag: function (c, on) {
        c.down('#tag').setHidden(!on);
        c.toggleCls('has-tag', !!on);
    },

    onEntryChange: function (seg) {
        this.syncEntry(seg.up('container[isEntry]'));
        this.markDirty();
    },

    onRemoveEntry: function (btn) {
        var me = this, c = btn.up('container[isEntry]');
        if (c.entryId) {
            me.removed.push(c.entryId);
        }
        me.lookup('entries').remove(c, true);
        me.markDirty();
        me.syncForm();
    },

    onVendorSelect: function (f, rec) {
        var me = this, c = f.up('container[isEntry]'), attr = c.down('#attribute'), vendor = rec && (rec.get ? rec.get('id') : rec);
        if (!vendor) { return; }
        attr.setPlaceholder('Loading ' + vendor + '…');
        me.api().loadAttributes(vendor).then(function (items) {
            if (attr.destroyed) { return; }
            attr.getStore().setData(items);
            attr.setPlaceholder(items.length + ' attributes of ' + vendor);
            if (!attr.getReadOnly()) {
                attr.focus();
                attr.expand();
            }
        }, function (err) {
            if (!attr.destroyed) { attr.setPlaceholder('Could not load'); }
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load the attributes of ' + vendor));
        });
    },

    /** Attributes with a tag (has_tag) get the Tag field, as in Classic. */
    onAttributeSelect: function (f, rec) {
        var c = f.up('container[isEntry]'), tagged = !!(rec && rec.get && rec.get('has_tag'));
        this.showTag(c, tagged);
        if (!tagged) { c.down('#tag').setValue(0); }
        this.syncEntry(c);
    },

    /** The attribute as typed or picked (the combo box keeps typed text that is in no list). */
    attrText: function (c) {
        var f = c.down('#attribute'), v = f.getValue(), raw = f.inputElement && f.inputElement.dom.value;
        v = (v === null || v === undefined ? '' : String(v)).trim();
        raw = String(raw || '').trim();
        return raw && raw !== v ? raw : v;
    },

    collectEntry: function (c) {
        var tagShown = !c.down('#tag').getHidden(), out = {
            type        : c.down('#type').getValue(),
            attribute   : this.attrText(c),
            op          : c.down('#op').getValue(),
            value       : String(c.down('#value').getValue() === null || c.down('#value').getValue() === undefined ? '' : c.down('#value').getValue()),
            comment     : String(c.down('#comment').getValue() || '')
        };
        if (tagShown) {
            out.attribute_tag = c.down('#tag').getValue();
        }
        return out;
    },

    sameEntry: function (a, b) {
        return a.type === b.type && a.attribute === b.attribute && a.op === b.op && a.value === b.value &&
            a.comment === b.comment && String(a.attribute_tag) === String(b.attribute_tag);
    },

    // ------------------------------------------------------------ Field events

    markDirty: function (field) {
        // The vendor only fills the attribute list: picking one changes nothing that is saved
        var c;
        if (this.loading || (field && field.getItemId && field.getItemId() === 'vendor')) {
            return;
        }
        c = field && field.up && field.up('container[isEntry]');
        if (c) {
            this.syncEntry(c);
        }
        if (field && field === this.lookup('forSystem')) {
            this.syncForm();
        }
        this.setDirty(true);
    },

    setDirty: function (on) {
        this.dirty = on;
        this.lookup('dirtyFlag').setHidden(!on);
    },

    // ------------------------------------------------------------ Save

    validate: function () {
        var me = this, ok = true, first = null, name = me.lookup('name'), v = String(name.getValue() || '').trim();
        name.setError(null);
        if (!me.compId && !v) {
            name.setError('Give the component a name');
            ok = false;
            first = first || name;
        }
        me.lookup('entries').items.each(function (c) {
            var a = c.down('#attribute'), val = c.down('#value');
            a.setError(null);
            val.setError(null);
            var bad = false;
            if (!me.attrText(c)) {
                a.setError('Pick or type an attribute');
                ok = false;
                bad = true;
                first = first || a;
            } else if (/\s/.test(me.attrText(c))) {
                a.setError('Attribute names have no spaces');
                ok = false;
                bad = true;
                first = first || a;
            }
            if (String(val.getValue() === null || val.getValue() === undefined ? '' : val.getValue()).trim() === '') {
                val.setError('Give a value');
                ok = false;
                bad = true;
                first = first || val;
            }
            if (bad) {
                me.setExpanded(c, true);
            }
        });
        if (first) {
            me.lookup('body').getScrollable().ensureVisible(first.el);
        }
        return ok;
    },

    /** The calls to make, in order: [{ label, run: function () → promise }]. */
    plan: function (compId, name) {
        var me = this, api = me.api(), jobs = [], base = { profile_component_id: compId, groupname: name };
        if (me.removed.length) {
            jobs.push({ label: 'remove ' + me.plural(me.removed.length), run: function () { return api.delEntries(me.removed); } });
        }
        me.lookup('entries').items.each(function (c) {
            var e = me.collectEntry(c), p = Ext.apply({}, e, base);
            if (c.entryId) {
                if (e.type !== c.original.type) {
                    // Moved between check and reply. Not with edit-comp: it deletes the old row and
                    // then fails to create the new one (it keeps the "chk_" / "rpl_" id), so the
                    // attribute would be lost. Add the new row first, then remove the old one.
                    jobs.push({ label: 'move ' + e.attribute + ' to ' + e.type, run: function () {
                        return api.addEntry(p).then(function () { return api.delEntries([c.entryId]); });
                    } });
                } else if (!me.sameEntry(e, c.original)) {
                    p.id = c.entryId;
                    jobs.push({ label: 'save ' + e.attribute, run: function () { return api.editEntry(p); } });
                }
            } else {
                jobs.push({ label: 'add ' + e.attribute, run: function () { return api.addEntry(p); } });
            }
        });
        return jobs;
    },

    plural: function (n) {
        return n + ' attribute' + (n === 1 ? '' : 's');
    },

    onSave: function () {
        var me = this, api = me.api(), U = Rd.util.Ui, isNew = !me.compId, btn = me.lookup('saveBtn'),
            root = api.isRoot(), sysNow = root && me.lookup('forSystem').getValue(), name, start, failed = null, n = 0;
        if (me.readOnlyWhy || !me.validate()) {
            return;
        }
        name = isNew ? String(me.lookup('name').getValue() || '').trim() : me.comp.name;
        btn.disable();

        if (isNew) {
            start = api.add(sysNow ? { name: name, for_system: 'for_system' } : { name: name }).then(function () {
                // add does not say the new id: look it up by name (names are unique)
                return Rd.util.Session.request(api.getUrlList(), {
                    page: 1, start: 0, limit: 50,
                    filter: Ext.encode([{ operator: 'like', value: name, property: 'name', field: 'name' }])
                }).then(function (r) {
                    var hit = (r.items || []).filter(function (i) { return i.name === name; })[0];
                    if (!hit) { throw { message: 'Created ' + name + ', but could not find it again' }; }
                    me.compId = hit.id;
                    return hit.id;
                });
            });
        } else if (root && !!sysNow !== !!me.comp.for_system) {
            // edit sets cloud_id -1 with for_system, else the cloud_id sent along (this cloud)
            start = api.edit(sysNow ? { id: me.compId, for_system: 'for_system' } : { id: me.compId }).then(function () { return me.compId; });
        } else {
            start = Ext.Promise.resolve(me.compId);
        }

        start.then(function (compId) {
            var jobs = me.plan(compId, name);
            // One call at a time: stop at the first that fails
            return jobs.reduce(function (p, job) {
                return p.then(function () {
                    return job.run().then(function () { n++; }, function (err) {
                        failed = { job: job, err: err };
                        throw err;
                    });
                });
            }, Ext.Promise.resolve());
        }).then(function () {
            btn.enable();
            api.changed();
            U.toast(isNew ? 'Created ' + name : 'Saved ' + name);
            me.setDirty(false);
            if (me.store) { me.store.load(); }
            me.close();
        }, function (err) {
            btn.enable();
            if (failed) {
                U.toast('Could not ' + failed.job.label + ': ' + U.errorText(failed.err, 'the backend refused it') + (n ? ' (the changes before it are saved)' : ''));
            } else {
                U.markErrors(me.lookup('form'), err);
                U.toast(U.errorText(err, 'Could not save'));
            }
            if (me.store) { me.store.load(); }
            if (me.compId && (failed || !isNew)) {
                // Show what the backend has now (the component exists; some changes may be in)
                me.setDirty(false);
                if (isNew) {
                    me.redirectTo(api.itemHash(me.compId));
                } else {
                    me.edit(me.compId, me.store);
                }
            }
        });
    },

    onDelete: function () {
        var me = this, U = Rd.util.Ui, api = me.api(), name = me.comp.name, users = (me.usage && me.usage[name]) || [], own = api.ownedBy(name), msg;
        msg = 'Delete <b>' + U.esc(name) + '</b> and all its attributes? This cannot be undone.';
        if (me.comp.for_system) {
            msg += '<br><br><b>It is system wide</b>: every cloud loses it.';
        }
        if (users.length) {
            msg += '<br><br><b>In use by</b> ' + users.map(function (p) { return U.esc(p.name); }).join(', ') + '. Those profiles keep a link to the name: it sets nothing, until a component with that name is made again.';
        }
        if (own) {
            msg += '<br><br>The ' + own.editor + ' of profile ' + own.profileId + ' keeps it: that profile loses its limits until it is saved again.';
        }
        U.confirm('Delete profile component', msg, function (btn) {
            if (btn !== 'yes') { return; }
            api.del([me.compId]).then(function () {
                U.toast('Deleted ' + name);
                api.changed();
                me.setDirty(false);
                if (me.store) { me.store.load(); }
                me.close();
            }, function (err) {
                U.toast(U.errorText(err, 'Could not delete'));
            });
        });
    },

    // ------------------------------------------------------------ Close

    onCancel: function () {
        if (this.dirty) {
            this.lookup('discard').show();
            return;
        }
        this.close();
    },

    onKeepEditing: function () {
        this.lookup('discard').hide();
    },

    onDiscard: function () {
        this.setDirty(false);
        this.close();
    },

    /** silent: the route already moved on, so do not change the hash. */
    close: function (silent) {
        this.loadToken = null;
        this.lookup('discard').hide();
        this.getView().setMasked(false);
        this.getView().hide();
        if (!silent) {
            this.redirectTo(this.api().listHash());
        }
    }
});
