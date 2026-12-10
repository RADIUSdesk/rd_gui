/**
 * One accounting session (radaccts/index.json, same fields as the Classic mRadacct).
 * acctstarttime / acctstoptime come as 'Y-m-d H:i:s' in the chosen timezone; for a session that
 * is still open acctstoptime holds the seconds online and active is true. The pu_* fields are
 * only there with extra_info (Permanent user details of online sessions).
 */
Ext.define('Rd.model.mRadacct', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id', type: 'int' },
        'acctsessionid', 'acctuniqueid', 'username', 'groupname', 'realm',
        'nasipaddress', 'nasidentifier', 'nasportid', 'nasporttype',
        'acctstarttime', 'acctstoptime',
        { name: 'acctsessiontime', type: 'int', allowNull: true },
        'acctauthentic', 'connectinfo_start', 'connectinfo_stop',
        { name: 'acctinputoctets', type: 'number', allowNull: true },
        { name: 'acctoutputoctets', type: 'number', allowNull: true },
        'calledstationid', 'callingstationid', 'alias', 'acctterminatecause', 'servicetype',
        'framedprotocol', 'framedipaddress', 'acctstartdelay', 'acctstopdelay',
        'xascendsessionsvrkey', 'operator_name',
        { name: 'active', type: 'boolean' },
        { name: 'stale', type: 'boolean' },
        'online_human',
        'pu_admin_state', 'pu_active', 'pu_site', 'pu_extra_name', 'pu_extra_value', 'permanent_user'
    ]
});
