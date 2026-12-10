/**
 * Profile components list. The Classic grid's columns (gridProfileComponents in rd/classic:
 * Name, Check attribute count, Reply attribute count), plus ID, System wide and Modified
 * (hidden by default) and "Used by": the profiles of this cloud that use the component,
 * worked out from the Profiles list (Classic does not show it).
 * Classic's Actions column (delete / edit) is the selection bar and the row tap here.
 */
Ext.define('Rd.view.profileComponents.gridProfileComponents', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridProfileComponents',

    emptyText   : '<div class="rd-placeholder"><h2>No profile components match</h2><p>Try a different search or clear the filters.</p></div>',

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
        renderer    : function (v) {
            var U = Rd.util.Ui, own = Rd.getApplication().getController('cProfileComponents').ownedBy(v);
            return '<div class="rd-ucell"><div class="rd-avatar">' + U.icon('puzzle') + '</div><div>' +
                '<div class="n">' + U.esc(v) + '</div>' +
                (own ? '<div class="e" title="Kept by the ' + own.editor + ' of profile ' + own.profileId + '">' + Ext.String.capitalize(own.editor) + ' · profile ' + own.profileId + '</div>' : '') + '</div></div>';
        }
    }, {
        text        : 'Check attributes',
        dataIndex   : 'check_attribute_count',
        width       : 150,
        sortable    : false,
        cell        : { cls: 'num' }
    }, {
        text        : 'Reply attributes',
        dataIndex   : 'reply_attribute_count',
        width       : 150,
        sortable    : false,
        cell        : { cls: 'num' }
    }, {
        text        : 'Used by',
        dataIndex   : 'used_by',      // Not from the backend: worked out per name (statics.usage)
        flex        : 1,
        minWidth    : 180,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            return Rd.view.profileComponents.gridProfileComponents.usedByHtml(r.get('name'));
        }
    }, {
        text        : 'System wide',
        dataIndex   : 'for_system',
        width       : 150,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) {
            return v ? '<span class="rd-tag"><i class="x-fa fa-check"></i> System wide</span>' : '<span class="rd-muted">—</span>';
        }
    }, {
        text        : 'Modified',
        dataIndex   : 'modified',
        width       : 150,
        hidden      : true,
        cell        : { encodeHtml: false },
        renderer    : function (v, r) {
            var U = Rd.util.Ui;
            return v ? '<span title="' + U.esc(U.fmtDate(v, 'j M Y H:i')) + '">' + U.esc(r.get('modified_in_words') || U.fmtDate(v)) + '</span>' : '';
        }
    }],

    statics: {
        /** groupname → [{ id, name, priority }] (set by vcProfileComponents; null while loading). */
        usage: null,

        usedByHtml: function (name) {
            var U = Rd.util.Ui, list, usage = this.usage;
            if (!usage) {
                return '<span class="rd-muted">…</span>';
            }
            list = usage[name] || [];
            if (!list.length) {
                return '<span class="rd-muted">No profile here</span>';
            }
            return '<span title="' + U.esc(list.map(function (p) { return p.name + ' (priority ' + p.priority + ')'; }).join(', ')) + '">' +
                U.esc(list.length === 1 ? list[0].name : list.length + ' profiles') + '</span>';
        }
    }
});
