/** Every AP of the cloud: same endpoint and reader as the Classic grid (aps/index.json). */
Ext.define('Rd.store.sAps', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sAps',
    model       : 'Rd.model.mAp',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'name', direction: 'ASC' }],
    proxy: {
        type    : 'ajax',
        url     : '/cake4/rd_cake/aps/index.json',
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
