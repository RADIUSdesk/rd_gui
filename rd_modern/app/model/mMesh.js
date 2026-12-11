/**
 * A mesh as meshes/index.json sends it: the meshes row, node counts (node_count, nodes_up,
 * nodes_down), node_list (each node with name and last_contact_human) and how recently the
 * mesh was heard from (last_contact_state: online / offline / never), plus rights.
 */
Ext.define('Rd.model.mMesh', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id', type: 'int' },
        { name: 'name', type: 'string' },
        'ssid', 'bssid', 'cloud_id', 'tree_tag_id',
        'created', 'created_in_words', 'modified', 'modified_in_words',
        'last_contact', 'last_contact_in_words', 'last_contact_state',
        { name: 'enable_alerts', type: 'bool' },
        { name: 'enable_overviews', type: 'bool' },
        { name: 'node_count', type: 'int' },
        { name: 'nodes_up', type: 'int' },
        { name: 'nodes_down', type: 'int' },
        { name: 'node_list' },
        { name: 'update', type: 'bool' },
        { name: 'view', type: 'bool' },
        { name: 'delete', type: 'bool' }
    ]
});
