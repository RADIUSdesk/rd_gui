/**
 * Same endpoint and reader as the Classic GUI (profiles/index.json): the profiles of the
 * current cloud plus the system wide ones. Token and cloud_id come from Ext.Ajax extra params
 * (see Rd.util.Session); filters go in the Classic grid-filter format.
 */
Ext.define('Rd.store.sProfiles', {
    extend      : 'Ext.data.Store',
    alias       : 'store.sProfiles',
    model       : 'Rd.model.mProfile',
    pageSize    : 50,
    remoteSort  : true,
    remoteFilter: true,
    sorters     : [{ property: 'name', direction: 'ASC' }],
    proxy: {
        type    : 'ajax',
        url     : '/cake4/rd_cake/profiles/index.json',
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
