'use strict';

const CONFIG = require('../../utils/config');

const a04Theme = require('../../utils/jade-theme');
const a04Session = require('../../utils/session-state');
Component({
  pageLifetimes: { show() { this.refreshTheme(); } },
  properties: {
    agentName: { type: String, value: '' },
    tone: { type: String, value: 'light' },
  },
  data: { name: '磊记', readingName: '磊记', textStyle: 'color:' + CONFIG.THEME.jade.brand + ';' },
  observers: { 'agentName, tone': function () { this.refresh(); } },
  lifetimes: { attached: function () { this.refreshTheme();  this.refresh(); } },
  methods: {
    refreshTheme() { this.setData({ a04NightClass: a04Theme.pageClass(a04Session.themeOf()) }); this.refresh(); },

    refresh: function () {
      // Final render guard: pages may briefly carry a stale raw switchIdentity
      // response, but the six-character public agent code must never become
      // the visible agent name.
      const agent = a04Session.usableAgentName(this.data.agentName);
      this.setData({
        name: agent ? '磊记 · ' + agent : '磊记',
        readingName: agent ? '磊记，' + agent : '磊记',
        textStyle: 'color:' + (this.data.tone === 'jade' ? '#FFFFFF' : (a04Session.themeOf() ? a04Theme.getTokens('night').text : CONFIG.THEME.jade.brand)) + ';',
      });
    },
  },
});
