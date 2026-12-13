/**
 * Every node of every mesh in the cloud (node-lists/index.json, as the Classic grid). The
 * backend puts online nodes first after sorting the page; that step is stable, so each group
 * keeps the order asked for (sort and dir as sent).
 */
Ext.define('Rd.store.sMeshNodeLists', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sMeshNodeLists',
    model       : 'Rd.model.mMeshNodeList',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'name', direction: 'ASC' }],
    proxy: {
        type    : 'ajax',
        url     : '/cake4/rd_cake/node-lists/index.json',
        reader: {
            type            : 'json',
            rootProperty    : 'items',
            messageProperty : 'message',
            totalProperty   : 'totalCount'
        },
        simpleSortMode  : true
    },
    autoLoad: false
});
