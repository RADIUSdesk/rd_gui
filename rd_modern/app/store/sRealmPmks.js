/**
 * Same endpoint and reader as the Classic grid (realm-ssids/index.json). realm_id and
 * realm_ssid_id (0 = every SSID) are proxy extra params, set by vcRealmPmks. A sort is always
 * sent: without one the backend orders by a column PMKs do not have.
 */
Ext.define('Rd.store.sRealmPmks', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sRealmPmks',
    model       : 'Rd.model.mRealmPmk',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'realm_ssid_name', direction: 'ASC' }],
    proxy: {
        type    : 'ajax',
        url     : '/cake4/rd_cake/realm-ssids/index.json',
        extraParams: { realm_ssid_id: 0 },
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
