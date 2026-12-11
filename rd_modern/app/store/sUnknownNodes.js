/** Same endpoint and reader as the Classic grid (unknown-nodes/index.json). */
Ext.define('Rd.store.sUnknownNodes', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sUnknownNodes',
    model       : 'Rd.model.mUnknownNode',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'last_contact', direction: 'DESC' }],
    proxy: {
        type    : 'ajax',
        url     : '/cake4/rd_cake/unknown-nodes/index.json',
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
