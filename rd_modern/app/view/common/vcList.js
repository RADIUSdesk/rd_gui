/**
 * Base view controller of the list pages (Rd.view.common.pnlList): store and paging,
 * toolbar + column filters with chips, saved column layout, the horizontal scrollbar fix,
 * selection bar, rights-based actions from menu-for-grid, auto reload, row tap → drawer.
 *
 * Subclasses set:
 *   STORE        store class ('Rd.store.sVouchers')
 *   API          controller name ('cVouchers', a Rd.controller.cList)
 *   COLS_KEY     localStorage key of the saved column layout
 *   NOUN         ['voucher', 'vouchers'] for counts and messages
 *   TITLE        page heading
 *   ACTIONS      itemId → { place: head|bulk, text, icon, fn | menu | todo, single, cls }
 *   LABEL_FIELD  record field used in messages ('username', 'name')
 * and may override the hooks onStoreCreated(store), toolbarFilters(), clearToolbar(),
 * fillLookups(lk), onCloudReset(), headHtml(total) and onRowTap (default: open the drawer).
 */
Ext.define('Rd.view.common.vcList', {
    extend  : 'Ext.app.ViewController',

    requires: [
        'Rd.view.common.pnlUsageSheet',
        'Rd.view.common.pnlRadiusTest'
    ],

    STORE       : null,
    API         : null,
    COLS_KEY    : null,
    NOUN        : ['item', 'items'],
    TITLE       : '',
    ACTIONS     : {},
    LABEL_FIELD : 'name',
    TODO_TIP    : 'Not in the Modern GUI yet: use the Classic GUI',

    init: function () {
        var me = this;
        me.store = Ext.create(me.STORE);
        me.onStoreCreated(me.store);
        me.lookup('grid').setStore(me.store);
        // Cell text can be selected and copied (Classic: enableTextSelection / x-selectable)
        me.lookup('grid').addCls('rd-textsel');
        // A double / triple click selects a word or line: remember it, as the browser does not
        // always report that selection (Firefox, right after typing in a field)
        // (a native listener: Ext hands its listeners a pointer event, which has no click count)
        me.lookup('grid').el.dom.addEventListener('mousedown', function (e) {
            if (e.detail > 1) {
                me.multiClickAt = Date.now();
            }
        }, true);
        me.colFilters = {};
        me.setupColumns();
        me.setupHScroll();
        me.store.on({
            load        : me.onStoreLoad,
            beforeload  : me.onBeforeLoad,
            scope       : me
        });
        Ext.on('rdcloudchange', me.onCloudChange, me);
        me.loadLookups();
        me.loadActions();
        me.store.load();
    },

    destroy: function () {
        Ext.un('rdcloudchange', this.onCloudChange, this);
        this.setAutoReload(0);
        Ext.destroy(this.store);
        this.callParent();
    },

    getListStore: function () {
        return this.store;
    },

    api: function () {
        return Rd.getApplication().getController(this.API);
    },

    plural: function (n) {
        return n + ' ' + this.NOUN[n === 1 ? 0 : 1];
    },

    // ------------------------------------------------------------ Hooks

    /** Filters from the page's own toolbar controls (the search box is handled here). */
    toolbarFilters: function () {
        return [];
    },

    /** Reset the page's own toolbar controls. */
    clearToolbar: function () {},

    /** Realms / profiles for the current cloud are in: fill the toolbar selects. */
    fillLookups: function (lk) {},

    /** The cloud changed: drop filter values that belong to the old cloud. */
    onCloudReset: function () {},

    /** The store exists, before its first load (set proxy extra params here). */
    onStoreCreated: function (store) {},

    /** Search box: which field it filters. */
    SEARCH_FIELD: 'name',

    // ------------------------------------------------------------ Loading

    onCloudChange: function () {
        var me = this;
        me.onClearSelection();
        me.loadLookups();
        me.loadActions();
        me.onCloudReset();
        me.store.currentPage = 1;
        me.applyFilters();
    },

    loadLookups: function () {
        var me = this;
        me.api().loadLookups().then(function (lk) {
            if (!me.destroyed) { me.fillLookups(lk); }
        });
    },

    /** Fill a toolbar select with "Any" plus the realm names (the list filters realms by name). */
    fillRealmSelect: function (sel, realms) {
        if (!sel || sel.destroyed) { return; }
        var cur = sel.getValue() || '';
        sel.setOptions([{ text: 'Any', value: '' }].concat(realms.map(function (r) {
            return { text: r.name, value: r.name };
        })));
        sel.setValue(cur);
    },

    onBeforeLoad: function () {
        this.getView().setMasked(this.store.getCount() ? false : { xtype: 'loadmask', message: 'Loading ' + this.NOUN[1] + '…' });
    },

    onStoreLoad: function (store, records, ok, op) {
        var me = this, total = store.getTotalCount() || 0,
            pages = Math.max(1, Math.ceil(total / store.getPageSize())),
            page = store.currentPage, S = Rd.util.Session, U = Rd.util.Ui;

        me.getView().setMasked(false);
        // The Modern grid sometimes keeps rows bound to the previous load's records (seen after
        // a reload that follows a selection action): rebind when that happens.
        (function (g) {
            var it = g.getItemAt && g.getItemAt(0);
            if (it && it.getRecord && store.getCount() && it.getRecord() !== store.getAt(0)) {
                g.refresh();
            }
        })(me.lookup('grid'));
        if (!ok) {
            U.toast(U.errorText(op && op.getError && op.getError(), 'Could not load ' + me.NOUN[1]));
        }
        me.lookup('head').setHtml(me.headHtml(total));
        me.lookup('count').setHtml(total ? ((page - 1) * store.getPageSize() + 1) + '–' + ((page - 1) * store.getPageSize() + store.getCount()) +
            ' of ' + Ext.util.Format.number(total, '0,000') : 'No ' + me.NOUN[1]);
        me.lookup('pageInfo').setHtml('Page ' + page + ' of ' + pages);
        me.lookup('prevBtn').setDisabled(page <= 1);
        me.lookup('nextBtn').setDisabled(page >= pages);
        me.onSelectionChange();
    },

    /** Page heading: cloud, title and the count. Pages may add to it (crumbs, totals). */
    headHtml: function (total) {
        var U = Rd.util.Ui;
        return '<div class="rd-crumb">' + U.esc(Rd.util.Session.cloudName || '') + '</div><h1>' + U.esc(this.TITLE) + '</h1>' +
            '<p>' + this.countHtml(total) + '</p>';
    },

    countHtml: function (total) {
        return '<span class="num">' + Ext.util.Format.number(total, '0,000') + '</span> ' + this.NOUN[total === 1 ? 0 : 1];
    },

    onReload: function () {
        this.store.load();
    },

    onPrev: function () {
        this.store.previousPage();
    },

    onNext: function () {
        this.store.nextPage();
    },

    // ------------------------------------------------------------ Filters

    /** Filters go to the server in the same format as the Classic grid filters. */
    applyFilters: function () {
        var me      = this,
            q       = (me.lookup('q').getValue() || '').trim(),
            own     = me.toolbarFilters(),
            f       = [],
            filters = me.store.getFilters();

        if (q) {
            f.push({ id: 'q', property: me.SEARCH_FIELD, operator: 'like', value: q });
        }
        f = f.concat(own, me.colFilterList());
        me.renderChips();
        me.lookup('clearF').setHidden(!(q || own.length || Ext.Object.getKeys(me.colFilters).length));

        me.store.currentPage = 1;
        filters.beginUpdate();
        filters.removeAll();
        if (f.length) {
            filters.add(f);
        }
        filters.endUpdate();
        // endUpdate loads when filters changed; make sure a cloud switch without filters reloads too.
        if (!me.store.isLoading()) {
            me.store.loadPage(1);
        }
    },

    clearFilters: function () {
        var me = this;
        me.lookup('q').setValue('');
        me.clearToolbar();
        me.colFilters = {};
        me.applyFilters();
    },

    /** For a toolbar select: mark it "on" when it filters, and return its value. */
    selValue: function (ref) {
        var sel = this.lookup(ref), v = sel.getValue() || '';
        sel.toggleCls('on', !!v);
        return v;
    },

    // ------------------------------------------------------------ Column filters (header menu "Filter…")

    /**
     * me.colFilters[dataIndex] = { type, text, ops } where ops holds like (string) or lt / gt / eq
     * (number, date). They go to the server exactly as the Classic gridfilters plugin sends them.
     */
    colFilterList: function () {
        var out = [];
        Ext.Object.each(this.colFilters, function (k, cf) {
            Ext.Object.each(cf.ops, function (op, v) {
                if (cf.type === 'date') {
                    v = Ext.Date.format(v, 'Y-m-d');
                }
                out.push({ id: 'cf_' + k + '_' + op, property: k, operator: op, value: v });
            });
        });
        return out;
    },

    OPS: {
        number  : [['gt', 'Greater than', '>'], ['lt', 'Less than', '<'], ['eq', 'Equal to', '=']],
        date    : [['gt', 'After', 'after'], ['lt', 'Before', 'before'], ['eq', 'On', 'on']]
    },

    chipText: function (cf) {
        var U = Rd.util.Ui, parts = [];
        if (cf.type === 'string') {
            return U.esc(cf.text) + ' contains <b>' + U.esc(cf.ops.like) + '</b>';
        }
        this.OPS[cf.type].forEach(function (o) {
            if (cf.ops[o[0]] !== undefined) {
                parts.push(o[2] + ' <b>' + U.esc(cf.type === 'date' ? U.fmtDate(cf.ops[o[0]]) : cf.ops[o[0]]) + '</b>');
            }
        });
        return U.esc(cf.text) + ' ' + parts.join(', ');
    },

    renderChips: function () {
        var me = this, c = me.lookup('colChips'), html = [];
        Ext.Object.each(me.colFilters, function (k, cf) {
            html.push('<span class="rd-cchip" data-k="' + k + '" title="Change this filter">' + me.chipText(cf) +
                '<i class="x-fa fa-times" data-x="' + k + '" title="Remove this filter"></i></span>');
        });
        c.setHtml(html.join(''));
        c.setHidden(!html.length);
    },

    onChipClick: function (e) {
        var me = this, x = e.getTarget('[data-x]'), k = e.getTarget('[data-k]'), col;
        if (x) {
            delete me.colFilters[x.getAttribute('data-x')];
            me.applyFilters();
        } else if (k) {
            col = me.columnOf(k.getAttribute('data-k'));
            if (col) {
                me.onColumnFilter(me.lookup('grid'), col);
            }
        }
    },

    columnOf: function (dataIndex) {
        return Ext.Array.findBy(this.lookup('grid').getColumns(), function (c) {
            return c.getDataIndex && c.getDataIndex() === dataIndex;
        });
    },

    onColumnFilter: function (grid, col) {
        var me = this, rf = col.rdFilter, k = col.getDataIndex(), cur = me.colFilters[k],
            ops = cur ? cur.ops : {}, items, dlg, ctl;
        if (!rf) {
            return;
        }
        // Fields that already have a toolbar control: use that, so the filter is never sent twice
        if (rf.control) {
            ctl = me.lookup(rf.control);
            ctl.focus();
            if (ctl.expand && rf.control !== 'q') {
                ctl.expand();
            }
            return;
        }
        if (rf.type === 'string') {
            items = [{ xtype: 'textfield', itemId: 'like', label: 'Contains', value: ops.like || '', clearable: true }];
        } else {
            items = me.OPS[rf.type].map(function (o) {
                return rf.type === 'date' ?
                    { xtype: 'datefield', itemId: o[0], label: o[1], value: ops[o[0]] || null, dateFormat: 'j M Y', clearable: true } :
                    { xtype: 'numberfield', itemId: o[0], label: o[1], value: ops[o[0]] !== undefined ? ops[o[0]] : null, clearable: true };
            });
        }
        items.forEach(function (i) {
            i.labelAlign = 'top';
            i.cls = 'rd-field';
            i.listeners = { action: function () { apply(); } };
        });

        function apply() {
            var o = {}, n = 0;
            dlg.query('field').forEach(function (fld) {
                var v = fld.getValue();
                if (v === null || v === undefined || (Ext.isString(v) && !v.trim())) {
                    return;
                }
                o[fld.getItemId()] = Ext.isString(v) ? v.trim() : v;
                n++;
            });
            if (n) {
                me.colFilters[k] = { type: rf.type, text: col.getText(), ops: o };
            } else {
                delete me.colFilters[k];
            }
            dlg.destroy();
            me.applyFilters();
        }

        dlg = Ext.create('Ext.Dialog', {
            cls         : 'rd-dialog',
            title       : 'Filter: ' + col.getText(),
            width       : 340,
            closable    : true,
            alwaysOnTop : true,
            defaults    : { margin: '0 0 12 0' },
            items       : items,
            buttons     : [{
                text    : 'Remove',
                cls     : 'rd-btn ghost danger',
                hidden  : !cur,
                handler : function () { delete me.colFilters[k]; dlg.destroy(); me.applyFilters(); }
            }, { xtype: 'component', flex: 1 }, {
                text    : 'Cancel',
                cls     : 'rd-btn',
                handler : function () { dlg.destroy(); }
            }, {
                text    : 'Apply',
                cls     : 'rd-btn primary',
                handler : apply
            }]
        });
        dlg.show();
        Ext.defer(function () { var f = dlg.down('field'); if (f && !dlg.destroyed) { f.focus(); } }, 50);
    },

    // ------------------------------------------------------------ Horizontal scrolling

    /**
     * The Modern grid scrolls with its own (virtual) scroller. Where the browser reports
     * scrollbars of size 0 (overlay scrollbars: Firefox on Linux and macOS, macOS Safari) the
     * grid only shows a thin indicator while scrolling, which can't be dragged, so a user with
     * a plain mouse can't reach the hidden columns. There we show a native scrollbar under the
     * grid, kept in step with the grid.
     */
    setupHScroll: function () {
        var me = this, grid = me.lookup('grid'), bar = me.lookup('hbar'),
            scroller = grid.getScrollable(), dom, inner, syncing = false;

        // Shift + vertical wheel = sideways. Chrome does this itself (it sends deltaX); in Firefox
        // the grid's scroller gets deltaY and would scroll down instead. Capture runs before it.
        grid.el.dom.addEventListener('wheel', function (e) {
            if (e.shiftKey && !e.deltaX && e.deltaY) {
                scroller.scrollBy(e.deltaY * (e.deltaMode === 1 ? 32 : 1), 0);
                e.preventDefault();
                e.stopPropagation();
            }
        }, { capture: true, passive: false });

        if (Ext.getScrollbarSize().height) {
            return; // Normal scrollbars: the grid draws its own draggable bar
        }
        dom = bar.el.dom;
        inner = dom.firstChild;

        function measure() {
            var vw = scroller.getElement().dom.clientWidth,
                cw = scroller.getSize() ? scroller.getSize().x : vw;
            inner.style.width = cw + 'px';
            bar.setHidden(!(cw > vw + 1));
            dom.scrollLeft = scroller.getPosition().x;
        }

        scroller.on('scroll', function (s, x) {
            if (!syncing) {
                syncing = true;
                dom.scrollLeft = x;
                syncing = false;
            }
        });
        Ext.fly(dom).on('scroll', function () {
            if (!syncing) {
                syncing = true;
                scroller.scrollTo(dom.scrollLeft, null);
                syncing = false;
            }
        });
        me.measureHScroll = Ext.Function.createBuffered(measure, 60);
        grid.on({ resize: me.measureHScroll, columnshow: me.measureHScroll, columnhide: me.measureHScroll,
            columnresize: me.measureHScroll, refresh: me.measureHScroll });
        me.store.on('load', me.measureHScroll);
        me.measureHScroll();
    },

    // ------------------------------------------------------------ Columns: shown / hidden and widths, kept per browser

    dataColumns: function () {
        return this.lookup('grid').getColumns().filter(function (c) {
            return c.getDataIndex && c.getDataIndex();
        });
    },

    setupColumns: function () {
        var me = this, saved;
        me.colDefaults = {};
        me.dataColumns().forEach(function (c) {
            me.colDefaults[c.getDataIndex()] = { h: !!c.getHidden(), w: c.getWidth(), f: c.getFlex() };
        });
        try {
            saved = JSON.parse(localStorage.getItem(me.COLS_KEY) || 'null');
        } catch (e) {
            saved = null;
        }
        if (saved) {
            me.applyColumns(saved);
        }
    },

    applyColumns: function (cfg) {
        var me = this;
        me.colRestoring = true;
        me.dataColumns().forEach(function (c) {
            var s = cfg[c.getDataIndex()];
            if (!s) {
                return;
            }
            if (c.getHideable() !== false) {
                c.setHidden(!!s.h);
            }
            if (s.w) {
                c.setFlex(null);
                c.setWidth(s.w);
            } else if (s.f) {
                c.setWidth(null);
                c.setFlex(s.f);
            }
        });
        me.colRestoring = false;
    },

    saveColumns: function () {
        var me = this, out = {};
        if (me.colRestoring || !me.colDefaults) {
            return;
        }
        me.dataColumns().forEach(function (c) {
            // Flex columns keep their flex until the user drags them to a width
            var d = me.colDefaults[c.getDataIndex()] || {}, w = c.getFlex() ? null : c.getWidth();
            out[c.getDataIndex()] = (w && w !== d.w) ? { h: !!c.getHidden(), w: w } : { h: !!c.getHidden() };
        });
        try {
            localStorage.setItem(me.COLS_KEY, JSON.stringify(out));
        } catch (e) { /* private mode: just don't keep it */ }
    },

    onResetColumns: function () {
        var me = this;
        try { localStorage.removeItem(me.COLS_KEY); } catch (e) {}
        me.applyColumns(me.colDefaults);
        Rd.util.Ui.toast('Columns reset');
    },

    // ------------------------------------------------------------ Selection & rows

    onRowTap: function (grid, loc) {
        var me = this, id, t = loc.event && loc.event.target, realm = t && t.closest && t.closest('[data-realm-id]');
        if (!loc.record || (loc.column && loc.column.isSelectionColumn) ||
            (loc.event && Ext.fly(loc.event.target).up('.x-selectioncolumn,.x-checkcell,.x-selection-column,.x-checkbox-el', 6))) {
            return;
        }
        // A realm name (gridList.realmLink): open that realm instead of the row
        if (realm) {
            me.afterRowTap(function () {
                Rd.getApplication().getController('cRealms').openRealm(realm.getAttribute('data-realm-id'));
            });
            return;
        }
        id = loc.record.getId();
        me.afterRowTap(function () {
            me.redirectTo(me.api().itemHash(id));
        });
    },

    /**
     * Runs a row click's action a moment later, unless the user was selecting text in the grid
     * instead: a drag over the text, or a double / triple click on a word (each click resets the wait).
     */
    afterRowTap: function (fn) {
        var me = this;
        clearTimeout(me.rowTapTimer);
        me.rowTapTimer = setTimeout(function () {
            if (!me.destroyed && !me.textSelected() && !(Date.now() - (me.multiClickAt || 0) < 700)) {
                fn();
            }
        }, 260);
    },

    /** True while some text inside the grid is selected. */
    textSelected: function () {
        var sel = window.getSelection && window.getSelection(), grid = this.lookup('grid');
        return !!(sel && !sel.isCollapsed && String(sel).trim() && grid && grid.el &&
            grid.el.dom.contains(sel.anchorNode));
    },

    selected: function () {
        var g = this.lookup('grid'), sel = g && g.getSelectable() && g.getSelectable().getSelectedRecords();
        return sel ? (sel.isCollection ? sel.getRange() : sel) : [];
    },

    onSelectionChange: function () {
        var me = this, n = me.selected().length;
        me.lookup('bulk').setHidden(!n);
        me.lookup('bulkCount').setHtml(n + ' selected');
        // Single actions (Edit, Password, Email, ...) work on one item at a time (as in Classic)
        me.lookup('bulkActions').items.each(function (b) {
            if (b.rdSingle) {
                b.setDisabled(n !== 1);
                b.setTooltip(n !== 1 ? 'Select one ' + me.NOUN[0] : null);
            }
        });
    },

    onClearSelection: function () {
        var g = this.lookup('grid');
        if (g && g.getSelectable()) {
            g.getSelectable().deselectAll();
        }
    },

    ids: function () {
        return this.selected().map(function (r) { return r.getId(); });
    },

    one: function () {
        var s = this.selected();
        if (s.length !== 1) {
            Rd.util.Ui.toast('Select one ' + this.NOUN[0]);
            return null;
        }
        return s[0];
    },

    // ------------------------------------------------------------ Rights-based buttons

    /**
     * Buttons for the menu-for-grid itemIds (the Classic toolbar's buttons).
     * place: 'head' (page header, no selection needed) or 'bulk' (selection bar).
     * single: needs exactly one selected item. todo: not ported to the Modern GUI yet
     * (shown dashed so the row matches Classic). Order inside each place follows ACTIONS.
     */
    loadActions: function () {
        var me = this, api = me.api();
        me.renderActions(null);     // Clear while loading (no stale buttons from another cloud)
        api.loadMenu().then(function (rights) {
            if (me.destroyed) { return; }
            api.currentRights = rights;
            me.renderActions(rights);
        }, function (err) {
            if (me.destroyed) { return; }
            api.currentRights = api.fallbackRights();
            me.renderActions(api.currentRights);
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load your rights for this cloud') + ': showing the basic actions');
        });
    },

    renderActions: function (rights) {
        var me = this, head = me.lookup('headActions'), bulk = me.lookup('bulkActions'),
            order = Ext.Object.getKeys(me.ACTIONS), ids;

        head.removeAll(true, true);
        bulk.removeAll(true, true);
        me.setReloadMenu(rights && rights.has('reload'));
        if (!rights) {
            return;
        }
        // Known ids in our order, then anything new the backend sends (shown as not ported)
        ids = order.filter(function (id) { return rights.has(id); }).concat(
            rights.ids.filter(function (id) { return id !== 'reload' && order.indexOf(id) === -1; })
        );
        ids.forEach(function (id) {
            var a = me.ACTIONS[id] || { place: 'bulk', text: Ext.String.capitalize(id.replace(/_/g, ' ')), icon: 'fa-question', todo: true },
                cfg;
            if (a.skip) {
                return;
            }
            cfg = {
                xtype   : 'button',
                itemId  : 'act_' + id,
                cls     : 'rd-btn' + (a.cls ? ' ' + a.cls : '') + (a.todo ? ' rd-todo' : ''),
                text    : a.text,
                iconCls : 'x-fa ' + a.icon,
                rdSingle: !!a.single
            };
            if (a.todo) {
                // Not ported yet: icon only in the selection bar to save room, name in the tooltip
                // (not disabled: disabled buttons get no hover, so the tooltip would never show)
                cfg.tooltip  = a.text + ': ' + me.TODO_TIP;
                cfg.handler  = function () { Rd.util.Ui.toast(a.text + ' is not in the Modern GUI yet. Use the Classic GUI for it.'); };
                if (a.place === 'bulk') {
                    cfg.text = null;
                    cfg.cls += ' rd-icononly';
                }
            } else if (a.menu) {
                cfg.arrow = true;
                cfg.menu  = me[a.menu]();
            } else {
                cfg.handler = a.fn;
                cfg.scope   = me;
            }
            (a.place === 'head' ? head : bulk).add(cfg);
        });
        me.onSelectionChange();
    },

    // ------------------------------------------------------------ Auto reload (Classic's reload split button)

    setReloadMenu: function (on) {
        var me = this, btn = me.lookup('reloadBtn'), opts = [[0, 'Stop auto reload'], [30, 'Every 30 seconds'], [60, 'Every minute'], [300, 'Every 5 minutes']];
        if (!on) {
            btn.setMenu(null);
            btn.setArrow(false);
            btn.setTooltip('Reload');
            return;
        }
        btn.setTooltip(null);   // The menu opens on tap; a tooltip would cover it
        btn.setArrow(true);
        btn.setMenu({
            cls     : 'rd-menu',
            items   : [{ text: 'Reload now', iconCls: 'x-fa fa-sync-alt', handler: me.onReload, scope: me }, { xtype: 'menuseparator' }].concat(opts.map(function (o) {
                return {
                    text    : o[1],
                    group   : 'rdAuto',
                    xtype   : 'menuradioitem',
                    value   : o[0],
                    checked : (me.autoSecs || 0) === o[0],
                    handler : function () { me.setAutoReload(o[0]); }
                };
            }))
        });
    },

    setAutoReload: function (secs) {
        var me = this, info = me.lookup('autoInfo');
        if (me.autoTimer) {
            clearInterval(me.autoTimer);
            me.autoTimer = null;
        }
        me.autoSecs = secs || 0;
        if (me.autoSecs) {
            me.autoTimer = setInterval(function () {
                if (!me.destroyed && !me.store.isLoading()) { me.store.load(); }
            }, me.autoSecs * 1000);
        }
        if (info && !info.destroyed) {
            info.setHidden(!me.autoSecs);
            info.setHtml(me.autoSecs ? 'Auto reload: ' + (me.autoSecs < 60 ? me.autoSecs + 's' : (me.autoSecs / 60) + ' min') : '');
        }
    },

    // ------------------------------------------------------------ Shared actions

    onBulkDelete: function () {
        var me = this, ids = me.ids(), what = me.plural(ids.length);
        if (!ids.length) { return; }
        Rd.util.Ui.confirm('Delete ' + me.NOUN[1], 'Delete ' + what + '? This cannot be undone.', function (btn) {
            if (btn !== 'yes') { return; }
            me.api().del(ids).then(function () {
                Rd.util.Ui.toast('Deleted ' + what);
                me.onClearSelection();
                me.store.load();
            }, function (err) {
                Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not delete'));
                me.store.load();
            });
        });
    },

    onEditSel: function () {
        var r = this.one();
        if (r) { this.redirectTo(this.api().itemHash(r.getId())); }
    },

    onExport: function () {
        this.api().exportCsv(this.store);
    },

    /**
     * "Email details" dialog (Classic's win...EmailDetail): an address and an optional message.
     * send(email, message) must return a promise.
     */
    emailDialog: function (title, intro, email, send) {
        var dlg = Ext.create({
            xtype       : 'dialog',
            cls         : 'rd-dialog',
            title       : title,
            width       : 440,
            closable    : true,
            alwaysOnTop : true,
            layout      : { type: 'vbox', align: 'stretch' },
            defaults    : { labelAlign: 'top', cls: 'rd-field', clearable: false, errorTarget: 'under' },
            items: [{
                xtype   : 'component',
                cls     : 'rd-hint',
                html    : intro
            }, {
                xtype   : 'emailfield',
                itemId  : 'email',
                label   : 'Email address',
                required: true,
                value   : email || ''
            }, {
                xtype   : 'textareafield',
                itemId  : 'message',
                label   : 'Message (optional)',
                maxRows : 4
            }],
            buttons: [{
                text    : 'Cancel',
                cls     : 'rd-btn',
                handler : function () { dlg.destroy(); }
            }, {
                text    : 'Send',
                cls     : 'rd-btn primary',
                handler : function (btn) {
                    var f = dlg.down('#email');
                    if (!f.validate() || !f.getValue()) { f.setError('Enter an email address'); return; }
                    btn.disable();
                    send(f.getValue(), dlg.down('#message').getValue()).then(function () {
                        Rd.util.Ui.toast('Details sent to ' + f.getValue());
                        dlg.destroy();
                    }, function (err) {
                        btn.enable();
                        Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not send the email'));
                    });
                }
            }]
        });
        dlg.show();
        return dlg;
    }
});
