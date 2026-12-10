/**
 * A profile. The lookups (profiles/index-ap.json) send id, name, for_system and the cap flags;
 * the Profiles list (profiles/index.json) adds profile_components and the update / delete rights.
 */
Ext.define('Rd.model.mProfile', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id' },
        { name: 'name', type: 'string' },
        { name: 'for_system', type: 'bool' },
        { name: 'data_cap_in_profile', type: 'bool' },
        { name: 'time_cap_in_profile', type: 'bool' },
        { name: 'profile_components' },     // [{ id, username, groupname, priority }]
        { name: 'update', type: 'bool' },
        { name: 'delete', type: 'bool' }
    ]
});
