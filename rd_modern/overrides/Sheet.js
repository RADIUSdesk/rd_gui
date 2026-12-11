/**
 * The modal mask of a drawer (Ext.Sheet, floated) is only taken away when the hide animation has
 * finished (updateHidden). Until then it still catches clicks, so the first click on the menu right
 * after closing a drawer did nothing. Take the mask away as soon as the drawer starts to hide,
 * unless another modal is still open below it (that one keeps the mask, as Ext does it).
 */
Ext.define('Rd.overrides.Sheet', {
    override: 'Ext.Sheet',

    hide: function () {
        var me = this;
        if (me.getModal() && me.getFloated() && me.isVisible() && !me.getModalSibling()) {
            me.hideModalMask();
        }
        return me.callParent(arguments);
    }
});
