/**
 * Base page of the list screens: page head with the rights-based header actions, a toolbar
 * (search, the page's own filters, column-filter chips, reload), the selection bar, the
 * grid, a native horizontal scrollbar for overlay-scrollbar browsers, and the pager.
 *
 * Subclasses set:
 *   pageTitle         page heading
 *   searchPlaceholder placeholder of the search box
 *   toolbarFilters    extra toolbar controls after the search box (selectfields, ...)
 *   gridXtype         xtype of the grid (a Rd.view.common.gridList)
 *   controller        a Rd.view.common.vcList subclass
 * The references below are what vcList works with.
 */
Ext.define('Rd.view.common.pnlList', {
    extend      : 'Ext.Container',

    cls         : 'rd-page rd-page-fill',
    layout      : { type: 'vbox', align: 'stretch' },

    pageTitle           : '',
    searchPlaceholder   : 'Search',
    toolbarFilters      : [],
    gridXtype           : null,

    constructor: function (config) {
        var me = this;
        config = Ext.apply({}, config);
        config.items = me.buildItems();
        me.callParent([config]);
    },

    buildItems: function () {
        var me = this;
        return [{
            xtype   : 'container',
            cls     : 'rd-wrap rd-wrap-fill',
            flex    : 1,
            layout  : { type: 'vbox', align: 'stretch' },
            items: [{
                xtype   : 'container',
                cls     : 'rd-pagehead',
                layout  : { type: 'hbox', align: 'end' },
                items: [{
                    xtype       : 'component',
                    reference   : 'head',
                    flex        : 1,
                    html        : '<div class="rd-crumb">&nbsp;</div><h1>' + Rd.util.Ui.esc(me.pageTitle) + '</h1><p>&nbsp;</p>'
                }, {
                    // Filled by vcList.renderActions from menu-for-grid (rights on this cloud)
                    xtype       : 'container',
                    reference   : 'headActions',
                    cls         : 'rd-actions',
                    layout      : { type: 'hbox', align: 'center' }
                }]
            }, {
                xtype   : 'container',
                cls     : 'rd-panel rd-userspanel',
                flex    : 1,
                layout  : { type: 'vbox', align: 'stretch' },
                items: [{
                    xtype   : 'container',
                    cls     : 'rd-toolbar',
                    layout  : { type: 'hbox', align: 'center', wrap: true },
                    items: [{
                        xtype       : 'textfield',
                        reference   : 'q',
                        cls         : 'rd-search',
                        flex        : 1,
                        minWidth    : 200,
                        maxWidth    : 300,
                        placeholder : me.searchPlaceholder,
                        clearable   : true,
                        autoComplete: false,
                        triggers    : { glass: { side: 'left', cls: 'rd-trig-glass', iconCls: 'x-fa fa-search', focusOnTap: true } },
                        listeners   : { change: { fn: 'applyFilters', buffer: 350 } }
                    }].concat(Ext.clone(me.toolbarFilters), [{
                        // Column filters (header menu "Filter…") show here as removable chips
                        xtype       : 'component',
                        reference   : 'colChips',
                        cls         : 'rd-colchips',
                        hidden      : true,
                        listeners   : { element: 'element', click: 'onChipClick' }
                    }, {
                        xtype       : 'button',
                        reference   : 'clearF',
                        cls         : 'rd-btn ghost',
                        text        : 'Clear',
                        hidden      : true,
                        handler     : 'clearFilters'
                    }, {
                        xtype       : 'component',
                        flex        : 1
                    }, {
                        xtype       : 'component',
                        reference   : 'autoInfo',
                        cls         : 'rd-autoinfo',
                        hidden      : true
                    }, {
                        xtype       : 'button',
                        reference   : 'autoBtn',
                        cls         : 'rd-iconbtn rd-autobtn',
                        iconCls     : 'x-fa fa-clock',
                        tooltip     : 'Auto reload',
                        arrow       : true
                    }, {
                        xtype       : 'button',
                        reference   : 'reloadBtn',
                        cls         : 'rd-iconbtn',
                        iconCls     : 'x-fa fa-sync-alt',
                        tooltip     : 'Reload',
                        handler     : 'onReload'
                    }])
                }, {
                    xtype       : 'container',
                    reference   : 'bulk',
                    cls         : 'rd-bulk',
                    hidden      : true,
                    layout      : { type: 'hbox', align: 'center', wrap: true },
                    items: [
                        { xtype: 'component', reference: 'bulkCount', cls: 'rd-bulk-count' },
                        // Selection actions from menu-for-grid go in here (vcList.renderActions)
                        { xtype: 'container', reference: 'bulkActions', cls: 'rd-bulk-actions', flex: 1, minWidth: 0, layout: { type: 'hbox', align: 'center', wrap: true } },
                        { xtype: 'button', cls: 'rd-btn ghost', text: 'Clear selection', handler: 'onClearSelection' }
                    ]
                }, {
                    xtype       : me.gridXtype,
                    reference   : 'grid',
                    flex        : 1,
                    listeners   : {
                        childtap        : 'onRowTap',
                        selectionchange : 'onSelectionChange',
                        rdcolumnfilter  : 'onColumnFilter',
                        rdresetcolumns  : 'onResetColumns',
                        columnhide      : 'saveColumns',
                        columnshow      : 'saveColumns',
                        columnresize    : { fn: 'saveColumns', buffer: 300 }
                    }
                }, {
                    // Browsers with overlay scrollbars (Firefox on Linux / macOS) get no grabbable horizontal
                    // scrollbar from the Modern grid: this native one stands in (vcList.setupHScroll)
                    xtype       : 'component',
                    reference   : 'hbar',
                    cls         : 'rd-hscroll',
                    hidden      : true,
                    html        : '<div class="rd-hscroll-in"></div>'
                }, {
                    xtype   : 'container',
                    cls     : 'rd-tfoot',
                    layout  : { type: 'hbox', align: 'center' },
                    items: [
                        { xtype: 'component', reference: 'count', flex: 1 },
                        { xtype: 'button', reference: 'prevBtn', cls: 'rd-btn', text: 'Previous', disabled: true, handler: 'onPrev' },
                        { xtype: 'component', reference: 'pageInfo', cls: 'rd-pageinfo num' },
                        { xtype: 'button', reference: 'nextBtn', cls: 'rd-btn', text: 'Next', disabled: true, handler: 'onNext' }
                    ]
                }]
            }]
        }];
    }
});
