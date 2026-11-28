/**
 * chart-injector —— 为 ExcelJS 生成的工作簿补一个原生、可编辑柱状图。
 *
 * ExcelJS 4.4.0 不支持创建图表，因此这里只在生成完成后补充最小 OOXML drawing/chart 关系。
 * 目标工作表不得已有 drawing；当前仅用于无图片的“统计明细”工作表。
 */

'use strict';

const JSZip = require('jszip');

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function xmlUnescape(value) {
  return String(value || '')
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

function nextPartNumber(zip, prefix, suffix) {
  let max = 0;
  zip.forEach(function (relativePath) {
    const hit = new RegExp('^' + prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\d+)' + suffix + '$').exec(relativePath);
    if (hit) max = Math.max(max, Number(hit[1]));
  });
  return max + 1;
}

function relationshipIdOf(xml) {
  let max = 0;
  const re = /\bId="rId(\d+)"/g;
  let hit;
  while ((hit = re.exec(xml))) max = Math.max(max, Number(hit[1]));
  return 'rId' + (max + 1);
}

function ensureRelationshipsNamespace(root) {
  if (/\bxmlns:r=/.test(root)) return root;
  return root.replace(/^<worksheet\b/, '<worksheet xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"');
}

async function worksheetPathFor(zip, sheetName) {
  const workbookXml = await zip.file('xl/workbook.xml').async('string');
  const relsXml = await zip.file('xl/_rels/workbook.xml.rels').async('string');
  const escapedName = escapeXml(sheetName);
  const sheetRe = new RegExp('<sheet\\b[^>]*name="' + escapedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"[^>]*r:id="([^"]+)"');
  const sheetHit = sheetRe.exec(workbookXml);
  if (!sheetHit) throw new Error('CHART_SHEET_NOT_FOUND');
  const relId = sheetHit[1];
  const relRe = new RegExp('<Relationship\\b[^>]*Id="' + relId + '"[^>]*Target="([^"]+)"');
  const relHit = relRe.exec(relsXml);
  if (!relHit) throw new Error('CHART_SHEET_REL_NOT_FOUND');
  const target = xmlUnescape(relHit[1]);
  return target.charAt(0) === '/' ? target.slice(1) : 'xl/' + target.replace(/^\.\//, '');
}

function chartXml(options) {
  const first = Math.max(1, Number(options.firstDataRow) || 1);
  const last = Math.max(first, Number(options.lastDataRow) || first);
  const header = Math.max(1, Number(options.headerRow) || 1);
  const labelSkip = Math.max(1, Number(options.labelSkip) || 1);
  const sheet = String(options.sheetName || '').replace(/'/g, "''");
  const series = Array.isArray(options.series) ? options.series : [];
  const seriesXml = series.map(function (item, index) {
    const column = String(item.column || '').toUpperCase();
    return [
      '<c:ser>',
      '<c:idx val="' + index + '"/><c:order val="' + index + '"/>',
      '<c:tx><c:strRef><c:f>\'' + escapeXml(sheet) + '\'!$' + column + '$' + header + '</c:f></c:strRef></c:tx>',
      '<c:spPr><a:solidFill><a:srgbClr val="' + escapeXml(item.color || '1F6E4A') + '"/></a:solidFill>' +
        '<a:ln><a:noFill/></a:ln></c:spPr>',
      '<c:invertIfNegative val="0"/>',
      '<c:cat><c:strRef><c:f>\'' + escapeXml(sheet) + '\'!$' + String(options.categoriesColumn || 'A').toUpperCase() +
        '$' + first + ':$' + String(options.categoriesColumn || 'A').toUpperCase() + '$' + last + '</c:f></c:strRef></c:cat>',
      '<c:val><c:numRef><c:f>\'' + escapeXml(sheet) + '\'!$' + column + '$' + first + ':$' + column + '$' + last +
        '</c:f></c:numRef></c:val>',
      '</c:ser>',
    ].join('');
  }).join('');
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" ' +
    'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<c:date1904 val="0"/><c:lang val="zh-CN"/><c:roundedCorners val="0"/><c:chart>' +
    '<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1200" b="1"/></a:pPr>' +
    '<a:r><a:rPr lang="zh-CN" sz="1200" b="1"/><a:t>' + escapeXml(options.title || '收入与支出') + '</a:t></a:r>' +
    '</a:p></c:rich></c:tx><c:overlay val="0"/></c:title>' +
    '<c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>' +
    '<c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="0"/>' + seriesXml +
    '<c:gapWidth val="70"/><c:overlap val="-10"/><c:axId val="501001"/><c:axId val="501002"/></c:barChart>' +
    '<c:catAx><c:axId val="501001"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/>' +
    '<c:axPos val="b"/><c:numFmt formatCode="General" sourceLinked="1"/><c:majorTickMark val="none"/>' +
    '<c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="501002"/>' +
    '<c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/>' +
    '<c:tickLblSkip val="' + labelSkip + '"/>' +
    '<c:noMultiLvlLbl val="0"/></c:catAx>' +
    '<c:valAx><c:axId val="501002"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/>' +
    '<c:axPos val="l"/><c:majorGridlines/><c:numFmt formatCode="#,##0.00" sourceLinked="0"/>' +
    '<c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>' +
    '<c:crossAx val="501001"/><c:crosses val="autoZero"/><c:crossBetween val="between"/>' +
    '</c:valAx></c:plotArea><c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>' +
    '<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>';
}

function drawingXml(chartRelId) {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" ' +
    'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
    'xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>5</xdr:col><xdr:colOff>0</xdr:colOff>' +
    '<xdr:row>3</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from>' +
    '<xdr:to><xdr:col>14</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>24</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>' +
    '<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="2" name="收入与支出统计图"/>' +
    '<xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>' +
    '<xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm>' +
    '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart">' +
    '<c:chart r:id="' + chartRelId + '"/></a:graphicData></a:graphic></xdr:graphicFrame>' +
    '<xdr:clientData/></xdr:twoCellAnchor></xdr:wsDr>';
}

async function injectBarChart(buffer, options) {
  const zip = await JSZip.loadAsync(buffer);
  const worksheetPath = await worksheetPathFor(zip, options.sheetName);
  const worksheetFile = zip.file(worksheetPath);
  if (!worksheetFile) throw new Error('CHART_WORKSHEET_MISSING');
  let worksheetXml = await worksheetFile.async('string');
  if (/<drawing\b/.test(worksheetXml)) throw new Error('CHART_WORKSHEET_HAS_DRAWING');

  const drawingNo = nextPartNumber(zip, 'xl/drawings/drawing', '.xml');
  const chartNo = nextPartNumber(zip, 'xl/charts/chart', '.xml');
  const drawingPath = 'xl/drawings/drawing' + drawingNo + '.xml';
  const drawingRelPath = 'xl/drawings/_rels/drawing' + drawingNo + '.xml.rels';
  const chartPath = 'xl/charts/chart' + chartNo + '.xml';
  const sheetBase = worksheetPath.split('/').pop();
  const sheetRelPath = 'xl/worksheets/_rels/' + sheetBase + '.rels';
  let sheetRels = zip.file(sheetRelPath) ? await zip.file(sheetRelPath).async('string') : '';
  if (!sheetRels) {
    sheetRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>';
  }
  const sheetDrawingRelId = relationshipIdOf(sheetRels);
  sheetRels = sheetRels.replace('</Relationships>',
    '<Relationship Id="' + sheetDrawingRelId + '" ' +
    'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" ' +
    'Target="../drawings/drawing' + drawingNo + '.xml"/></Relationships>');
  zip.file(sheetRelPath, sheetRels);

  const rootMatch = /<worksheet\b[^>]*>/.exec(worksheetXml);
  if (!rootMatch) throw new Error('CHART_WORKSHEET_ROOT_MISSING');
  worksheetXml = worksheetXml.replace(rootMatch[0], ensureRelationshipsNamespace(rootMatch[0]));
  worksheetXml = worksheetXml.replace('</worksheet>', '<drawing r:id="' + sheetDrawingRelId + '"/></worksheet>');
  zip.file(worksheetPath, worksheetXml);

  zip.file(drawingPath, drawingXml('rId1'));
  zip.file(drawingRelPath,
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" ' +
    'Target="../charts/chart' + chartNo + '.xml"/></Relationships>');
  zip.file(chartPath, chartXml(options));

  let contentTypes = await zip.file('[Content_Types].xml').async('string');
  if (contentTypes.indexOf('/xl/charts/chart' + chartNo + '.xml') === -1) {
    contentTypes = contentTypes.replace('</Types>',
      '<Override PartName="/xl/charts/chart' + chartNo + '.xml" ' +
      'ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/></Types>');
  }
  if (contentTypes.indexOf('/xl/drawings/drawing' + drawingNo + '.xml') === -1) {
    contentTypes = contentTypes.replace('</Types>',
      '<Override PartName="/xl/drawings/drawing' + drawingNo + '.xml" ' +
      'ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>');
  }
  zip.file('[Content_Types].xml', contentTypes);
  return await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

module.exports = { injectBarChart, chartXml, drawingXml };
