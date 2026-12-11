/** One change a top-up made to a user (top-up-transactions/index.json). */
Ext.define('Rd.model.mTopUpTransaction', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id' },
        'user_id', 'permanent_user_id', 'permanent_user', 'top_up_id', 'type', 'action',
        'radius_attribute', 'old_value', 'new_value', 'applied_days', 'expired_gap_days',
        'created', 'created_in_words', 'modified', 'modified_in_words'
    ]
});
