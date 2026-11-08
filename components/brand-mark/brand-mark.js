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
  data: { name: '绿创', readingName: '绿创', textStyle: 'color:' + CONFIG.THEME.jade.brand + ';' },
  observers: { 'agentName, tone': function () { this.refresh(); } },
  lifetimes: { attached: function () { this.refreshTheme();  this.refresh(); } },
  methods: {
    refreshTheme() { this.setData({ a04NightClass: a04Theme.pageClass(a04Session.themeOf()) }); this.refresh(); },

    refresh: function () {
      const agent = String(this.data.agentName || '').trim();
      this.setData({
        name: agent ? '绿创 · ' + agent : '绿创',
        readingName: agent ? '绿创，' + agent : '绿创',
        textStyle: 'color:' + (this.data.tone === 'jade' ? '#FFFFFF' : (a04Session.themeOf() ? a04Theme.getTokens('night').text : CONFIG.THEME.jade.brand)) + ';',
      });
    },
  },
});
