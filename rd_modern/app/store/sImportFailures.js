/** Same endpoint and reader as the Classic GUI (import-failures/index.json), Permanent users only. */
Ext.define('Rd.store.sImportFailures', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sImportFailures',
    model       : 'Rd.model.mImportFailure',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'created', direction: 'DESC' }],
    proxy: {
        type    : 'ajax',
        url     : '/cake4/rd_cake/import-failures/index.json',
        extraParams: { model: 'PermanentUsers' },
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
