'use strict';
function bundleName(html, qa) {
  const direct = html.match(/\bbundle\.(b\d+)(?:\.qa)?\.js\b/);
  const loader = html.match(/function ct4Load\(\)\s*\{\s*var B\s*=\s*['"](b\d+)['"]/);
  const tag = direct ? direct[1] : (loader ? loader[1] : null);
  if (!tag) throw new Error('QA harness: no recognized build loader in index.html');
  /* من b126: اللعبة بتحمّل bundle.<tag>.qa.js لما اللينك فيه qa=1، وغير كده باندل الإنتاج المجرّد */
  return `bundle.${tag}${qa ? '.qa' : ''}.js`;
}
function readBuild(js) {
  let m = js.match(/__ct4=\{build:(?:"(b\d+)"|([\w$]+)(?=,))/);
  if (!m) m = js.match(/__ct4=Object\.freeze\(\{build:(?:"(b\d+)"|([\w$]+)(?=\}))/);
  if (m?.[1]) return m[1];
  if (m?.[2]) {
    const name = m[2].replace(/[$]/g, '\\$&');
    const decl = js.match(new RegExp(`(?:\\bvar |[,;])${name}="(b\\d+)"(?=[,;])`));
    if (decl) return decl[1];
  }
  throw new Error('QA harness: no recognized build tag in bundle');
}
function normalizeBuild(js) {
  const build = readBuild(js);
  let out = js.replace(/__ct4=\{build:(?:"b\d+"|[\w$]+)(?=,)/, `__ct4={build:"${build}"`);
  out = out.replace(/__ct4=Object\.freeze\(\{build:(?:"b\d+"|[\w$]+)(?=\})\)/, `__ct4={build:"${build}"`);
  return out;
}
function localIndex(html, filename) {
  const direct = /\bbundle\.b\d+(?:\.qa)?\.js\b/;
  if (direct.test(html)) return html.replace(direct, filename);
  const dynamic = /s\.src\s*=\s*'bundle\.'\s*\+\s*B\s*\+\s*'\.js'/;
  if (dynamic.test(html)) return html.replace(dynamic, `s.src = '${filename}'`);
  const qaDyn = /s\.src\s*=\s*'bundle\.'\s*\+\s*B\s*\+\s*\(qa\s*\?\s*'\.qa'\s*:\s*''\)\s*\+\s*'\.js'/;
  if (qaDyn.test(html)) return html.replace(qaDyn, `s.src = '${filename}'`);
  throw new Error('QA harness: no recognized local script slot');
}
function ecoRef(js) {
  const m = js.match(/eco:\(\)=>([\w$]+)\.state\(\)/);
  if (!m) throw new Error('QA harness: missing economy state anchor');
  return m[1];
}
function withToastTrace(js) {
  const marker=js.indexOf('.id="ct4toast"');
  if (marker<0) throw new Error('QA harness: missing toast DOM anchor');
  const matches=Array.from(js.slice(Math.max(0, marker-900),marker).matchAll(/function [\w$]+\(([\w$]+),([\w$]+),([\w$]+)\)\{let [\w$]+=performance\.now\(\);/g));
  if (matches.length!==1) throw new Error('QA harness: ambiguous toast source');
  const [anchor,text,ms,priority]=matches[0];
  return js.replace(anchor, anchor+`(window.__toasts=window.__toasts||[]).push({t:${text},ms:${ms},p:${priority}||"info"});`);
}
function physicsAnchors(js) {
  let m = js.match(/([\w$]+)\.update\(([\w$]+),([\w$]+)\),([\w$]+)\.step\(\)/);
  if (m) return { taxi: m[1], world: m[4], pattern: 'update,step' };
  m = js.match(/([\w$]+)\.update\(([\w$]+),([\w$]+)\);[^;]{0,120}?\1\.body\.linvel\(\);if\(([\w$]+)\.step\(\)/);
  if (m) return { taxi: m[1], world: m[4], pattern: 'update;linvel;step' };
  throw new Error('QA harness: no recognized physics loop');
}

module.exports = { bundleName, readBuild, normalizeBuild, localIndex, withToastTrace, ecoRef, physicsAnchors };
