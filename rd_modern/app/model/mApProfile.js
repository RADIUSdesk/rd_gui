/**
 * An AP profile as ap-profiles/index.json sends it: id, name, AP counts (ap_count, aps_up,
 * aps_down) and rights. The backend's last_contact_state for a profile is always 'never'.
 */
Ext.define('Rd.model.mApProfile', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id', type: 'int' },
        { name: 'name', type: 'string' },
        { name: 'ap_count', type: 'int' },
        { name: 'aps_up', type: 'int' },
        { name: 'aps_down', type: 'int' },
        { name: 'update', type: 'bool' },
        { name: 'view', type: 'bool' },
        { name: 'delete', type: 'bool' }
    ]
});
