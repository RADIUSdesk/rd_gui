/**
 * Every node of every mesh in the cloud (node-lists/index.json, as the Classic grid). The
 * backend puts online nodes first after sorting the page, and that step reverses the order
 * within online and within offline (Hash::sort on equal keys): the direction is sent the
 * other way round so each group comes back in the order asked for.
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
        simpleSortMode  : true,
        directionParam  : 'rd_dir'      // Ignored by the backend; "dir" is set in beforeload
    },
    listeners: {
        beforeload: function (store) {
            var s = store.getSorters().first();
            store.getProxy().setExtraParam('dir', s && s.getDirection() === 'DESC' ? 'ASC' : 'DESC');
        }
    },
    autoLoad: false
});
