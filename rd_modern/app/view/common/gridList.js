/**
 * Base grid of the list pages: checkbox multi-select, 56px rows, and the header menu
 * (sort, Filter…, Columns, Reset columns; no grouping since the lists are paged).
 *
 * rdFilter on a column says how "Filter…" in its header menu filters it, using the same
 * filter types as the Classic gridfilters plugin:
 *   string → like, number → lt / gt / eq, date (Y-m-d) → lt / gt / eq.
 * rdFilter.control names a toolbar control that already filters that field (search box,
 * Realm, Status): the header menu opens that control instead, so no filter is sent twice.
 * Handled by Rd.view.common.vcList (events rdcolumnfilter and rdresetcolumns).
 */
Ext.define('Rd.view.common.gridList', {
    extend      : 'Ext.grid.Grid',
    xtype       : 'gridList',

    cls         : 'rd-grid',
    rowLines    : true,
    columnLines : false,
    striped     : false,
    itemConfig  : { height: 56 },
    selectable  : {
        mode            : 'multi',
        checkbox        : 'only',
        checkboxDefaults: { xtype: 'selectioncolumn', text: null, width: 48 },
        rows            : true,
        cells           : false,
        columns         : false
    },

    columnMenu: {
        xtype   : 'menu',
        weighted: true,
        align   : 'tl-bl?',
        hideOnParentHide: false,
        cls     : 'rd-colmenu',
        items: {
            sortAsc     : { xtype: 'gridsortascmenuitem',  group: 'sortDir', weight: -100 },
            sortDesc    : { xtype: 'gridsortdescmenuitem', group: 'sortDir', weight: -90 },
            groupByThis : null,
            showInGroups: null,
            rdFilter    : {
                text        : 'Filter…',
                iconCls     : 'x-fa fa-filter',
                separator   : true,
                weight      : -85,
                handler     : function (item) {
                    var col = item.up('menu').ownerCmp;
                    col.getGrid().fireEvent('rdcolumnfilter', col.getGrid(), col);
                }
            },
            rdReset     : {
                text        : 'Reset columns',
                iconCls     : 'x-fa fa-undo',
                separator   : true,
                weight      : 100,
                handler     : function (item) {
                    var col = item.up('menu').ownerCmp;
                    col.getGrid().fireEvent('rdresetcolumns', col.getGrid());
                }
            }
        }
    },

    listeners: {
        // Filter… only on columns that can be filtered (as in Classic)
        beforeshowcolumnmenu: function (grid, column, menu) {
            var it = menu.getComponent('rdFilter');
            if (it) {
                it.setHidden(!column.rdFilter);
            }
        }
    },

    statics: {
        /** Renderers shared by the list grids. */
        lastSeen: function (v, r) {
            var U = Rd.util.Ui, ls = r.get('last_seen') || {}, out;
            if (ls.status === 'online') {
                out = '<span class="rd-seen on' + (ls.stale ? ' stale' : '') + '"><span class="rd-dot"></span>Online ' + U.esc(ls.span || '') + '</span>';
            } else if (ls.status === 'offline') {
                out = '<span class="rd-seen"><span class="rd-dot"></span>Offline ' + U.esc(ls.span || '') + '</span>';
            } else {
                out = '<span class="rd-muted">Never</span>';
            }
            return out + (v ? '<div class="rd-sub num">' + U.esc(U.fmtDate(v, 'j M Y H:i')) + '</div>' : '');
        },

        /** "x_in_words" from the backend, or Never. */
        inWords: function (field) {
            return function (v, r) {
                var w = r.get(field + '_in_words');
                return v && w ? Rd.util.Ui.esc(w) : '<span class="rd-muted">Never</span>';
            };
        },

        usage: function (v) {
            return Rd.util.Ui.usageHtml(v, null);
        },

        tag: function (v) {
            return v ? '<span class="rd-tag">' + Rd.util.Ui.esc(v) + '</span>' : '';
        },

        /** A realm name that opens the realm (vcList.onRowTap follows data-realm-id). */
        realmLink: function (v, id) {
            var U = Rd.util.Ui;
            if (!v) { return ''; }
            return id ? '<a class="rd-realmlink" data-realm-id="' + U.esc(id) + '" title="Open realm ' + U.esc(v) + '">' + U.esc(v) + '</a>' : U.esc(v);
        }
    }
});
