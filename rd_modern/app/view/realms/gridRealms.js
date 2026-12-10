/**
 * Realms list. The Classic grid's columns (gridRealms in rd/classic): Name, Created and
 * Modified shown; ID, contact, social media and T&C columns hidden by default. Added here:
 * Suffix (what the realm adds to new user names) and Location.
 * Classic's Actions column (delete / edit / more) is the selection bar and the row tap here.
 */
Ext.define('Rd.view.realms.gridRealms', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridRealms',

    emptyText   : '<div class="rd-placeholder"><h2>No realms match</h2><p>Try a different search or clear the filters.</p></div>',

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
            var U = Rd.util.Ui, sub = [r.get('city'), r.get('country')].filter(function (s) { return s; }).join(', ');
            return '<div class="rd-ucell"><div class="rd-avatar">' + U.icon('realm') + '</div><div>' +
                '<div class="n">' + U.esc(v) + '</div>' + (sub ? '<div class="e">' + U.esc(sub) + '</div>' : '') + '</div></div>';
        }
    }, {
        text        : 'Suffix',
        dataIndex   : 'suffix',
        flex        : 1,
        minWidth    : 200,
        rdFilter    : { type: 'string' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            return Rd.view.realms.gridRealms.suffixHtml(r.getData());
        }
    }, {
        text        : 'Phone',
        dataIndex   : 'phone',
        width       : 140,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Fax',
        dataIndex   : 'fax',
        width       : 140,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Cell',
        dataIndex   : 'cell',
        width       : 140,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Email',
        dataIndex   : 'email',
        width       : 200,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'URL',
        dataIndex   : 'url',
        width       : 200,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Twitter',
        dataIndex   : 'twitter',
        width       : 180,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Facebook',
        dataIndex   : 'facebook',
        width       : 180,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Youtube',
        dataIndex   : 'youtube',
        width       : 180,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Google+',
        dataIndex   : 'google_plus',
        width       : 180,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'LinkedIn',
        dataIndex   : 'linkedin',
        width       : 180,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'T&C title',
        dataIndex   : 't_c_title',
        width       : 180,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'T&C content',
        dataIndex   : 't_c_content',
        width       : 240,
        hidden      : true,
        rdFilter    : { type: 'string' }
    }, {
        text        : 'Created',
        dataIndex   : 'created',
        width       : 140,
        rdFilter    : { type: 'date' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.realms.gridRealms.whenHtml(v, r.get('created_in_words')); }
    }, {
        text        : 'Modified',
        dataIndex   : 'modified',
        width       : 140,
        rdFilter    : { type: 'date' },
        cell        : { encodeHtml: false },
        renderer    : function (v, r) { return Rd.view.realms.gridRealms.whenHtml(v, r.get('modified_in_words')); }
    }],

    statics: {
        whenHtml: function (v, words) {
            var U = Rd.util.Ui;
            return v ? '<span title="' + U.esc(U.fmtDate(v, 'j M Y H:i')) + '">' + U.esc(words || U.fmtDate(v)) + '</span>' : '';
        },

        /** "@example.com" plus where it is added (users / vouchers / BYOD), or a dash. */
        suffixHtml: function (d) {
            var U = Rd.util.Ui, on = [];
            if (!d.suffix) {
                return '<span class="rd-muted">—</span>';
            }
            if (d.suffix_permanent_users) { on.push('users'); }
            if (d.suffix_vouchers) { on.push('vouchers'); }
            if (d.suffix_devices) { on.push('BYOD'); }
            return '<div><div class="mono">@' + U.esc(d.suffix) + '</div><div class="e rd-muted rd-small">' +
                (on.length ? 'Added to ' + on.join(', ') : 'Not added to new names') + '</div></div>';
        }
    }
});
