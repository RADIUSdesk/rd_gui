/**
 * One mesh's page (Rd.view.meshes.pnlMesh). The route gives the mesh and the screen; the
 * page keeps the screens of the mesh it shows (cards), and drops them when another mesh or
 * cloud is shown. The head and the side menu come from cMeshes.summary (the mesh as the
 * list has it) and cMeshes.PARTS.
 */
Ext.define('Rd.view.meshes.vcMesh', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcMesh',

    init: function () {
        Ext.on('rdcloudchange', this.onCloudChange, this);
    },

    destroy: function () {
        Ext.un('rdcloudchange', this.onCloudChange, this);
        this.callParent();
    },

    api: function () {
        return Rd.getApplication().getController('cMeshes');
    },

    /** Another cloud: the next route shows a mesh of that cloud (or the list). */
    onCloudChange: function () {
        this.dropCards();
        this.meshId = null;
    },

    /** The route picked a mesh and one of its screens. */
    showMesh: function (meshId, part) {
        var me = this, S = Rd.util.Session;
        if (me.meshId !== meshId || me.shownCloud !== S.cloudId) {
            me.dropCards();
            me.meshId = meshId;
            me.shownCloud = S.cloudId;
            me.mesh = null;
            me.renderHead();
            // The screens wait until the list confirms this cloud has the mesh: the report
            // endpoints answer for any mesh id
            me.ready = me.loadSummary();
        }
        me.part = part;
        me.renderMenu();
        me.ready.then(function (ok) {
            if (me.destroyed || me.meshId !== meshId) { return; }
            if (!ok) {
                me.meshId = null;       // Could not load: the next visit tries again
                return;
            }
            if (me.part === part) {
                me.showPart(part);
            }
        });
    },

    /** Name and node counts for the head (also when a screen reloads: Rd.view.meshes.vcMeshOverview). */
    loadSummary: function () {
        var me = this, id = me.meshId;
        return me.api().summary(id).then(function (d) {
            if (me.destroyed || me.meshId !== id) { return; }
            if (!d) {
                Rd.util.Ui.toast('This cloud has no mesh ' + id);
                me.meshId = null;
                me.redirectTo(me.api().listHash(), { replace: true });
                return false;
            }
            me.mesh = d;
            me.renderHead();
            return true;
        }, function (err) {
            if (!me.destroyed && me.meshId === id) {
                Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load this mesh'));
            }
            return false;
        });
    },

    renderHead: function () {
        var me = this, U = Rd.util.Ui, S = Rd.util.Session, d = me.mesh, sub = [], G = Rd.view.meshes.gridMeshes;
        if (d) {
            sub.push(d.node_count ? d.node_count + (d.node_count === 1 ? ' node' : ' nodes') : 'No nodes yet');
            if (d.node_count) {
                sub.push(G.nodesHtml(d));
            }
            sub.push(G.seenHtml(d.last_contact_state, d.last_contact_in_words ? 'Last seen ' + d.last_contact_in_words : '', d.last_contact));
        }
        me.lookup('head').setHtml('<div class="rd-crumb">' + U.esc(S.cloudName || '') + ' › <a href="#' + me.api().listHash() + '">Mesh networks</a></div>' +
            '<h1>' + (d ? U.esc(d.name) : 'Mesh ' + U.esc(me.meshId)) + '</h1><p class="rd-meshsub">' + (sub.length ? sub.join('<span class="sep">·</span>') : '&nbsp;') + '</p>');
    },

    renderMenu: function () {
        var me = this, U = Rd.util.Ui, api = me.api();
        me.lookup('menu').setHtml('<nav class="rd-sidenav">' + api.PARTS.map(function (p) {
            if (p.group) {
                return '<div class="rd-nav-group">' + U.esc(p.group) + '</div>';
            }
            return '<a class="rd-nav-link' + (p.id === me.part ? ' is-current' : '') + (p.xtype ? '' : ' todo') + '" href="#' + api.meshHash(me.meshId, p.id) + '"' +
                (p.xtype ? '' : ' title="Not in the Modern GUI yet: use the Classic GUI"') + '>' +
                '<i class="x-fa ' + p.icon + '"></i><span class="label">' + U.esc(p.text) + '</span>' +
                (p.xtype ? '' : '<span class="rd-tag">Classic</span>') + '</a>';
        }).join('') + '</nav>');
    },

    showPart: function (id) {
        var me = this, cards = me.lookup('cards'), p = me.api().part(id), card = cards.child('#part_' + id);
        if (!card) {
            card = cards.add(p.xtype ? { xtype: p.xtype, itemId: 'part_' + id, meshId: me.meshId } : {
                xtype   : 'component',
                itemId  : 'part_' + id,
                cls     : 'rd-panel',
                scrollable: 'y',
                html    : '<div class="rd-placeholder"><h2>' + Rd.util.Ui.esc(p.text) + ' is not in the Modern GUI yet</h2>' +
                          '<p>Open this mesh in the <a href="../rd/">Classic GUI</a> for it (Mesh networks › ' +
                          (me.api().PARTS.indexOf(p) > me.api().PARTS.findIndex(function (x) { return x.group === 'Configure'; }) ? 'Edit' : 'View') + ').</p></div>'
            });
        }
        cards.setActiveItem(card);
    },

    dropCards: function () {
        var cards = this.lookup('cards');
        if (cards && !cards.destroyed) {
            cards.removeAll(true, true);
        }
    }
});
