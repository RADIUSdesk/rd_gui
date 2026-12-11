/**
 * AP profiles list: Classic gridApProfiles' columns (Name, AP count, APs up, APs down) with
 * the counts as one Access points column (the pills of the Mesh networks list). Classic's
 * Actions column (edit / delete) is the selection bar and the row tap here.
 */
Ext.define('Rd.view.aps.gridApProfiles', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridApProfiles',

    emptyText   : '<div class="rd-placeholder"><h2>No AP profiles match</h2><p>Try a different search, or add a profile with New profile.</p></div>',

    columns: [{
        text        : 'ID',
        dataIndex   : 'id',
        width       : 80,
        hidden      : true,
        rdFilter    : { type: 'number' },
        cell        : { cls: 'num' }
    }, {
        text        : 'Name',
        dataIndex   : 'name',
        flex        : 2,
        minWidth    : 220,
        hideable    : false,
        rdFilter    : { type: 'string', control: 'q' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui, n = r.get('ap_count');
            return '<div class="rd-ucell"><div class="rd-avatar">' + U.icon('ap') + '</div><div>' +
                '<div class="n">' + U.esc(v) + '</div><div class="e">' + (n ? n + (n === 1 ? ' access point' : ' access points') : 'No access points yet') + '</div></div></div>';
        }
    }, {
        text        : 'Access points',
        dataIndex   : 'ap_count',
        flex        : 1,
        minWidth    : 200,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            return Rd.view.aps.gridApProfiles.apsHtml(r.getData());
        }
    }],

    statics: {
        /** "3 online", "1 offline" pills. */
        apsHtml: function (d) {
            var out = [];
            if (!d.ap_count) {
                return '<span class="rd-muted">No access points yet</span>';
            }
            if (d.aps_up) {
                out.push('<span class="rd-pill ok"><span class="rd-dot"></span>' + d.aps_up + ' online</span>');
            }
            if (d.aps_down) {
                out.push('<span class="rd-pill warn"><span class="rd-dot"></span>' + d.aps_down + ' offline</span>');
            }
            if (!out.length) {
                out.push('<span class="rd-pill"><span class="rd-dot"></span>' + d.ap_count + ' not seen yet</span>');
            }
            return '<span class="rd-pills">' + out.join(' ') + '</span>';
        }
    }
});
