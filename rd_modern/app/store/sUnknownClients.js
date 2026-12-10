/**
 * Same endpoint and reader as the Classic grid (unknown-dynamic-clients/index.json). Token and cloud_id come
 * from Ext.Ajax extra params (see Rd.util.Session); filters go in the Classic grid-filter format.
 */
Ext.define('Rd.store.sUnknownClients', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sUnknownClients',
    model       : 'Rd.model.mUnknownClient',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'last_contact', direction: 'DESC' }],
    proxy: {
        type    : 'ajax',
        url     : '/cake4/rd_cake/unknown-dynamic-clients/index.json',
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
