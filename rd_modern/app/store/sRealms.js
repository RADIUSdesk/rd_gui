/**
 * Same endpoint and reader as the Classic grid (realms/index.json): the realms of the
 * current cloud (only those the user may see). Token and cloud_id come from Ext.Ajax extra
 * params (see Rd.util.Session); filters go in the Classic grid-filter format.
 */
Ext.define('Rd.store.sRealms', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sRealms',
    model       : 'Rd.model.mRealm',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'name', direction: 'ASC' }],
    proxy: {
        type    : 'ajax',
        url     : '/cake4/rd_cake/realms/index.json',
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
