/** A VLAN of a realm (realm-vlans/index.json). permanent_users: [{ username }] when it is assigned. */
Ext.define('Rd.model.mRealmVlan', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id', type: 'int' },
        { name: 'vlan', type: 'int' },
        'name', 'comment', 'realm_id', 'permanent_users',
        'created', 'modified', 'created_in_words', 'modified_in_words',
        { name: 'update', type: 'boolean' },
        { name: 'delete', type: 'boolean' }
    ]
});
