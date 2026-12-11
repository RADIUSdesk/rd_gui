/**
 * Same endpoint and reader as the Classic grid (meshes/index.json). Token and cloud_id come
 * from Ext.Ajax extra params (see Rd.util.Session); filters go in the Classic grid-filter
 * format. Sorting by nodes up / down sorts by last contact (the backend's own rule).
 */
Ext.define('Rd.store.sMeshes', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sMeshes',
    model       : 'Rd.model.mMesh',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'name', direction: 'ASC' }],
    proxy: {
        type    : 'ajax',
        url     : '/cake4/rd_cake/meshes/index.json',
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
