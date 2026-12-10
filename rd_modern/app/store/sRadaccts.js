/**
 * Same endpoint and reader as the Classic GUI (radaccts/index.json). Token and cloud_id come
 * from Ext.Ajax extra params; only_connected, timezone_id and extra_info are set on the proxy
 * by the page (Classic's Online toggle, timezone and "more info" buttons).
 * With only_connected=false the backend reads the session history table.
 */
Ext.define('Rd.store.sRadaccts', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sRadaccts',
    model       : 'Rd.model.mRadacct',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'acctstarttime', direction: 'DESC' }],
    proxy: {
        type        : 'ajax',
        url         : '/cake4/rd_cake/radaccts/index.json',
        extraParams : { only_connected: true, extra_info: false },
        reader: {
            type            : 'json',
            rootProperty    : 'items',
            messageProperty : 'message',
            totalProperty   : 'totalCount',
            keepRawData     : true
        },
        simpleSortMode: true
    },
    autoLoad: false
});
