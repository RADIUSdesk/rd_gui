/**
 * Right-side drawer with a usage graph, for the "Graphs" actions of the lists (Classic opens a
 * graph tab for these). Not routed: it sits over the list and closes back to it.
 *
 *   Rd.view.common.pnlUsageSheet.open({
 *       graphType: 'voucher', item: 'rawfear',          // what user-stats filters on
 *       title: 'rawfear', sub: 'Voucher', icon: 'ticket', mono: true
 *   });
 */
Ext.define('Rd.view.common.pnlUsageSheet', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlUsageSheet',

    requires    : [
        'Rd.view.common.pnlUsageGraph'
    ],

    statics: {
        open: function (o) {
            var d = this.instance, U = Rd.util.Ui, head;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.common.pnlUsageSheet');
                Ext.Viewport.add(d);
            }
            head = d.items.getAt(0);
            head.setHtml('<div class="row"><div class="rd-avatar lg">' + U.icon(o.icon || 'users') + '</div>' +
                '<div class="who"><h3' + (o.mono ? ' class="mono"' : '') + '>' + U.esc(o.title || o.item) + '</h3>' +
                '<div class="s">' + U.esc(o.sub || 'Usage') + '</div></div>' +
                '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>');
            if (!d.closeBound) {
                d.closeBound = true;
                head.el.on('click', function () { d.hide(); }, null, { delegate: '[data-act=close]' });
            }
            d.show();
            d.items.getAt(1).setTarget(o.graphType, o.item, o.params);
            return d;
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.hide();
            }
        }
    },

    side        : 'right',
    cls         : 'rd-drawer',
    modal       : true,
    hideOnMaskTap: true,
    padding     : 0,
    width       : 780,
    maxWidth    : '100%',
    layout      : { type: 'vbox', align: 'stretch' },

    items: [{
        xtype       : 'component',
        itemId      : 'head',
        cls         : 'rd-d-head'
    }, {
        xtype       : 'pnlUsageGraph',
        flex        : 1,
        cls         : 'rd-usage-graph rd-ug-sheet'
    }, {
        xtype   : 'container',
        cls     : 'rd-d-foot',
        layout  : { type: 'hbox', align: 'center' },
        items: [
            { xtype: 'component', flex: 1 },
            { xtype: 'button', cls: 'rd-btn', text: 'Close', handler: function (b) { b.up('sheet').hide(); } }
        ]
    }]
});
