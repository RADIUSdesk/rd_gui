/**
 * Profiles list. The Classic grid's columns (gridProfiles in rd/classic: ID hidden, Name,
 * Profile components, System Wide), shown or hidden by default as Classic does. Classic's
 * Actions column (delete / edit menu) is the selection bar here.
 * Header menu and rdFilter: see Rd.view.common.gridList.
 */
Ext.define('Rd.view.profiles.gridProfiles', {
    extend      : 'Rd.view.common.gridList',
    xtype       : 'gridProfiles',

    emptyText   : '<div class="rd-placeholder"><h2>No profiles match</h2><p>Try a different search or clear the filters.</p></div>',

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
            var U = Rd.util.Ui, caps = [];
            if (r.get('data_cap_in_profile')) { caps.push('Data cap'); }
            if (r.get('time_cap_in_profile')) { caps.push('Time cap'); }
            if (Rd.view.profiles.gridProfiles.isFup(r)) { caps.push('FUP'); }
            return '<div class="rd-ucell"><div class="rd-avatar">' + U.icon('sliders') + '</div><div>' +
                '<div class="n">' + U.esc(v) + '</div>' +
                '<div class="e">' + (caps.length ? U.esc(caps.join(' · ')) : 'No caps') + '</div></div></div>';
        }
    }, {
        text        : 'Profile components',
        dataIndex   : 'profile_components',
        flex        : 2,
        minWidth    : 240,
        sortable    : false,
        cell        : { encodeHtml: false },
        renderer    : function (v) {
            return Rd.view.profiles.gridProfiles.componentsHtml(v);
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
    }],

    statics: {
        /** The profile is edited with the FUP editor (it has its FupAdd_<id> component). */
        isFup: function (r) {
            var id = r.getId();
            return (r.get('profile_components') || []).some(function (c) { return c.groupname === 'FupAdd_' + id; });
        },

        /**
         * Components as chips with their priority, in the order the backend sends them; a tap on
         * one opens it on the Profile components screen (vcProfiles.onRowTap). Rows keep one height: after three chips a "+n" chip lists the rest.
         */
        componentsHtml: function (list) {
            var U = Rd.util.Ui, chip, shown, rest;
            list = list || [];
            if (!list.length) {
                return '<span class="rd-muted">None</span>';
            }
            chip = function (c) {
                return '<span class="rd-tag rd-complink" data-comp="' + U.esc(c.groupname) + '" title="' + U.esc(c.groupname) + ' · priority ' + U.esc(c.priority) + ': open the component">' + U.esc(c.groupname) +
                    '<span class="rd-prio">' + U.esc(c.priority) + '</span></span>';
            };
            shown = list.length > 4 ? list.slice(0, 3) : list;
            rest = list.slice(shown.length);
            return '<div class="rd-pcomps">' + shown.map(chip).join('') + (rest.length ?
                '<span class="rd-tag rd-more" title="' + U.esc(rest.map(function (c) { return c.groupname + ' (' + c.priority + ')'; }).join(', ')) + '">+' +
                rest.length + '</span>' : '') + '</div>';
        }
    }
});
