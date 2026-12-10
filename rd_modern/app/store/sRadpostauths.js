/** Same endpoint and reader as the Classic GUI (radpostauths/index.json). Newest first. */
Ext.define('Rd.store.sRadpostauths', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sRadpostauths',
    model       : 'Rd.model.mRadpostauth',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'authdate', direction: 'DESC' }],
    proxy: {
        type    : 'ajax',
        url     : '/cake4/rd_cake/radpostauths/index.json',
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
