/**
 * Controller of a Rd.view.common.pnlSidePage. The route gives the item and the screen; the
 * page keeps the screens of the item it shows (cards) and drops them when another item or
 * cloud is shown, or when the page comes back from another one. The screens wait until the item's summary (read through its cloud-scoped
 * list) confirms the current cloud has it, since many backend calls answer for any id.
 *
 * Subclasses set:
 *   API       controller name; it has PARTS, part(id), pageHash(id, part), listHash(),
 *             summary(id) and CLASSIC_PLACE (where Classic keeps the screens not ported yet)
 *   ID_KEY    config name the screens get the id under ('apProfileId', 'apId')
 *   NOUN      'AP profile', for messages
 * and headHtml(d) (d: the summary, or null while loading).
 */
Ext.define('Rd.view.common.vcSidePage', {
    extend  : 'Ext.app.ViewController',

    API     : null,
    ID_KEY  : 'recordId',
    NOUN    : 'item',

    init: function () {
        var me = this;
        Ext.on('rdcloudchange', me.onCloudChange, me);
        // Back from another page (where the item may have changed, e.g. an AP deleted on its own
        // page): the next showItem loads it afresh
        me.getView().on('activate', function () { me.stale = true; });
    },

    destroy: function () {
        Ext.un('rdcloudchange', this.onCloudChange, this);
        this.callParent();
    },

    api: function () {
        return Rd.getApplication().getController(this.API);
    },

    onCloudChange: function () {
        this.dropCards();
        this.shownId = null;
    },

    /** The route picked an item and one of its screens. */
    showItem: function (id, part) {
        var me = this, S = Rd.util.Session;
        if (me.shownId !== id || me.shownCloud !== S.cloudId || me.stale) {
            me.stale = false;
            me.dropCards();
            me.shownId = id;
            me.shownCloud = S.cloudId;
            me.item = null;
            me.renderHead();
            me.ready = me.loadSummary();
        }
        me.part = part;
        me.renderMenu();
        me.ready.then(function (ok) {
            if (me.destroyed || me.shownId !== id) { return; }
            if (!ok) {
                me.shownId = null;       // Could not load: the next visit tries again
                return;
            }
            if (me.part === part) {
                me.showPart(part);
            }
        });
    },

    /** Loads the summary for the head (screens call it again after a change that shows there). */
    loadSummary: function () {
        var me = this, id = me.shownId;
        return me.api().summary(id).then(function (d) {
            if (me.destroyed || me.shownId !== id) { return; }
            if (!d) {
                Rd.util.Ui.toast('This cloud has no ' + me.NOUN + ' ' + id);
                me.shownId = null;
                me.redirectTo(me.api().listHash(), { replace: true });
                return false;
            }
            me.item = d;
            me.renderHead();
            return true;
        }, function (err) {
            if (!me.destroyed && me.shownId === id) {
                Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load this ' + me.NOUN));
            }
            return false;
        });
    },

    renderHead: function () {
        this.lookup('head').setHtml(this.headHtml(this.item));
    },

    headHtml: function (d) {
        return '<h1>' + Rd.util.Ui.esc(d ? d.name : this.shownId) + '</h1>';
    },

    renderMenu: function () {
        var me = this, U = Rd.util.Ui, api = me.api();
        me.lookup('menu').setHtml('<nav class="rd-sidenav">' + api.PARTS.map(function (p) {
            if (p.group) {
                return '<div class="rd-nav-group">' + U.esc(p.group) + '</div>';
            }
            return '<a class="rd-nav-link' + (p.id === me.part ? ' is-current' : '') + (p.xtype ? '' : ' todo') + '" href="#' + api.pageHash(me.shownId, p.id) + '"' +
                (p.xtype ? '' : ' title="Not in the Modern GUI yet: use the Classic GUI"') + '>' +
                '<i class="x-fa ' + p.icon + '"></i><span class="label">' + U.esc(p.text) + '</span>' +
                (p.xtype ? '' : '<span class="rd-tag">Classic</span>') + '</a>';
        }).join('') + '</nav>');
    },

    showPart: function (id) {
        var me = this, cards = me.lookup('cards'), p = me.api().part(id), card = cards.child('#part_' + id), cfg;
        if (!card) {
            if (p.xtype) {
                cfg = { xtype: p.xtype, itemId: 'part_' + id };
                cfg[me.ID_KEY] = me.shownId;
            } else {
                cfg = {
                    xtype   : 'component',
                    itemId  : 'part_' + id,
                    cls     : 'rd-panel',
                    scrollable: 'y',
                    html    : '<div class="rd-placeholder"><h2>' + Rd.util.Ui.esc(p.text) + ' is not in the Modern GUI yet</h2>' +
                              '<p>Use the <a href="../rd/">Classic GUI</a> for it (' + Rd.util.Ui.esc(me.api().CLASSIC_PLACE) + ').</p></div>'
                };
            }
            card = cards.add(cfg);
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
