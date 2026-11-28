/**
 * 图片全屏预览。
 *
 * 云文件优先通过 wx.cloud.getTempFileURL 换成临时 HTTPS 地址，再交给
 * wx.previewImage；转换失败则回退原始 cloud:// fileID。showmenu 显式开启，
 * 让微信原生预览菜单继续提供“保存到相册 / 发送给朋友”。
 */

'use strict';

function normalizeList(files) {
  if (!Array.isArray(files)) return [];
  return files.map(function (item) {
    if (item && typeof item === 'object') return String(item.fileId || item.fileID || item.tempFileURL || '');
    return String(item || '');
  }).filter(Boolean);
}

function openPreview(files, index, onError) {
  if (!files.length || typeof wx === 'undefined' || typeof wx.previewImage !== 'function') {
    if (typeof onError === 'function') onError();
    return;
  }
  const currentIndex = Math.max(0, Math.min(files.length - 1, Number(index) || 0));
  wx.previewImage({
    current: files[currentIndex],
    urls: files.slice(),
    showmenu: true,
    fail: function () {
      if (typeof onError === 'function') onError();
    },
  });
}

function previewImages(files, index, onError) {
  const list = normalizeList(files);
  if (!list.length) {
    if (typeof onError === 'function') onError();
    return;
  }
  const hasCloudFile = list.some(function (url) { return /^cloud:\/\//.test(url); });
  if (!hasCloudFile || typeof wx === 'undefined' || !wx.cloud || typeof wx.cloud.getTempFileURL !== 'function') {
    openPreview(list, index, onError);
    return;
  }
  wx.cloud.getTempFileURL({
    fileList: list,
    success: function (res) {
      const rows = (res && res.fileList) || [];
      const urls = list.map(function (fileID, i) {
        const row = rows[i] || {};
        return String(row.tempFileURL || fileID);
      });
      openPreview(urls, index, onError);
    },
    fail: function () {
      // previewImage 自身支持云文件 ID；临时 URL 获取失败不能阻断已有能力。
      openPreview(list, index, onError);
    },
  });
}

module.exports = { previewImages };
