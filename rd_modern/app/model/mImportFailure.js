/** One row of a CSV import that was not added (import-failures/index.json, as Classic's mImportFailure). */
Ext.define('Rd.model.mImportFailure', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id', type: 'int' },
        { name: 'model', type: 'string' },
        { name: 'csv_row', type: 'int' },
        { name: 'identifier', type: 'string' },
        { name: 'error_type', type: 'string' },
        'error_message',        // { field: { rule: message } } (null for an exception: the backend's text is not JSON)
        'payload',              // The row as it was read
        'created',
        { name: 'created_in_words', type: 'string' }
    ]
});
