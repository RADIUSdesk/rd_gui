/**
 * A profile component as profile-components/index.json sends it: the table's columns
 * (id, name, cloud_id: -1 for system wide, created / modified), the attribute counts and
 * the update / delete rights.
 */
Ext.define('Rd.model.mProfileComponent', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id' },
        { name: 'name', type: 'string' },
        { name: 'cloud_id', type: 'int' },
        { name: 'for_system', type: 'bool', calculate: function (d) { return parseInt(d.cloud_id, 10) === -1; } },
        { name: 'check_attribute_count', type: 'int' },
        { name: 'reply_attribute_count', type: 'int' },
        { name: 'created' },
        { name: 'modified' },
        { name: 'created_in_words' },
        { name: 'modified_in_words' },
        { name: 'used_by', persist: false },    // Column key only (see gridProfileComponents)
        { name: 'update', type: 'bool' },
        { name: 'delete', type: 'bool' }
    ]
});
