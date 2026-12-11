/**
 * Same endpoint and reader as the Classic grid (top-ups/index.json). Token and cloud_id come from
 * Ext.Ajax extra params (see Rd.util.Session); filters go in the Classic grid-filter format.
 */
Ext.define('Rd.store.sTopUps', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sTopUps',
    model       : 'Rd.model.mTopUp',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'created', direction: 'DESC' }],
    proxy: {
        type    : 'ajax',
        url     : '/cake4/rd_cake/top-ups/index.json',
        reader: {
            type            : 'json',
            rootProperty    : 'items',
            messageProperty : 'message',
            totalProperty   : 'totalCount'
        },
        simpleSortMode: true
    },
    autoLoad: false
});
