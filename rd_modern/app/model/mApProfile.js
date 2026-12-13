/**
 * An AP profile as ap-profiles/index.json sends it: id, name, AP counts (ap_count, aps_up,
 * aps_down) and rights. (Since rd_cake5 backend-round it also sends last_contact_in_words and
 * last_contact_state from the profile's APs; the list doesn't show them.)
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
