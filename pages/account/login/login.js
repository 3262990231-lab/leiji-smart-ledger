'use strict';
const nav = require('../../../utils/nav');
Page({
  data: {},
  onLoad(query) { nav.entryBridge(this, query); },
});
