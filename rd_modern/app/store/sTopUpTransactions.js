/**
 * Same endpoint and reader as the Classic grid (top-up-transactions/index.json). Token and cloud_id come from
 * Ext.Ajax extra params (see Rd.util.Session); filters go in the Classic grid-filter format.
 */
Ext.define('Rd.store.sTopUpTransactions', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sTopUpTransactions',
    model       : 'Rd.model.mTopUpTransaction',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'created', direction: 'DESC' }],
    proxy: {
        type    : 'ajax',
        url     : '/cake4/rd_cake/top-up-transactions/index.json',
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
