/** A top-up as top-ups/index.json sends it (the top_ups table plus the owner's username). */
Ext.define('Rd.model.mTopUp', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id' },
        'cloud_id', 'permanent_user_id', 'permanent_user', 'type',
        { name: 'data', type: 'int', allowNull: true },
        { name: 'time', type: 'int', allowNull: true },
        { name: 'days_to_use', type: 'int', allowNull: true },
        'comment', 'created', 'created_in_words', 'modified', 'modified_in_words'
    ]
});
