/**
 * Same endpoint and reader as the Classic grid (profile-components/index.json): the
 * components of the current cloud plus the system wide ones. Token and cloud_id come from
 * Ext.Ajax extra params (see Rd.util.Session); filters go in the Classic grid-filter format.
 */
Ext.define('Rd.store.sProfileComponents', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sProfileComponents',
    model       : 'Rd.model.mProfileComponent',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'name', direction: 'ASC' }],
    proxy: {
        type    : 'ajax',
        url     : '/cake4/rd_cake/profile-components/index.json',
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
