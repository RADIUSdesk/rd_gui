/** A NAS as nas/index.json sends it (the nas table's columns plus realms, na_states and rights). */
Ext.define('Rd.model.mNas', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id' },
        { name: 'nasname', type: 'string' },
        { name: 'shortname', type: 'string' },
        'nasidentifier', 'type', 'secret', 'description', 'monitor', 'ping_interval', 'heartbeat_dead_after',
        'auth_port', 'acct_port', 'coa_port', 'retries', 'timeout', 'cloud_id', 'last_contact',
        { name: 'session_auto_close', type: 'bool' },
        'session_dead_time',
        { name: 'on_public_maps', type: 'bool' },
        'lat', 'lon', 'created', 'modified',
        { name: 'realms' },
        { name: 'na_states' },
        { name: 'for_system', type: 'bool' },
        { name: 'update', type: 'bool' },
        { name: 'delete', type: 'bool' }
    ]
});
