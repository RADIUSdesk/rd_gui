/**
 * App shell: left nav rail, top bar (cloud switcher, theme, user menu) and a card area for pages.
 * The menu button at the top of the rail folds it to icons only and back (vcMain.setNavCollapsed).
 */
Ext.define('Rd.view.main.pnlMain', {
    extend      : 'Ext.Container',
    xtype       : 'pnlMain',

    requires    : [
        'Rd.view.main.vcMain'
    ],

    controller  : 'vcMain',
    cls         : 'rd-app rd-desktop',
    layout      : { type: 'hbox', align: 'stretch' },

    items: [{
        xtype   : 'container',
        reference: 'nav',
        cls     : 'rd-nav',
        width   : 232,
        layout  : { type: 'vbox', align: 'stretch' },
        items: [{
            xtype   : 'component',
            reference: 'brand',
            cls     : 'rd-brand',
            html    : '<div class="mark"><svg class="i"><use href="#i-wifi"/></svg></div><span class="label">RADIUSdesk</span>',
            // The menu button is part of the brand row's HTML (vcMain.applyBranding)
            listeners: { element: 'element', delegate: '[data-act=navtoggle]', click: 'onNavToggle' }
        }, {
            xtype   : 'component',
            reference: 'navlist',
            cls     : 'rd-navlist',
            flex    : 1,
            scrollable: 'y'
        }, {
            xtype   : 'component',
            cls     : 'rd-navlist rd-navlist-bottom',
            html    : '<a class="rd-nav-link" href="../rd/" title="Open the Classic GUI">' +
                      '<svg class="i"><use href="#i-layers"/></svg><span class="label">Classic GUI</span></a>'
        }, {
            xtype   : 'component',
            reference: 'navFoot',
            cls     : 'rd-nav-foot',
            hidden  : true
        }]
    }, {
        xtype   : 'container',
        cls     : 'rd-main',
        flex    : 1,
        layout  : { type: 'vbox', align: 'stretch' },
        items: [{
            xtype   : 'container',
            cls     : 'rd-top',
            layout  : { type: 'hbox', align: 'center' },
            items: [{
                xtype       : 'button',
                reference   : 'cloudBtn',
                cls         : 'rd-cloud-sel',
                iconCls     : 'x-fa fa-cloud',
                text        : 'Cloud',
                arrow       : true,
                menu        : { cls: 'rd-menu', items: [] }
            }, {
                xtype   : 'component',
                flex    : 1
            }, {
                xtype   : 'container',
                cls     : 'rd-tools',
                layout  : { type: 'hbox', align: 'center' },
                items: [{
                    xtype       : 'button',
                    reference   : 'themeBtn',
                    cls         : 'rd-iconbtn',
                    iconCls     : 'x-fa fa-moon',
                    tooltip     : 'Toggle dark mode',
                    ariaLabel   : 'Toggle dark mode',
                    handler     : 'onThemeToggle'
                }, {
                    xtype       : 'button',
                    reference   : 'userBtn',
                    cls         : 'rd-btn ghost rd-userbtn',
                    arrow       : true,
                    menu        : {
                        cls     : 'rd-menu',
                        items   : [{
                            text    : 'Settings',
                            iconCls : 'x-fa fa-cog',
                            handler : 'onSettings'
                        }, {
                            xtype   : 'menuseparator'
                        }, {
                            text    : 'Sign out',
                            iconCls : 'x-fa fa-sign-out-alt',
                            handler : 'onLogout'
                        }]
                    }
                }]
            }]
        }, {
            xtype       : 'container',
            reference   : 'cards',
            cls         : 'rd-pages',
            flex        : 1,
            layout      : { type: 'card', animation: false }
        }]
    }]
});
