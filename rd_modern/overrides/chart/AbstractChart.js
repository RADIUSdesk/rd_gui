/**
 * Ext 7.0.0 bug: a chart hands its axes, interactions and legend to ComponentQuery as children,
 * but those have no isXType / getItemId, so any down() / query() that reaches a chart throws
 * (e.g. Ext.Viewport.down('pnlMain') once a drawer with a usage graph exists). Only pass on
 * the items that can be queried (the series).
 */
Ext.define('Rd.overrides.chart.AbstractChart', {
    override: 'Ext.chart.AbstractChart',

    getRefItems: function (deep) {
        return Ext.Array.filter(this.callParent([deep]), function (it) {
            return it && typeof it.isXType === 'function' && typeof it.getItemId === 'function';
        });
    }
});
