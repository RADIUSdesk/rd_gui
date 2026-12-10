/**
 * Same endpoint and reader as the Classic grid (realm-vlans/index.json). realm_id is a proxy
 * extra param, set by vcRealmVlans; token and cloud_id come from Ext.Ajax extra params.
 */
Ext.define('Rd.store.sRealmVlans', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sRealmVlans',
    model       : 'Rd.model.mRealmVlan',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'vlan', direction: 'ASC' }],
    proxy: {
        type    : 'ajax',
        url     : '/cake4/rd_cake/realm-vlans/index.json',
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
