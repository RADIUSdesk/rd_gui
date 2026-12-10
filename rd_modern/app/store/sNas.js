/**
 * Same endpoint and reader as the Classic grid (nas/index.json). Token and cloud_id come from
 * Ext.Ajax extra params (see Rd.util.Session); filters go in the Classic grid-filter format.
 * The list holds this cloud's NAS devices and the system wide ones (cloud_id -1).
 */
Ext.define('Rd.store.sNas', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sNas',
    model       : 'Rd.model.mNas',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'nasname', direction: 'ASC' }],
    proxy: {
        type    : 'ajax',
        url     : '/cake4/rd_cake/nas/index.json',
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
