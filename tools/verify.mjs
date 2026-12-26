import './history.test.mjs';
import { homeFiles } from './home.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { offlineHTML } from './offline.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('18 languages, complete labels and primary language fallback', () => {
  assert.equal(Object.keys(messages).length,18);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]),lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(),lang+' '+field);
    for (const [,field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field],field);
  }
  assert.equal(detectLanguage(['pl-PL','pt-BR']),'en');
  assert.equal(detectLanguage(['zh-Hant-CN']),'zh-TW');
  assert.equal(detectLanguage(['zh-Hans-HK']),'zh-CN');
  assert.equal(detectLanguage([], 'fr-CA'),'fr');
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.ok(html.includes(read('version.js').trim()));
  const withoutMoreApps = html.replace(
    /<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[^<]*<\/a>/,
    ''
  );
  assert.doesNotMatch(withoutMoreApps, /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.match(html, /<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[^<]*<\/a>/);
  assert.match(read('index.html'), /class="version-line" dir="ltr"><small id="version"><\/small> <small class="credit">by TaiOne<\/small><\/span>/);
  for (const [lang, t] of Object.entries(messages)) {
    assert.ok(t.moreApps?.includes('TaiOne') && t.moreAppsLabel?.includes('TaiOne'), lang + ' R042');
  }
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Canonical homepage, alternate languages and sitemap agree', () => {
  const site = 'https://peterkuo.github.io/tuner/';
  const html = read('index.html');
  const urls = [['x-default',site],...Object.keys(messages).map(lang=>[lang,site+'?lang='+lang])];
  assert.ok(html.includes('<link rel="canonical" href="'+site+'">'));
  assert.deepEqual([...html.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map(m=>m.slice(1)),urls);
  assert.deepEqual([...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]), urls.map(([,url])=>url));
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('Help offers manual installation only on the hosted page', () => {
  const page = read('index.html');
  const offline = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.equal(messages['zh-TW'].checkUpdate, '檢查更新並安裝');
  assert.match(offline, /data-text="fixedVersion"/);
  assert.doesNotMatch(offline, /id="update"|serviceWorker/);
});

test('all localized install files match the directory and are cached', () => {
  const worker = read('sw.js');
  for (const [file, contents] of Object.entries(homeFiles())) {
    assert.equal(read(file), contents, file);
    assert.ok(worker.includes("'./" + file + "'"), file);
  }
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.match(await open('?from=webApps&lang=ja'),/__assets=browser.*3$/);
  assert.deepEqual(state,{manual:1,browser:3});
});

test('R053 share button at Help top and R034 bold highlights in 18 languages', () => {
  const page = read('index.html');
  const offline = read('offline.html');
  assert.match(page, /<form method="dialog">[\s\S]*?<\/form>\s*<div class="share-row">\s*<button id="share"/);
  assert.match(offline, /<button id="share"/);
  for (const [lang, t] of Object.entries(messages)) {
    for (const key of ['share', 'shareCopied', 'shareFailed']) assert.ok(t[key]?.trim(), lang + ' ' + key);
    for (const key of ['usage', 'privacy', 'sound']) assert.match(t[key], /\*\*[^*]+\*\*/, lang + ' ' + key);
  }
});

test('R2 baseline: design tokens, reduced motion, OG meta, defensive prefs and escape hatch', () => {
  const page = read('index.html');
  const offline = read('offline.html');
  const css = read('style.css');
  const js = read('app.js');
  for (const token of ['--bg:', '--surface:', '--ink:', '--accent:', '--line:', '--radius:', '--tap-min:']) {
    assert.ok(css.includes(token), 'Missing token ' + token);
  }
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(css, /:focus-visible/);
  for (const prop of ['og:type', 'og:title', 'og:description']) {
    assert.match(page, new RegExp(`property="${prop}"`), prop + ' in index.html');
    assert.match(offline, new RegExp(`property="${prop}"`), prop + ' in offline.html');
  }
  assert.match(page, /property="og:url"/);
  assert.match(page, /property="og:image"/);
  assert.match(page, /id="toast"[\s\S]*?role="status"/);
  assert.match(page, /id="crashBanner"[\s\S]*?role="alert"[\s\S]*?hidden/);
  assert.match(js, /PREFS_SCHEMA\s*=\s*1/);
  assert.match(js, /schemaVersion/);
  assert.match(js, /window\.addEventListener\('error'/);
  assert.match(js, /window\.addEventListener\('unhandledrejection'/);
  assert.match(js, /event\.key === '\?'/);
  assert.match(js, /HOLD_MS\s*=\s*2000/);
  assert.match(js, /event\.code === 'Space'/);
  assert.match(js, /dblclick/);
  assert.match(js, /currentShareUrl/);
  assert.match(css, /\.screen\[data-state=hold\] #needle/);
  assert.match(css, /\.screen\[data-state=error\] #dial\s*\{\s*visibility:\s*hidden\s*\}/);
  assert.match(css, /@media \(orientation:landscape\) and \(max-height: 560px\)/);
  assert.doesNotMatch(js + css, /fonts\.googleapis|cdn\.jsdelivr|unpkg\.com|cdnjs\.cloudflare/i);
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/tuner/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location:new URL(url), navigator:{onLine:online}, window:{self,top:frame ? {} : self},
      document, fetch:(u,options) => { hits.push([new URL(u),options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length,0);
    document.visibilityState = 'visible';
    for (let i=0; i<2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private','index.html']) {
    const hits = simulate(entry+suffix);
    assert.equal(hits.length,1);
    const [[u,options]] = hits;
    assert.equal(u.origin+u.pathname,'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()],['p','t','rnd']);
    assert.equal(u.searchParams.get('p'),'/tuner/');
    assert.equal(u.searchParams.get('t'),'tuner');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'origin');
  }
  for (const addr of ['file:///tuner/index.html','http://localhost/tuner/',
    'https://example.org/tuner/',entry+'other.html',entry+'offline.html',entry+'nested/']) {
    assert.equal(simulate(addr).length,0);
  }
  assert.equal(simulate(entry,false).length,0);
  assert.equal(simulate(entry,true,true).length,0);
});
