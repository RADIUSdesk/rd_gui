/** Configure › Exit points (Rd.view.meshes.pnlMeshExits). */
Ext.define('Rd.view.meshes.vcMeshExits', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcMeshExits',

    init: function () {
        var me = this;
        me.lookup('list').on('painted', function (c) {
            c.el.on('click', me.onListClick, me);
        }, me, { single: true });
        me.reload();
    },

    api: function () {
        return Rd.getApplication().getController('cMeshes');
    },

    /** What subclasses for other pages (an AP profile's exit points) change. */
    recordId: function () { return this.getView().getMeshId(); },
    drawer: function () { return Rd.view.meshes.pnlMeshExit; },
    EMPTY: 'An exit point is how the clients of the entry points get out: through the gateway node\'s LAN, NAT, a captive portal, a VLAN, OpenVPN or PPPoE.',

    reload: function () {
        var me = this, U = Rd.util.Ui, btn = me.lookup('reloadBtn'), meshId = me.recordId();
        btn.setIconCls('x-fa fa-sync-alt fa-spin');
        Ext.Promise.all([me.api().exits(meshId), me.api().entries(meshId)]).then(function (r) {
            if (me.destroyed) { return; }
            btn.setIconCls('x-fa fa-sync-alt');
            me.items = r[0];
            me.entryCount = r[1].length;
            me.entryNames = r[1].map(function (e) { return e.name; });
            me.render();
        }, function (err) {
            if (me.destroyed) { return; }
            btn.setIconCls('x-fa fa-sync-alt');
            me.lookup('list').setHtml('<div class="rd-placeholder"><p class="rd-err">' + U.esc(U.errorText(err, 'Could not load the exit points')) + '</p></div>');
        });
    },

    render: function () {
        var me = this, U = Rd.util.Ui, P = Rd.view.meshes.pnlMeshExits, items = me.items || [], used, loose;
        me.lookup('title').setHtml('<b>Exit points</b> <span class="rd-muted">' + items.length + '</span>');
        if (!items.length) {
            me.lookup('list').setHtml('<div class="rd-placeholder"><i class="x-fa fa-sign-out-alt"></i><h2>No exit points yet</h2>' +
                '<p>' + me.EMPTY +
                (me.entryCount ? ' Until there is one, the clients of ' + U.esc(me.entryNames.join(', ')) + ' get no way out.' : ' Add an entry point first.') + '</p></div>');
            return;
        }
        used = {};
        items.forEach(function (e) { (e.connects_with || []).forEach(function (c) { used[c.name] = true; }); });
        loose = (me.entryNames || []).filter(function (n) { return !used[n]; });
        me.lookup('list').setHtml((loose.length ? '<div class="rd-exitwarn"><i class="x-fa fa-exclamation-triangle"></i> ' +
            (loose.length === 1 ? 'The SSID ' : 'The SSIDs ') + '<b>' + loose.map(U.esc).join('</b>, <b>') + '</b> ' + (loose.length === 1 ? 'has' : 'have') +
            ' no exit point, so ' + (loose.length === 1 ? 'its' : 'their') + ' clients get no way out. Add an exit point for ' + (loose.length === 1 ? 'it' : 'them') + ', or pick ' +
            (loose.length === 1 ? 'it' : 'them') + ' in one.</div>' : '') + '<div class="rd-entrylist">' + items.map(function (e) {
            var t = P.type(e.type), tags = [], serves = (e.connects_with || []).map(function (c) { return c.name; });
            if (e.type === 'tagged_bridge' || e.type === 'tagged_bridge_l3') { tags.push('<span class="rd-tag">VLAN ' + U.esc(e.vlan) + '</span>'); }
            if (e.apply_firewall_profile) { tags.push('<span class="rd-tag"><i class="x-fa fa-shield-alt"></i> ' + U.esc(e.firewall_profile_name) + '</span>'); }
            if (e.apply_sqm_profile) { tags.push('<span class="rd-tag"><i class="x-fa fa-tachometer-alt"></i> ' + U.esc(e.sqm_profile_name) + '</span>'); }
            if (e.admin_state === 'suspended' || e.admin_state === 'inactive') {      // AP profiles: an exit for suspended / deactivated APs
                tags.push(e.admin_state === 'suspended' ? '<span class="rd-pill warn"><i class="x-fa fa-pause"></i> For suspended APs</span>' :
                    '<span class="rd-pill off"><i class="x-fa fa-stop"></i> For deactivated APs</span>');
            }
            if (!e.auto_detect) { tags.push('<span class="rd-tag" title="Auto detect is off">No auto detect</span>'); }
            return '<div class="rd-entry-row" data-id="' + e.id + '" tabindex="0" role="button">' +
                '<div class="ic"><i class="x-fa ' + t[2] + '"></i></div>' +
                '<div class="main"><div class="n">' + U.esc(e.name || t[1]) + '</div>' +
                '<div class="s">' + (e.name ? U.esc(t[1]) + ' · ' : '') + (e.type === 'tagged_bridge_l3' ? 'An upstream a captive portal can use' : serves.length ? 'For ' + U.esc(serves.join(', ')) : 'Serves no entry point') + '</div>' +
                (tags.length ? '<div class="tags">' + tags.join('') + '</div>' : '') + '</div>' +
                (serves.length || e.type === 'tagged_bridge_l3' ? '' : '<div class="exit"><span class="rd-pill warn">Unused</span></div>') +
                '<button class="rd-iconbtn-raw" data-act="delete" data-id="' + e.id + '" title="Delete" aria-label="Delete ' + U.esc(t[1]) + '"><i class="x-fa fa-trash-alt"></i></button>' +
                '</div>';
        }).join('') + '</div>');
    },

    onListClick: function (e) {
        var del = e.getTarget('[data-act=delete]'), row = e.getTarget('.rd-entry-row');
        if (del) {
            e.stopEvent();
            this.onDelete(parseInt(del.getAttribute('data-id'), 10));
        } else if (row) {
            this.onEdit(parseInt(row.getAttribute('data-id'), 10));
        }
    },

    find: function (id) {
        return Ext.Array.findBy(this.items || [], function (e) { return e.id === id; });
    },

    onAdd: function () {
        var me = this;
        if (!me.entryCount) {       // As in Classic
            Rd.util.Ui.toast('Add an entry point first: an exit point needs an entry point to serve');
            return;
        }
        me.drawer().open(me.recordId(), null, function () { me.reload(); });
    },

    onEdit: function (id) {
        var me = this;
        me.drawer().open(me.recordId(), id, function () { me.reload(); });
    },

    onDelete: function (id) {
        var me = this, U = Rd.util.Ui, e = me.find(id), t;
        if (!e) { return; }
        t = Rd.view.meshes.pnlMeshExits.type(e.type)[1];
        U.confirm('Delete exit point', 'Delete the <b>' + U.esc(e.name || t) + '</b> exit point?' +
            ((e.connects_with || []).length ? ' ' + U.esc(e.connects_with.map(function (c) { return c.name; }).join(', ')) + ' will have no way out until another exit point serves it.' : '') +
            (e.type === 'captive_portal' ? ' Its dynamic RADIUS client and login page link go too.' : ''), function (btn) {
            if (btn !== 'yes') { return; }
            me.api().deleteExits([id]).then(function () {
                U.toast('Deleted the ' + (e.name || t) + ' exit point');
                me.reload();
            }, function (err) {
                U.toast(U.errorText(err, 'Could not delete the exit point'));
            });
        });
    }
});
