/**
 * Same endpoint and reader as the Classic GUI. Token and cloud_id come from
 * Ext.Ajax extra params (see Rd.util.Session). Filters go to the server in the
 * grid-filter format the backend already understands: [{property, operator, value}].
 */
Ext.define('Rd.store.sPermanentUsers', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sPermanentUsers',
    model       : 'Rd.model.mPermanentUser',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'username', direction: 'ASC' }],
    proxy: {
        type    : 'ajax',
        url     : '/cake4/rd_cake/permanent-users/index.json',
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
