// ==UserScript==
// @name         Bing Minimalist Redesign v4.3 (Rebuild)
// @namespace    http://tampermonkey.net/
// @version      4.3
// @description  重构版 · 修复翻译卡片 · 修复翻页点击 · 深入了解/相关搜索移至右侧 · 深浅色主题持久化
// @author       GaoXinYang
// @match        https://*.bing.com/search*
// @icon         https://www.bing.com/favicon.ico
// @grant        none
// @run-at       document-start
// ==/UserScript==

(function () {
  'use strict';

  /* ================= 配置 ================= */
  const CONFIG = {
    userName: 'GaoXinYang',
    maxWidth: '1180px',
    sidebarWidth: '300px',
  };

  /* ================= 主题变量 ================= */
  const LIGHT = `
    --bg:#f2f5f7; --card:#ffffff; --ink:#15242e; --sub:#64747f; --line:#e2e8ec;
    --teal:#0b7f8e; --teal-ink:#075e6b; --blue:#2f6fad;
    --glow1:rgba(11,127,142,.16); --glow2:rgba(47,111,173,.13); --dotc:rgba(21,36,46,.12);
    --shadow:0 12px 32px rgba(21,36,46,.09); --ring:0 0 0 3px rgba(11,127,142,.22);
  `;
  const DARK = `
    --bg:#0c1216; --card:#141d23; --ink:#e7eef2; --sub:#8ba0ab; --line:#24333d;
    --teal:#41c3d2; --teal-ink:#8fdde8; --blue:#74a9e2;
    --glow1:rgba(65,195,210,.13); --glow2:rgba(116,169,226,.11); --dotc:rgba(231,238,242,.08);
    --shadow:0 14px 36px rgba(0,0,0,.45); --ring:0 0 0 3px rgba(65,195,210,.25);
  `;

  /* ================= 提前注入 ================= */
  try {
    const saved = localStorage.getItem('mb-theme');
    if (saved) document.documentElement.setAttribute('data-theme', saved);
  } catch (e) {}

  const early = document.createElement('style');
  early.textContent = `
    #b_page,#b_header,#b_footer,#b_content,#b_topw,#id_h,#id_n,#bnp_container,
    .bnp_bop,#b_a11y_feedback,#est_switch,#b_skip_to_content{display:none!important}
    html,body{background:#f2f5f7!important}
    :root[data-theme="dark"] body,html{background:#0c1216!important}
    @media (prefers-color-scheme: dark){
      :root:not([data-theme="light"]) body{background:#0c1216!important}
    }
  `;
  (document.head || document.documentElement).appendChild(early);

  /* ================= 主样式 ================= */
  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap');

    :root{
      ${LIGHT}
      --disp:"Space Grotesk","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
      --mono:"IBM Plex Mono",ui-monospace,"SFMono-Regular",Consolas,monospace;
      --body:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",sans-serif;
    }
    :root[data-theme="dark"]{ ${DARK} }
    @media (prefers-color-scheme: dark){ :root:not([data-theme="light"]){ ${DARK} } }

    *,*::before,*::after{ box-sizing:border-box }
    html,body{
      margin:0!important; padding:0!important;
      background:var(--bg)!important; color:var(--ink)!important;
      font-family:var(--body)!important; overflow-x:hidden;
    }
    ::selection{ background:rgba(11,127,142,.28) }

    body::before{
      content:""; position:fixed; inset:0; z-index:0; pointer-events:none;
      background-image:radial-gradient(var(--dotc) 1px, transparent 1px);
      background-size:22px 22px;
      -webkit-mask-image:linear-gradient(#000 55%, transparent);
      mask-image:linear-gradient(#000 55%, transparent);
    }
    body::after{
      content:""; position:fixed; inset:-10%; z-index:0; pointer-events:none;
      background:
        radial-gradient(620px 420px at 10% -6%, var(--glow1), transparent 62%),
        radial-gradient(720px 520px at 96% 104%, var(--glow2), transparent 62%);
      animation:mb-drift 26s ease-in-out infinite alternate;
    }
    @keyframes mb-drift{
      from{ transform:translate3d(-1.5%,-1%,0) scale(1) }
      to{ transform:translate3d(1.5%,1.5%,0) scale(1.05) }
    }

    #mb-app{
      position:relative; z-index:1;
      max-width:${CONFIG.maxWidth}; margin:0 auto;
      padding:44px 28px 90px;
      display:flex; gap:56px;
    }
    #main{ flex:1; min-width:0 }
    #side{
      width:${CONFIG.sidebarWidth}; flex:none;
      position:sticky; top:36px; align-self:flex-start; padding-top:4px;
    }
    @media (max-width: 960px){
      #mb-app{ flex-direction:column-reverse; gap:34px; padding-top:32px }
      #side{ position:static; width:100% }
    }

    .brand{ font-family:var(--disp); font-size:44px; font-weight:700; letter-spacing:-.03em; line-height:1 }
    .brand .dot{
      display:inline-block; width:10px; height:10px; border-radius:50%;
      background:var(--teal); margin-left:6px;
      animation:mb-pulse 2.4s ease-out infinite;
    }
    @keyframes mb-pulse{
      0%,100%{ box-shadow:0 0 0 0 rgba(11,127,142,.45) }
      50%{ box-shadow:0 0 0 9px rgba(11,127,142,0) }
    }
    .hello{ margin-top:10px; font-size:14px; font-weight:500; color:var(--sub) }
    .clockrow{
      display:flex; align-items:center; gap:10px; margin-top:14px;
      font:500 13px var(--mono); color:var(--ink);
    }
    #dateLine{ color:var(--sub); font-size:11px }
    #themeBtn{
      margin-left:auto; width:30px; height:30px; border-radius:9px;
      border:1px solid var(--line); background:var(--card); color:var(--sub);
      cursor:pointer; font-size:13px; transition:.25s;
    }
    #themeBtn:hover{ color:var(--teal-ink); border-color:var(--teal); transform:rotate(15deg) }

    .sbox{ position:relative; margin-top:18px }
    .sbox svg{ position:absolute; left:14px; top:50%; transform:translateY(-50%); width:16px; height:16px; color:var(--sub); pointer-events:none }
    #q{
      width:100%; padding:13px 76px 13px 40px;
      border-radius:12px; border:1px solid var(--line);
      background:var(--card); color:var(--ink);
      font:400 15px var(--body); outline:none;
      transition:border-color .2s, box-shadow .2s;
    }
    #q::placeholder{ color:var(--sub) }
    #q:focus{ border-color:var(--teal); box-shadow:var(--ring) }
    .sbox kbd{ position:absolute; right:12px; top:50%; transform:translateY(-50%); transition:opacity .2s }
    .sbox:focus-within kbd{ opacity:0 }
    #clearBtn{
      position:absolute; right:42px; top:50%; transform:translateY(-50%);
      border:none; background:transparent; color:var(--sub);
      font-size:16px; cursor:pointer; line-height:1; padding:4px;
    }
    #clearBtn:hover{ color:var(--ink) }

    kbd{
      font:500 11px var(--mono); color:var(--sub);
      border:1px solid var(--line); border-bottom-width:2px; border-radius:5px;
      padding:2px 6px; background:var(--card);
    }

    .chips{ display:flex; flex-wrap:wrap; gap:8px; margin-top:16px }
    .chip{
      font:500 12px var(--mono); padding:7px 12px; border-radius:999px;
      border:1px solid var(--line); background:var(--card); color:var(--sub);
      text-decoration:none; transition:.2s;
    }
    .chip:hover{ color:var(--teal-ink); border-color:var(--teal); transform:translateY(-1px); box-shadow:var(--shadow) }

    .legend{ margin-top:22px; display:flex; align-items:center; gap:6px; flex-wrap:wrap; font-size:11px; color:var(--sub) }

    /* ---- 深入了解 / 相关搜索（右侧） ---- */
    #deepZone{ margin-top:26px }
    #deepZone[hidden]{ display:none }
    .deep-hd{
      font:600 11px var(--mono); letter-spacing:.18em; text-transform:uppercase;
      color:var(--teal); margin-bottom:12px;
      display:flex; align-items:center; gap:8px;
    }
    .deep-hd::after{ content:""; height:1px; flex:1; background:var(--line) }
    .deep-group{ margin-bottom:14px }
    .deep-title{
      font:600 12px var(--body); color:var(--ink);
      margin-bottom:6px; padding-left:2px;
      overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
    }
    .deep-links{ display:flex; flex-direction:column; gap:4px }
    .deep-link{
      font:400 12px var(--mono); color:var(--sub); text-decoration:none;
      padding:4px 8px; border-radius:6px; transition:.15s;
      overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
    }
    .deep-link::before{ content:"› "; color:var(--teal) }
    .deep-link:hover{ color:var(--teal-ink); background:var(--card) }

    /* ---- 结果头部 ---- */
    .rhead{ margin-bottom:22px }
    .eyebrow{
      display:flex; align-items:center; gap:12px; margin-bottom:10px;
      font:600 11px var(--mono); letter-spacing:.22em; text-transform:uppercase; color:var(--teal);
    }
    .eyebrow::after{ content:""; height:1px; flex:1; background:linear-gradient(90deg, var(--line), transparent) }
    .query{
      font-family:var(--disp); font-weight:700; letter-spacing:-.01em;
      font-size:clamp(24px, 3.4vw, 34px); line-height:1.25; margin:0 0 8px;
      word-break:break-word;
    }
    .query .qm{ color:var(--teal) }
    .meta{ font:400 12px var(--mono); color:var(--sub) }

    /* ---- AI 摘要卡片 ---- */
    .ai-card{
      position:relative; overflow:hidden;
      background:var(--card); border:1px solid var(--line); border-radius:14px;
      padding:20px 22px; margin-bottom:16px;
      opacity:0; translate:0 12px; transition:opacity .5s ease, translate .5s ease;
    }
    .ai-card.in{ opacity:1; translate:0 }
    .ai-card::before{
      content:""; position:absolute; inset:0 0 auto 0; height:3px;
      background:linear-gradient(90deg, var(--teal), var(--blue));
    }
    .ai-head{ display:flex; align-items:center; gap:10px; margin-bottom:12px; font-weight:700; font-size:14px }
    .ai-badge{
      width:26px; height:26px; border-radius:8px; display:grid; place-items:center;
      color:#fff; font-size:13px;
      background:linear-gradient(135deg, var(--teal), var(--blue));
      animation:mb-spark 4s ease-in-out infinite;
    }
    @keyframes mb-spark{ 0%,100%{ transform:rotate(0) scale(1) } 50%{ transform:rotate(18deg) scale(1.08) } }
    .ai-tag{
      margin-left:auto; font:500 10px/1 var(--mono); letter-spacing:.14em; color:var(--sub);
      border:1px solid var(--line); border-radius:999px; padding:5px 9px;
    }
    #aiBody{ font-size:14.5px; line-height:1.75; color:var(--ink); word-break:break-word }
    #aiBody li.b_ans{ list-style:none; margin:0!important; padding:0!important }
    #aiBody *:not(img):not(svg):not(video):not(canvas){
      background-color:transparent!important; background-image:none!important;
      color:inherit!important; box-shadow:none!important; text-shadow:none!important;
      border-color:var(--line)!important;
    }
    #aiBody a{ color:var(--teal)!important; text-decoration:none!important; border-bottom:1px solid rgba(11,127,142,.4)!important }
    #aiBody h1,#aiBody h2,#aiBody h3{ font-size:16px!important; margin:12px 0 6px!important; font-weight:700!important }
    #aiBody p{ margin:6px 0!important }
    #aiBody strong,#aiBody b{ font-weight:700!important }
    #aiBody button{
      background:transparent!important; border:1px solid var(--line)!important;
      color:var(--teal-ink)!important; border-radius:999px!important;
      padding:6px 14px!important; font-size:12px!important; cursor:pointer; margin-top:8px;
    }

    /* ---- 特殊卡片（翻译 / 词典 / 计算器等） ---- */
    .sp-card{
      position:relative; overflow:hidden;
      background:var(--card); border:1px solid var(--line); border-radius:14px;
      padding:20px 22px; margin-bottom:16px;
      opacity:0; translate:0 12px; transition:opacity .5s ease, translate .5s ease;
    }
    .sp-card.in{ opacity:1; translate:0 }
    .sp-card::before{
      content:""; position:absolute; inset:0 0 auto 0; height:3px;
      background:linear-gradient(90deg, var(--blue), var(--teal));
    }
    .sp-card li.b_ans{ list-style:none!important; margin:0!important; padding:0!important }
    .sp-card *:not(img):not(svg):not(video):not(canvas):not(iframe){
      background-color:transparent!important; background-image:none!important;
      color:var(--ink)!important; box-shadow:none!important; text-shadow:none!important;
      border-color:var(--line)!important; font-family:var(--body)!important;
    }
    .sp-card a{ color:var(--teal)!important; text-decoration:none!important; border-bottom:1px solid rgba(11,127,142,.35)!important }
    .sp-card a:hover{ color:var(--teal-ink)!important }
    .sp-card h1,.sp-card h2,.sp-card h3,.sp-card h4{ font-size:16px!important; margin:10px 0 6px!important; font-weight:700!important }
    .sp-card p{ margin:6px 0!important; line-height:1.7!important }
    .sp-card strong,.sp-card b{ font-weight:700!important; color:var(--teal-ink)!important }
    .sp-card button,.sp-card [role="button"]{
      background:transparent!important; border:1px solid var(--line)!important;
      color:var(--teal-ink)!important; border-radius:999px!important;
      padding:6px 14px!important; font-size:12px!important; cursor:pointer; margin-top:6px;
    }
    .sp-card select,.sp-card input[type="text"]{
      background:var(--card)!important; color:var(--ink)!important;
      border:1px solid var(--line)!important; border-radius:8px!important;
      padding:6px 10px!important; font-size:13px!important; outline:none;
    }
    .sp-card table{ width:100%!important; border-collapse:collapse!important }
    .sp-card td,.sp-card th{ padding:6px 10px!important; border:1px solid var(--line)!important; font-size:13px!important }
    .sp-card img{ max-width:100%!important; border-radius:8px!important }
    .sp-card ul,.sp-card ol{ padding-left:1.4em!important; margin:6px 0!important }
    .sp-card li{ margin:3px 0!important; line-height:1.65!important }

    /* ---- 结果卡片 ---- */
    .rlist{ display:flex; flex-direction:column; gap:14px }
    .rc{
      position:relative; background:var(--card);
      border:1px solid var(--line); border-radius:14px;
      padding:16px 20px 18px 22px;
      opacity:0; transform:translateY(16px);
      transition:
        opacity .55s ease var(--d,0s),
        transform .55s cubic-bezier(.22,.9,.3,1) var(--d,0s),
        box-shadow .25s ease, border-color .25s ease;
    }
    .rc.in{ opacity:1; transform:none }
    .rc.in.settled{ transition:opacity .3s ease, transform .22s ease, box-shadow .25s ease, border-color .25s ease }
    .rc::before{
      content:""; position:absolute; left:0; top:14px; bottom:14px; width:3px;
      border-radius:3px; background:var(--teal);
      transform:scaleY(0); transform-origin:top; transition:transform .3s ease;
    }
    .rc:hover{ box-shadow:var(--shadow); border-color:var(--teal); transform:translateY(-2px) }
    .rc:hover::before{ transform:scaleY(1) }

    .rc-top{ display:flex; align-items:center; gap:8px; margin-bottom:8px }
    .rc-idx{ font:500 11px var(--mono); color:var(--sub); opacity:.65 }
    .rc-fav{ width:18px; height:18px; border-radius:5px; border:1px solid var(--line); object-fit:cover }
    .rc-host{
      font:400 12px var(--mono); color:var(--sub);
      overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
    }
    .rc-copy{
      margin-left:auto; position:relative; z-index:2; opacity:0; cursor:pointer;
      border:1px solid var(--line); background:transparent; color:var(--sub);
      font:500 11px var(--mono); border-radius:7px; padding:4px 9px; transition:.2s;
    }
    .rc:hover .rc-copy{ opacity:1 }
    .rc-copy:hover{ color:var(--teal-ink); border-color:var(--teal) }
    .rc-copy.ok{ color:#2e9e6b; border-color:#2e9e6b; opacity:1 }

    .rc-title{ font-size:17px; font-weight:650; line-height:1.45; margin:0 0 6px }
    .rc-title a{ color:var(--ink); text-decoration:none }
    .rc-title a::after{ content:""; position:absolute; inset:0; border-radius:14px }
    .rc:hover .rc-title a{ color:var(--teal-ink) }

    .rc-snip{
      margin:0; font-size:13.5px; line-height:1.7; color:var(--sub);
      display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden;
    }
    .rc-snip strong,.rc-snip b{ color:var(--teal-ink); font-weight:600 }

    /* ---- 翻页 ---- */
    .pager{ display:flex; align-items:center; justify-content:center; gap:8px; flex-wrap:wrap; margin:30px 0 8px }
    .pg{
      min-width:38px; height:38px; padding:0 12px;
      display:inline-flex; align-items:center; justify-content:center;
      border-radius:10px; border:1px solid var(--line); background:var(--card);
      color:var(--sub); font:500 13px var(--mono); text-decoration:none; cursor:pointer;
      transition:.2s;
    }
    .pg:hover{ border-color:var(--teal); color:var(--teal-ink); transform:translateY(-2px); box-shadow:var(--shadow) }
    .pg.cur{ background:var(--teal); border-color:var(--teal); color:#fff; cursor:default }
    .pg.cur:hover{ transform:none; box-shadow:none; color:#fff }
    .pg.off{ opacity:.35; pointer-events:none }
    .pg-info{ font:400 12px var(--mono); color:var(--sub); margin:0 6px }

    .empty{ text-align:center; padding:64px 20px; border:1px dashed var(--line); border-radius:14px; color:var(--sub) }
    .empty-ico{ font-size:34px; margin-bottom:12px; opacity:.6 }
    .empty-t{ font-size:16px; font-weight:600; color:var(--ink); margin-bottom:6px }
    .empty-s{ font-size:13px }

    #toTop{
      position:fixed; right:26px; bottom:26px; z-index:50;
      width:44px; height:44px; border-radius:12px;
      border:1px solid var(--line); background:var(--card); color:var(--sub);
      box-shadow:var(--shadow); cursor:pointer; font-size:16px;
      opacity:0; transform:translateY(8px); pointer-events:none; transition:.25s;
    }
    #toTop.show{ opacity:1; transform:none; pointer-events:auto }
    #toTop:hover{ color:var(--teal-ink); border-color:var(--teal); transform:translateY(-2px) }

    ::-webkit-scrollbar{ width:9px }
    ::-webkit-scrollbar-track{ background:transparent }
    ::-webkit-scrollbar-thumb{ background:rgba(128,128,128,.3); border-radius:5px }
    ::-webkit-scrollbar-thumb:hover{ background:rgba(128,128,128,.5) }

    @media (prefers-reduced-motion: reduce){
      *,*::before,*::after{ animation:none!important; transition:none!important }
      .rc,.ai-card,.sp-card{ opacity:1!important; transform:none!important; translate:none!important }
    }
  `;

  /* ================= 工具 ================= */
  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const escapeHTML = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function cleanHTML(html) {
    const t = document.createElement('div');
    t.innerHTML = html;
    $$('script, style, iframe, noscript', t).forEach(n => n.remove());
    (function walk(node) {
      Array.from(node.children).forEach(el => {
        walk(el);
        if (!['STRONG','B','EM','BR'].includes(el.tagName)) el.replaceWith(...el.childNodes);
        else Array.from(el.attributes).forEach(at => el.removeAttribute(at.name));
      });
    })(t);
    return t.innerHTML;
  }

  function copyText(text, btn) {
    const done = () => {
      btn.textContent = '✓ 已复制'; btn.classList.add('ok');
      setTimeout(() => { btn.textContent = '复制链接'; btn.classList.remove('ok'); }, 1400);
    };
    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      ta.remove();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => { fallback(); done(); });
    } else { fallback(); done(); }
  }

  const currentQuery = () => new URLSearchParams(location.search).get('q') || '';

  /* ================= 状态 ================= */
  const S = { rendered: 0, aiMoved: false, pagSig: '', prev: null, next: null, emptyTimer: null };

  /* ================= 骨架 ================= */
  function buildShell() {
    const app = document.createElement('div');
    app.id = 'mb-app';
    app.innerHTML = `
      <main id="main">
        <header class="rhead">
          <div class="eyebrow">Search · 搜索结果</div>
          <h1 class="query"><span class="qm">「</span><span id="qEcho"></span><span class="qm">」</span></h1>
          <div class="meta" id="metaLine">正在读取结果…</div>
        </header>
        <section id="aiCard" class="ai-card" hidden>
          <div class="ai-head">
            <span class="ai-badge">✦</span><span>AI 摘要</span>
            <span class="ai-tag">BING GENERATED</span>
          </div>
          <div id="aiBody"></div>
        </section>
        <div id="specialZone"></div>
        <section id="list" class="rlist"></section>
        <div id="empty" class="empty" hidden></div>
        <nav id="pager" class="pager" aria-label="翻页"></nav>
      </main>
      <aside id="side">
        <div class="brand">Bing<span class="dot"></span></div>
        <div class="hello" id="greet"></div>
        <div class="clockrow">
          <span id="clock">--:--:--</span><span id="dateLine"></span>
          <button id="themeBtn" title="切换深浅色" type="button">☾</button>
        </div>
        <div class="sbox">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.5" y2="16.5"/>
          </svg>
          <input id="q" type="text" autocomplete="off" spellcheck="false" placeholder="搜索网页…" />
          <button id="clearBtn" type="button" title="清空" hidden>×</button>
          <kbd>/</kbd>
        </div>
        <nav class="chips" id="chips"></nav>
        <div class="legend">
          <kbd>←</kbd><kbd>→</kbd><span>翻页</span>
          <kbd>/</kbd><span>搜索</span>
          <kbd>Esc</kbd><span>退出输入</span>
        </div>
        <div id="deepZone" hidden>
          <div class="deep-hd">深入了解</div>
        </div>
      </aside>`;
    document.body.appendChild(app);

    const toTop = document.createElement('button');
    toTop.id = 'toTop'; toTop.type = 'button'; toTop.title = '返回顶部'; toTop.textContent = '↑';
    document.body.appendChild(toTop);
  }

  /* ================= AI 摘要 ================= */
  function findAI() {
    const root = $('#b_results');
    if (!root) return null;
    const sels = ['[data-tag="AIOverview"]', '.ai_overview', '#ai_overview_container',
                  '[id*="aiOverview" i]', '.aico_container'];
    for (const s of sels) {
      const n = root.querySelector(s);
      if (n) return n.closest('li.b_ans') || n;
    }
    for (const li of $$('#b_results > li')) {
      if (li.classList.contains('b_algo')) break;
      if (!li.classList.contains('b_ans') || li.innerHTML.length < 300) continue;
      if (li.querySelector(
        '[data-tag*="AI" i],[class*="aiOverview" i],[class*="ai_overview" i],' +
        '.aico_container,[class*="aico" i],[class*="copilot" i],[id*="aiOverview" i]'
      )) return li;
    }
    return null;
  }

  function renderAI() {
    if (S.aiMoved) return;
    const node = findAI();
    if (!node) return;
    $('#aiBody').appendChild(node);
    const card = $('#aiCard');
    card.hidden = false;
    requestAnimationFrame(() => card.classList.add('in'));
    S.aiMoved = true;
  }

  /* ================= ★ 相关搜索 / 深入了解（b_rs）→ 右侧 ================= */
  function renderRelated() {
    const root = $('#b_results');
    if (!root) return;

    $$('#b_results > li.b_ans').forEach(li => {
      if (li.dataset.mbMoved) return;
      // 只处理"相关搜索 / 深入了解"卡片（#inline_rs 与 #brsv3 为同一内容的两份）
      if (!li.querySelector('#brsv3, #inline_rs, .b_rs .b_suggestionText, li.rslist')) return;

      li.dataset.mbMoved = '1';   // 标记后 renderSpecialCards 不再搬入主列

      const h2 = li.querySelector('.b_rs h2, #brsv3 h2');
      let title = h2 ? h2.textContent.replace(/\s+/g, ' ').trim() : '';
      title = title.replace(/^深入了解\s*/, '');
      if (!title) title = '相关搜索';

      // 提取建议链接，按 q 参数去重（两份容器的 FORM 参数不同但 q 相同）
      const seen = new Set();
      const links = [];
      $$('a', li).forEach(a => {
        const t = (a.querySelector('.b_suggestionText') || a).textContent.replace(/\s+/g, ' ').trim();
        if (!t || !a.href || /^javascript/i.test(a.href)) return;
        let key = a.href;
        try { key = new URL(a.href).searchParams.get('q') || a.href; } catch (e) {}
        if (seen.has(key)) return;
        seen.add(key);
        links.push({ href: a.href, text: t.slice(0, 40) });
      });
      if (!links.length) return;

      const zone = $('#deepZone');
      const g = document.createElement('div');
      g.className = 'deep-group';
      g.innerHTML =
        `<div class="deep-title">${escapeHTML(title.slice(0, 32))}</div>` +
        `<div class="deep-links">${links.slice(0, 8).map(d =>
          `<a class="deep-link" href="${d.href}" target="_blank" rel="noopener">${escapeHTML(d.text)}</a>`
        ).join('')}</div>`;
      zone.appendChild(g);
      zone.hidden = false;
    });
  }

  /* ================= 特殊卡片（翻译 / 词典 / 计算器等） ================= */
  function renderSpecialCards() {
    const root = $('#b_results');
    if (!root) return;
    const zone = $('#specialZone');

    $$('#b_results > li.b_ans, #b_results > li[data-tag]').forEach(li => {
      if (li.dataset.mbMoved) return;
      if (S.aiMoved && $('#aiBody') && $('#aiBody').contains(li)) return;
      const aiNode = S.aiMoved ? null : findAI();
      if (aiNode && (li === aiNode || li.contains(aiNode) || aiNode.contains(li))) return;
      if (li.innerHTML.trim().length < 30) return;

      li.dataset.mbMoved = '1';
      li.removeAttribute('style');
      $$('[style]', li).forEach(el => el.removeAttribute('style'));

      const w = document.createElement('div');
      w.className = 'sp-card';
      w.appendChild(li);
      zone.appendChild(w);
      requestAnimationFrame(() => w.classList.add('in'));
    });
  }

  /* ================= 结果卡片 ================= */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -6% 0px' });

  function buildCard(algo, idx) {
    const a = algo.querySelector('h2 a');
    if (!a) return null;
    const href = a.href;
    const title = a.textContent.trim();
    if (!title) return null;

    const citeEl = algo.querySelector('cite, .b_attribution cite, .tptt');
    let host = citeEl ? citeEl.textContent.trim() : '';
    try { host = host || new URL(href).hostname.replace(/^www\./, ''); } catch (e) {}

    const snipEl = algo.querySelector('.b_caption p, .b_snippet, .b_paractl p, p');
    const snipHTML = snipEl ? cleanHTML(snipEl.innerHTML) : '';

    let fav = (algo.querySelector('.wr_fav img') || {}).src || '';
    if (!fav) { try { fav = 'https://www.google.com/s2/favicons?domain=' + new URL(href).hostname + '&sz=32'; } catch (e) {} }

    const deeps = $$('.b_deep li a, .b_vlist a', algo)
      .filter(x => x.href && x.href !== href).slice(0, 4)
      .map(d => ({ href: d.href, text: d.textContent.trim().slice(0, 28) }));

    const el = document.createElement('article');
    el.className = 'rc';
    el.style.setProperty('--d', Math.min(idx * 45, 320) + 'ms');
    el.innerHTML = `
      <div class="rc-top">
        <span class="rc-idx">${String(idx + 1).padStart(2, '0')}</span>
        ${fav ? `<img class="rc-fav" src="${fav}" alt="" loading="lazy" onerror="this.style.display='none'">` : ''}
        <span class="rc-host">${escapeHTML(host)}</span>
        <button class="rc-copy" type="button">复制链接</button>
      </div>
      <h3 class="rc-title"><a href="${href}">${escapeHTML(title)}</a></h3>
      ${snipHTML ? `<p class="rc-snip">${snipHTML}</p>` : ''}`;

    el.querySelector('.rc-copy').addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      copyText(href, e.currentTarget);
    });
    el.addEventListener('transitionend', function h(ev) {
      if (ev.propertyName === 'transform' && el.classList.contains('in')) {
        el.classList.add('settled');
        el.removeEventListener('transitionend', h);
      }
    });
    return { el, deeps, title };
  }

  function renderNew() {
    const algos = $$('#b_results li.b_algo').filter(li => !li.classList.contains('b_ad'));
    if (algos.length <= S.rendered) return;
    const list = $('#list');
    const deepZone = $('#deepZone');

    for (let i = S.rendered; i < algos.length; i++) {
      const r = buildCard(algos[i], i);
      if (!r) continue;
      list.appendChild(r.el);
      io.observe(r.el);

      if (r.deeps.length) {
        const g = document.createElement('div');
        g.className = 'deep-group';
        g.innerHTML =
          `<div class="deep-title">${escapeHTML(r.title.slice(0, 32))}</div>` +
          `<div class="deep-links">${r.deeps.map(d =>
            `<a class="deep-link" href="${d.href}">${escapeHTML(d.text)}</a>`
          ).join('')}</div>`;
        deepZone.appendChild(g);
      }
    }
    S.rendered = algos.length;
    deepZone.hidden = deepZone.querySelectorAll('.deep-group').length === 0;
  }

  /* ================= 翻页 ================= */
  function renderPager() {
    const src = $('#b_results .b_pag') || $('.b_pag');
    const pager = $('#pager');
    if (!src) { pager.hidden = true; S.prev = S.next = null; return; }

    const sig = src.innerHTML.length + ':' + S.rendered;
    if (sig === S.pagSig) return;
    S.pagSig = sig;
    pager.hidden = false;
    pager.innerHTML = '';

    const prevA = src.querySelector('a.sb_pagP, a.sb_pagP_bp, a[aria-label*="上一" i], a[aria-label*="prev" i]');
    const nextA = src.querySelector('a.sb_pagN, a.sb_pagN_bp, a[aria-label*="下一" i], a[aria-label*="next" i]')

               || $$('a', src).find(a => /下一|next/i.test((a.getAttribute('aria-label') || '') + ' ' + a.textContent));
    S.prev = prevA ? prevA.href : null;
    S.next = nextA ? nextA.href : null;

    const mk = (txt, href, cls, label) => {
      const b = document.createElement(href ? 'a' : 'span');
      if (href) {
        b.href = href;
        b.addEventListener('click', e => {
          e.preventDefault();
          e.stopImmediatePropagation();
          location.href = href;
        }, true);
      }
      b.className = 'pg' + (cls ? ' ' + cls : '');
      b.textContent = txt;
      if (label) b.setAttribute('aria-label', label);
      return b;
    };

    pager.appendChild(mk('‹ 上一页', S.prev, S.prev ? '' : 'off', '上一页'));
    $$('a, span', src).forEach(el => {
      const t = el.textContent.trim();
      if (!/^\d+$/.test(t)) return;
      if (el.tagName === 'SPAN' || el.classList.contains('sb_pagS'))
        pager.appendChild(mk(t, null, 'cur', '第' + t + '页'));
      else
        pager.appendChild(mk(t, el.href, '', '第' + t + '页'));
    });
    pager.appendChild(mk('下一页 ›', S.next, S.next ? '' : 'off', '下一页'));

    const cur = src.querySelector('.sb_pagS');
    if (cur) {
      const info = document.createElement('span');
      info.className = 'pg-info';
      info.textContent = '第 ' + cur.textContent.trim() + ' 页';
      pager.appendChild(info);
    }
  }

  function renderMeta() {
    const stats = $('#b_tween .b_stats') || $('.b_stats');
    const cur = $('.b_pag .sb_pagS');
    const parts = [];
    if (stats) parts.push(stats.textContent.trim().replace(/\s+/g, ' '));
    if (cur) parts.push('第 ' + cur.textContent.trim() + ' 页');
    $('#metaLine').textContent = parts.length ? parts.join(' · ') : '搜索结果';
  }

  function checkEmpty() {
    const empty = $('#empty');
    const no = $('#b_results .b_no, #b_results .b_noAns');
    if (no) {
      empty.innerHTML = `<div class="empty-ico">∅</div><div class="empty-t">未找到相关结果</div>
        <div class="empty-s">${escapeHTML(no.textContent.trim().slice(0, 120)) || '试试更换关键词'}</div>`;
      empty.hidden = false;
      return;
    }
    const hasSpecial = $('#specialZone .sp-card');
    if (S.rendered === 0 && !S.aiMoved && !hasSpecial && !S.emptyTimer) {
      S.emptyTimer = setTimeout(() => {
        if (S.rendered === 0 && !S.aiMoved && !$('#specialZone .sp-card')) {
          empty.innerHTML = `<div class="empty-ico">∅</div><div class="empty-t">未找到相关结果</div>
            <div class="empty-s">试试更换关键词，或稍后再试</div>`;
          empty.hidden = false;
        }
      }, 2200);
    }
  }

  function renderAll() {
    renderAI();
    renderRelated();      // ★ 相关搜索 → 右侧（须在特殊卡片之前）
    renderSpecialCards();
    renderNew();
    renderPager();
    renderMeta();
    checkEmpty();
  }

  /* ================= 交互 ================= */
  function goSearch(val) {
    const old = new URLSearchParams(location.search);
    const sp = new URLSearchParams();
    ['ensearch', 'setlang', 'cc'].forEach(k => { if (old.get(k)) sp.set(k, old.get(k)); });
    sp.set('q', val);
    location.href = location.origin + '/search?' + sp.toString();
  }

  function wireSearch() {
    const input = $('#q'), clear = $('#clearBtn');
    const q = currentQuery();
    input.value = q;
    $('#qEcho').textContent = q;
    clear.hidden = !q;
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { const v = input.value.trim(); if (v && v !== q) goSearch(v); }
    });
    input.addEventListener('input', () => { clear.hidden = !input.value; });
    clear.addEventListener('click', () => { input.value = ''; clear.hidden = true; input.focus(); });
  }

  function wireChips() {
    const enc = encodeURIComponent(currentQuery());
    const items = [
      ['图片', location.origin + '/images/search?q=' + enc],
      ['视频', location.origin + '/videos/search?q=' + enc],
      ['地图', 'https://www.bing.com/maps?q=' + enc],
      ['资讯', location.origin + '/news/search?q=' + enc],
      ['翻译', 'https://www.bing.com/translator'],
    ];
    $('#chips').innerHTML = items.map(([t, u]) => `<a class="chip" href="${u}">${t}</a>`).join('');
  }

  function wireClock() {
    const h = new Date().getHours();
    const g = h < 5 ? '夜深了' : h < 11 ? '早上好' : h < 13 ? '中午好' : h < 18 ? '下午好' : '晚上好';
    $('#greet').textContent = `${g}，${CONFIG.userName}`;
    const tick = () => {
      const d = new Date();
      $('#clock').textContent = d.toLocaleTimeString('zh-CN', { hour12: false });
      $('#dateLine').textContent = `${d.getMonth() + 1}月${d.getDate()}日 · 周${'日一二三四五六'[d.getDay()]}`;
    };
    tick(); setInterval(tick, 1000);
  }

  function wireTheme() {
    const btn = $('#themeBtn');
    const current = () => {
      const attr = document.documentElement.getAttribute('data-theme');
      if (attr === 'dark' || attr === 'light') return attr;
      return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    };
    const paint = () => { btn.textContent = current() === 'dark' ? '☀' : '☾'; };
    btn.addEventListener('click', () => {
      const next = current() === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('mb-theme', next); } catch (e) {}
      paint();
    });
    paint();
  }

  function wireKeys() {
    document.addEventListener('keydown', e => {
      const el = document.activeElement;
      const typing = el && /INPUT|TEXTAREA|SELECT/.test(el.tagName);
      if (e.key === '/' && !typing) { e.preventDefault(); $('#q').focus(); $('#q').select(); }
      else if (e.key === 'Escape' && typing) { el.blur(); }
      else if (!typing && e.key === 'ArrowLeft' && S.prev) { location.href = S.prev; }
      else if (!typing && e.key === 'ArrowRight' && S.next) { location.href = S.next; }
    });
  }

  function wireTop() {
    const btn = $('#toTop');
    addEventListener('scroll', () => btn.classList.toggle('show', scrollY > 480), { passive: true });
    btn.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
  }

  /* ================= 监听异步内容 ================= */
  function attachObserver() {
    const root = $('#b_results');
    if (!root) return false;
    const mo = new MutationObserver(() => {
      clearTimeout(mo._t);
      mo._t = setTimeout(renderAll, 300);
    });
    mo.observe(root, { childList: true, subtree: true });
    return true;
  }

  /* ================= 启动 ================= */
  function boot() {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    buildShell();
    wireSearch();
    wireChips();
    wireClock();
    wireTheme();
    wireKeys();
    wireTop();
    renderAll();

    if (!attachObserver()) {
      let tries = 0;
      const wait = setInterval(() => {
        if (attachObserver() || ++tries > 12) { clearInterval(wait); renderAll(); }
      }, 400);
    }
  }

  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot);
  else boot();
})();