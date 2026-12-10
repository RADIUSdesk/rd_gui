/*
 * Launches the RADIUSdesk Modern GUI by creating Rd.Application.
 * Pure Modern toolkit app: no classic/ or modern/ split folders, everything lives in app/.
 */
Ext.application({
    extend  : 'Rd.Application',
    name    : 'Rd',
    requires: [
        'Rd.*'
    ]
});
