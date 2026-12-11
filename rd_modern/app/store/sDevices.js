/**
 * Same endpoint and reader as the Classic grid (devices/index.json). Token and cloud_id come
 * from Ext.Ajax extra params (see Rd.util.Session); filters go in the Classic grid-filter
 * format (permanent_user filters on the owner's username).
 */
Ext.define('Rd.store.sDevices', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sDevices',
    model       : 'Rd.model.mDevice',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'name', direction: 'ASC' }],
    proxy: {
        type    : 'ajax',
        url     : '/cake4/rd_cake/devices/index.json',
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
