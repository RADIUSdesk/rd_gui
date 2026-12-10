/**
 * Same endpoint and reader as the Classic GUI (vouchers/index.json). Token and cloud_id come
 * from Ext.Ajax extra params (see Rd.util.Session); filters go in the Classic grid-filter format.
 */
Ext.define('Rd.store.sVouchers', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sVouchers',
    model       : 'Rd.model.mVoucher',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'name', direction: 'ASC' }],
    proxy: {
        type    : 'ajax',
        url     : '/cake4/rd_cake/vouchers/index.json',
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
