// ==UserScript==
// @name         Bing Minimalist Redesign v5.2 (Optimized)
// @namespace    http://tampermonkey.net/
// @version      5.2.0
// @description  重构版 · 修复翻译卡片BUG · 图片/视频可折叠 · 智能防抖加载
// @author       GaoXinYang (Optimized by AI)
// @match        https://*.bing.com/search*
// @icon         https://www.bing.com/favicon.ico
// @grant        none
// @run-at       document-start
// ==/UserScript==

(function () {
  'use strict';

  /* ================= 1. 配置与常量 ================= */
  const CONFIG = {
    userName: 'GaoXinYang',
    maxWidth: '1180px',
    sidebarWidth: '300px',
    debounceTime: 350, // 防抖延迟 ms
  };

  /* ================= 2. 主题变量 ================= */
  const THEMES = {
    light: `
      --bg:#f2f5f7; --card:#ffffff; --ink:#15242e; --sub:#64747f; --line:#e2e8ec;
      --teal:#0b7f8e; --teal-ink:#075e6b; --blue:#2f6fad;
      --glow1:rgba(11,127,142,.10); --glowA:rgba(11,127,142,.20); --glowB:rgba(47,111,173,.16);
      --dotc:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='22'%3E%3Ccircle cx='1.2' cy='1.2' r='1.2' fill='%2315242e' fill-opacity='0.10'/%3E%3C/svg%3E");
      --shadow:0 12px 32px rgba(21,36,46,.09); --ring:0 0 0 3px rgba(11,127,142,.22);
      --amber:#c47f17; --violet:#7c5cbf; --rose:#c0506f; --green:#2e9e6b;
    `,
    dark: `
      --bg:#0c1216; --card:#141d23; --ink:#e7eef2; --sub:#8ba0ab; --line:#24333d;
      --teal:#41c3d2; --teal-ink:#8fdde8; --blue:#74a9e2;
      --glow1:rgba(65,195,210,.12); --glowA:rgba(65,195,210,.14); --glowB:rgba(116,169,226,.12);
      --dotc:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='22'%3E%3Ccircle cx='1.2' cy='1.2' r='1.2' fill='%23e7eef2' fill-opacity='0.07'/%3E%3C/svg%3E");
      --shadow:0 14px 36px rgba(0,0,0,.45); --ring:0 0 0 3px rgba(65,195,210,.25);
      --amber:#e8a83e; --violet:#a98ae0; --rose:#e07a96; --green:#4ecb8d;
    `
  };

  /* ================= 3. 早期注入 (FOUC 预防) ================= */
  try {
    const savedTheme = localStorage.getItem('mb-theme');
    if (savedTheme) document.documentElement.setAttribute('data-theme', savedTheme);

    const earlyStyle = document.createElement('style');
    earlyStyle.textContent = `
      #b_page,#b_header,#b_footer,#b_content,#b_topw,#id_h,#id_n,#bnp_container,
      .bnp_bop,#b_a11y_feedback,#est_switch,#b_skip_to_content{display:none!important}
      html,body{background:var(--bg, #f2f5f7)!important}
      :root[data-theme="dark"] body,html{background:#0c1216!important}
      @media (prefers-color-scheme: dark){ :root:not([data-theme="light"]) body{background:#0c1216!important} }
    `;
    (document.head || document.documentElement).appendChild(earlyStyle);
  } catch (e) { console.warn('[MB] Early injection failed', e); }

  /* ================= 4. 主样式表 ================= */
  const MAIN_CSS = `
    @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap');

    :root{
      ${THEMES.light}
      --disp:"Space Grotesk","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
      --mono:"IBM Plex Mono",ui-monospace,"SFMono-Regular",Consolas,monospace;
      --body:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",sans-serif;
    }
    :root[data-theme="dark"]{ ${THEMES.dark} }
    @media (prefers-color-scheme: dark){ :root:not([data-theme="light"]){ ${THEMES.dark} } }

    *,*::before,*::after{ box-sizing:border-box }
    html,body{
      margin:0!important; padding:0!important;
      background:var(--bg)!important; color:var(--ink)!important;
      font-family:var(--body)!important; overflow-x:hidden;
    }
    ::selection{ background:rgba(11,127,142,.28) }

    /* 背景纹理与光晕 */
    body::before{
      content:""; position:fixed; inset:0; z-index:0; pointer-events:none;
      background-image:var(--dotc); background-size:22px 22px;
    }
    body::after{
      content:""; position:fixed; z-index:0; pointer-events:none;
      width:620px; height:420px; left:-6%; top:-8%;
      border-radius:50%; background:var(--glowA);
      box-shadow:100vw 92vh 0 60px var(--glowB);
      filter:blur(90px); animation:mb-drift 26s ease-in-out infinite alternate;
    }
    @keyframes mb-drift{
      from{ transform:translate3d(-1.5%,-1%,0) scale(1) }
      to{ transform:translate3d(1.5%,1.5%,0) scale(1.06) }
    }

    /* 布局核心 */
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

    /* 侧边栏组件 */
    .brand{ font-family:var(--disp); font-size:44px; font-weight:700; letter-spacing:-.03em; line-height:1 }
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

    /* 右侧深入搜索 */
    #deepZone{ margin-top:26px }
    #deepZone[hidden]{ display:none }
    .deep-hd{
      font:600 11px var(--mono); letter-spacing:.18em; text-transform:uppercase;
      color:var(--teal); margin-bottom:12px; display:flex; align-items:center; gap:8px;
    }
    .deep-hd::after{ content:""; height:1px; flex:1; background:var(--line) }
    .deep-group{ margin-bottom:14px }
    .deep-title{
      font:600 12px var(--body); color:var(--ink); margin-bottom:6px; padding-left:2px;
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

    /* 结果头部 */
    .rhead{ margin-bottom:22px }
    .eyebrow{
      display:flex; align-items:center; gap:12px; margin-bottom:10px;
      font:600 11px var(--mono); letter-spacing:.22em; text-transform:uppercase; color:var(--teal);
    }
    .eyebrow::after{ content:""; height:1px; flex:1; background:var(--line); opacity:.7 }
    .query{
      font-family:var(--disp); font-weight:700; letter-spacing:-.01em;
      font-size:clamp(24px, 3.4vw, 34px); line-height:1.25; margin:0 0 8px; word-break:break-word;
    }
    .query .qm{ color:var(--teal) }
    .meta{ font:400 12px var(--mono); color:var(--sub) }

    /* AI 摘要 */
    .ai-card{
      position:relative; overflow:hidden;
      background:var(--card); border:1px solid var(--line); border-radius:14px;
      padding:20px 22px; margin-bottom:16px;
      opacity:0; translate:0 12px; transition:opacity .5s ease, translate .5s ease;
    }
    .ai-card.in{ opacity:1; translate:0 }
    .ai-card::before{ content:""; position:absolute; inset:0 0 auto 0; height:3px; background:var(--teal); }
    .ai-head{ display:flex; align-items:center; gap:10px; margin-bottom:12px; font-weight:700; font-size:14px }
    .ai-badge{
      width:26px; height:26px; border-radius:8px; display:grid; place-items:center;
      color:#fff; font-size:13px; background:var(--teal); animation:mb-spark 4s ease-in-out infinite;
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

    /* 特殊卡片通用 */
    .sp-card{
      position:relative; overflow:hidden;
      background:var(--card); border:1px solid var(--line); border-radius:14px;
      padding:20px 22px; margin-bottom:16px;
      opacity:0; translate:0 12px; transition:opacity .5s ease, translate .5s ease;
    }
    .sp-card.in{ opacity:1; translate:0 }
    .sp-card li.b_ans{ list-style:none!important; margin:0!important; padding:0!important }
    .sp-card::before{ content:""; position:absolute; inset:0 0 auto 0; height:3px; background:var(--blue); }

    /* 卡片颜色映射 */
    .sp-card[data-kind="translate"]::before{ background:var(--violet) }
    .sp-card[data-kind="dictionary"]::before{ background:var(--amber) }
    .sp-card[data-kind="calculator"]::before{ background:var(--green) }
    .sp-card[data-kind="knowledge"]::before{ background:var(--rose) }
    .sp-card[data-kind="video"]::before, .sp-card[data-kind="image"]::before{ background:var(--rose) }
    .sp-card[data-kind="news"]::before{ background:var(--blue) }
    .sp-card[data-kind="weather"]::before, .sp-card[data-kind="map"]::before{ background:var(--teal) }
    .sp-card[data-kind="sports"]::before{ background:var(--green) }
    .sp-card[data-kind="finance"]::before{ background:var(--amber) }

    .sp-tag{
      display:flex; align-items:center; gap:10px; margin-bottom:12px;
      font:600 10px var(--mono); letter-spacing:.2em; text-transform:uppercase;
    }
    .sp-tag::after{ content:""; height:1px; flex:1; background:var(--line) }
    .sp-tag .sp-ico{ font-size:13px; line-height:1 }

    /* 标签颜色 */
    .sp-card[data-kind="news"] .sp-tag{ color:var(--blue) }
    .sp-card[data-kind="weather"] .sp-tag, .sp-card[data-kind="map"] .sp-tag{ color:var(--teal) }
    .sp-card[data-kind="sports"] .sp-tag{ color:var(--green) }
    .sp-card[data-kind="finance"] .sp-tag{ color:var(--amber) }
    .sp-card[data-kind="translate"] .sp-tag{ color:var(--violet) }
    .sp-card[data-kind="dictionary"] .sp-tag{ color:var(--amber) }
    .sp-card[data-kind="calculator"] .sp-tag{ color:var(--green) }
    .sp-card[data-kind="knowledge"] .sp-tag{ color:var(--rose) }
    .sp-card[data-kind="video"] .sp-tag, .sp-card[data-kind="image"] .sp-tag{ color:var(--rose) }

    /* 标准化重置 */
    .sp-card.sp-tool *:not(img):not(svg):not(video):not(canvas):not(iframe):not(select):not(input):not(textarea):not(button),
    .sp-card.sp-std *:not(img):not(svg):not(video):not(canvas):not(iframe){
      background-color:transparent!important; background-image:none!important;
      color:var(--ink)!important; box-shadow:none!important; text-shadow:none!important;
      border-color:var(--line)!important; font-family:var(--body)!important;
    }
    .sp-card.sp-tool a, .sp-card.sp-std a{ color:var(--teal)!important; text-decoration:none!important; border-bottom:1px solid rgba(11,127,142,.35)!important }
    .sp-card.sp-tool a:hover, .sp-card.sp-std a:hover{ color:var(--teal-ink)!important }
    .sp-card.sp-tool h1,.sp-card.sp-tool h2,.sp-card.sp-tool h3,.sp-card.sp-tool h4,
    .sp-card.sp-std h1,.sp-card.sp-std h2,.sp-card.sp-std h3,.sp-card.sp-std h4{
      font-size:16px!important; margin:10px 0 6px!important; font-weight:700!important;
    }
    .sp-card.sp-tool p, .sp-card.sp-std p{ margin:6px 0!important; line-height:1.7!important }
    .sp-card.sp-tool strong,.sp-card.sp-tool b, .sp-card.sp-std strong,.sp-card.sp-std b{ font-weight:700!important; color:var(--teal-ink)!important }
    .sp-card.sp-tool table, .sp-card.sp-std table{ width:100%!important; border-collapse:collapse!important }
    .sp-card.sp-tool td,.sp-card.sp-tool th, .sp-card.sp-std td,.sp-card.sp-std th{ padding:6px 10px!important; border:1px solid var(--line)!important; font-size:13px!important }
    .sp-card.sp-tool img, .sp-card.sp-std img{ max-width:100%!important; border-radius:8px!important }
    .sp-card.sp-tool ul,.sp-card.sp-tool ol, .sp-card.sp-std ul,.sp-card.sp-std ol{ padding-left:1.4em!important; margin:6px 0!important }
    .sp-card.sp-tool li, .sp-card.sp-std li{ margin:3px 0!important; line-height:1.65!important }

    /* Tool 模式交互元素 */
    .sp-card.sp-tool select, .sp-card.sp-tool input[type="text"], .sp-card.sp-tool textarea{
      background:var(--card)!important; color:var(--ink)!important;
      border:1px solid var(--line)!important; border-radius:8px!important;
      padding:8px 12px!important; font-size:14px!important; font-family:var(--body)!important;
      outline:none; transition:border-color .2s, box-shadow .2s; max-width:100%!important;
    }
    .sp-card.sp-tool select:focus, .sp-card.sp-tool input[type="text"]:focus, .sp-card.sp-tool textarea:focus{
      border-color:var(--teal)!important; box-shadow:var(--ring)!important;
    }
    .sp-card.sp-tool textarea{ min-height:80px; resize:vertical; line-height:1.6!important }
    .sp-card.sp-tool button:not(.sp-toggle){
      background:var(--card)!important; border:1px solid var(--line)!important;
      color:var(--teal-ink)!important; border-radius:999px!important;
      padding:7px 16px!important; font-size:13px!important; font-family:var(--body)!important;
      cursor:pointer; transition:.2s; margin-top:6px;
    }
    .sp-card.sp-tool button:not(.sp-toggle):hover{ border-color:var(--teal)!important; background:var(--glow1)!important; }
    .sp-card.sp-tool .tr_c, .sp-card.sp-tool .b_tr{ display:flex; flex-wrap:wrap; gap:12px }
    .sp-card.sp-tool .tr_c > div, .sp-card.sp-tool .b_tr > div{ flex:1; min-width:200px }

    /* 可折叠卡片 */
    .sp-toggle{
      display:flex; align-items:center; gap:10px; width:100%;
      padding:0; margin:0; border:none; background:transparent;
      cursor:pointer; text-align:left;
      font:600 14px var(--body); color:var(--ink);
    }
    .sp-toggle:hover .sp-tt{ color:var(--teal-ink)!important }
    .sp-chev{
      width:24px; height:24px; flex:none; display:grid; place-items:center;
      border:1px solid var(--line); border-radius:7px;
      color:var(--teal)!important; font-size:11px; line-height:1;
      transition:transform .35s cubic-bezier(.22,.9,.3,1), border-color .2s, background-color .2s;
    }
    .sp-toggle:hover .sp-chev{ border-color:var(--teal)!important; background-color:var(--glow1)!important }
    .sp-card.open .sp-chev{ transform:rotate(90deg) }
    .sp-count{
      margin-left:auto; font:500 10px/1 var(--mono); letter-spacing:.12em;
      color:var(--sub)!important; border:1px solid var(--line); border-radius:999px; padding:5px 9px;
    }
    .sp-fold{
      display:grid; grid-template-rows:0fr;
      transition:grid-template-rows .45s cubic-bezier(.22,.9,.3,1);
    }
    .sp-fold>.sp-inner{ overflow:hidden; min-height:0; visibility:hidden; transition:visibility .45s }
    .sp-card.open .sp-fold{ grid-template-rows:1fr }
    .sp-card.open .sp-fold>.sp-inner{ visibility:visible }
    .sp-pad{ padding-top:16px }

    /* 图片卡片特定优化 */
    .sp-img li.b_ans{ background:transparent!important; border:none!important; box-shadow:none!important }
    .sp-img .iaheader{ display:none }
    .sp-img .iacf_vsicon{ display:none!important }
    .sp-img .acfImgAns{ padding:0 }
    .sp-img .iacfic{ background:transparent; border-radius:0; overflow:visible }
    .sp-img .iacfca{ padding:0; overflow:visible }
    .sp-img [data-wptds-carousel]{ display:block; block-size:auto }
    .sp-img [data-wptds-carousel-scroll-container]{ overflow-x:auto; padding-bottom:6px }
    .sp-img [data-wptds-carousel-list]{ width:100%!important; display:block }
    .sp-img [data-wptds-carousel-list]>li{ width:100%!important; display:block }
    .sp-img .iacf_plan{ position:relative; width:100%!important; max-width:100%!important }
    .sp-img .mimg a{ display:block; width:100%; height:100% }
    .sp-img .iacfimgc{ width:100%; height:100% }
    .sp-img .iacfmit .cico{ width:100%!important; height:100%!important; border-radius:8px; overflow:hidden }
    .sp-img .iacfmit .cico img{
      width:100%!important; height:100%!important; object-fit:cover; display:block;
      transition:transform .35s cubic-bezier(.22,.9,.3,1);
    }
    .sp-img .iacfmit:hover .cico img{ transform:scale(1.08) }
    .sp-img .imgInfo{ display:none }
    .sp-img [data-wptds-carousel-controls]{ display:none }
    .sp-img [data-wptds-carousel-announce]{ display:none }
    .sp-img .salink,.sp-img .iasalink{ display:block; text-align:center; margin:14px 0 2px; text-decoration:none }
    .sp-img .iasabt{ display:inline-flex; border:1px solid var(--line); border-radius:999px; transition:.2s }
    .sp-img .iasatxt{
      display:inline-flex; align-items:center; gap:6px;
      font:500 12px var(--mono); color:var(--teal-ink); padding:7px 14px;
    }
    .sp-img .iasatxt .svgpath{ fill:currentColor }
    .sp-img .salink:hover .iasabt{ border-color:var(--teal); background:var(--glow1) }
    @media (max-width:620px){ .sp-img .iacf_plan{ width:560px!important } }

    /* Raw 模式 */
    .sp-raw{ padding:16px 18px }
    .sp-raw img,.sp-raw video,.sp-raw canvas{ max-width:100%!important; height:auto!important }
    .sp-raw iframe{ max-width:100%!important; border:none!important }
    .sp-raw table{ max-width:100%!important }
    .sp-raw a{ text-decoration:none }
    .sp-raw li{ list-style:none; margin:0; padding:0 }
    .sp-raw [style*="width"]{ max-width:100%!important }

    /* 结果列表 */
    .rlist{ display:flex; flex-direction:column; gap:14px }
    .rc{
      position:relative; background:var(--card);
      border:1px solid var(--line); border-radius:14px;
      padding:16px 20px 18px 22px;
      opacity:0; transform:translateY(16px);
      transition: opacity .55s ease var(--d,0s), transform .55s cubic-bezier(.22,.9,.3,1) var(--d,0s), box-shadow .25s ease, border-color .25s ease;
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
    .rc-host{ font:400 12px var(--mono); color:var(--sub); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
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

    /* 翻页 */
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

  /* ================= 5. 工具函数 ================= */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const escapeHTML = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  const hit = (el, sel) => {
    try { return el.matches(sel) || !!el.querySelector(sel); }
    catch(e){ return false; }
  };

  function cleanHTML(html) {
    if (!html) return '';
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

  /* ================= 6. 分类逻辑 ================= */
  const SEL = {
    related: '#brsv3, #inline_rs, .b_rs, li.rslist',
    news: '#nws_ans, [id*="nws_ans" i], .b_news, .newsAns, .b_newsAns, .b_nwsAns, [data-tag*="news" i], [class*="news-card" i], [class*="newsAns" i], .b_ans[data-tag="news"], #news_ans, [id*="news_ans" i]',
    video: '#vidans, [id*="vidans" i], .b_vidans, .b_videoAns, .b_relatedVideos, #relatedvideos, #rv2, .rv2, .mc_vtvc, [data-tag*="video" i], .b_ans[data-tag="video"], #video_ans, [id*="video_ans" i]',
    image: '.b_imgansacf, .acfImgAns, .iacfm, [class*="imgans" i], [data-tag*="imageans" i], [data-tag="imageanswer" i], #img_ans, [id*="img_ans" i]',
    weather: '#wtr_ans, [id*="wtr_ans" i], .b_weather, [data-tag*="weather" i], .wtr_container, .b_ans[data-tag="weather"], #weather_ans, [id*="weather_ans" i]',
    sports: '#spt_ans, [id*="spt_ans" i], .b_sports, [data-tag*="sport" i], .b_ans[data-tag="sports"], #sports_ans, [id*="sports_ans" i]',
    finance: '#fin_ans, [id*="fin_ans" i], .b_finance, [data-tag*="finance" i], [data-tag*="stock" i], .b_ans[data-tag="finance"], #finance_ans, [id*="finance_ans" i]',
    map: '#map_ans, [id*="map_ans" i], .b_map, [data-tag*="map" i], .b_ans[data-tag="map"], #maps_ans, [id*="maps_ans" i]',
    translate: '#tr_ans, [id*="tr_ans" i], .b_tr, .tr_container, .b_translator, [data-tag*="translat" i], .b_ans[data-tag="translate"], #translate_ans, [id*="translate_ans" i], [class*="translator" i]:not(.b_algo)',
    dictionary: '#dict_ans, [id*="dict_ans" i], .b_dict, .b_dictionary, [data-tag*="dict" i], .b_ans[data-tag="dictionary"], #dictionary_ans, [id*="dictionary_ans" i]',
    calculator: '#calc_ans, [id*="calc_ans" i], .b_calc, .b_calculator, [data-tag*="calc" i], .b_ans[data-tag="calculator"], #calculator_ans, [id*="calculator_ans" i]',
    knowledge: '.b_entityTP, .b_sideByside, [data-tag*="entity" i], .b_kpContainer, .b_ans[data-tag="entity"], .b_entityHeader, .b_entityBody',
    ai: '[data-tag="AIOverview"], [data-tag*="AIOverview" i], .ai_overview, [class*="ai_overview" i], [class*="aiOverview" i], #ai_overview_container, [id*="aiOverview" i], .aico_container, [class*="copilot" i], [id*="copilot" i]',
  };

  const KIND_ORDER = [
    'translate', 'dictionary', 'calculator',
    'news', 'video', 'image', 'weather', 'sports', 'finance', 'map',
    'knowledge', 'ai', 'related',
  ];

  const RAW_KINDS  = new Set(['news', 'weather', 'sports', 'finance', 'map']);
  const TOOL_KINDS = new Set(['translate', 'dictionary', 'calculator']);
  const FOLD_KINDS = new Set(['video', 'image']);

  const KIND_META = {
    news:       { label: '资讯 · News',         ico: '📰' },
    weather:    { label: '天气 · Weather',       ico: '🌤' },
    sports:     { label: '体育 · Sports',        ico: '⚽' },
    finance:    { label: '财经 · Finance',       ico: '📈' },
    map:        { label: '地图 · Maps',          ico: '🗺' },
    translate:  { label: '翻译 · Translate',     ico: '🌐' },
    dictionary: { label: '词典 · Dictionary',    ico: '📖' },
    calculator: { label: '计算器 · Calculator',  ico: '🧮' },
    knowledge:  { label: '知识面板 · Knowledge', ico: '💡' },
    video:      { label: '相关视频 · Videos',     ico: '🎬' },
    image:      { label: '图片 · Images',        ico: '🖼' },
  };

  function cardKind(li) {
    for (const k of KIND_ORDER) {
      if (hit(li, SEL[k])) return k;
    }
    return 'normal';
  }

  /* ================= 7. 状态管理 ================= */
  const S = {
    rendered: 0,
    aiMoved: false,
    pagSig: '',
    prev: null,
    next: null,
    emptyTimer: null,
    renderTimer: null
  };

  /* ================= 8. 核心渲染逻辑 ================= */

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
        <div class="brand">Bing</div>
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

  function findAI() {
    const root = $('#b_results');
    if (!root) return null;

    const n = root.querySelector(SEL.ai);
    if (n) {
      const li = n.closest('li.b_ans') || n;
      const kind = cardKind(li);
      if (kind === 'ai') return li;
      if (kind !== 'normal') return null;
    }

    for (const li of $$('#b_results > li')) {
      if (li.classList.contains('b_algo')) break;
      if (!li.classList.contains('b_ans') || li.innerHTML.length < 300) continue;
      const kind = cardKind(li);
      if (kind !== 'normal' && kind !== 'ai') continue;
      if (kind === 'ai') return li;
      if (li.querySelector('[data-tag*="AI" i]') &&
          /AI\s*(generated|生成|概述|摘要)|由\s*AI|powered\s+by\s+AI|Copilot/i.test(li.textContent || '')) {
        return li;
      }
    }
    return null;
  }

  function renderAI() {
    if (S.aiMoved) return;
    const node = findAI();
    if (!node) return;
    const aiBody = $('#aiBody');
    if(aiBody) {
        aiBody.appendChild(node);
        const card = $('#aiCard');
        card.hidden = false;
        requestAnimationFrame(() => card.classList.add('in'));
        S.aiMoved = true;
    }
  }

  function renderRelated() {
    const root = $('#b_results');
    if (!root) return;

    $$('#b_results > li.b_ans').forEach(li => {
      if (li.dataset.mbMoved) return;
      if (!hit(li, SEL.related)) return;

      li.dataset.mbMoved = '1';

      const h2 = li.querySelector('.b_rs h2, #brsv3 h2');
      let title = h2 ? h2.textContent.replace(/\s+/g, ' ').trim() : '';
      title = title.replace(/^深入了解\s*/, '');
      if (!title) title = '相关搜索';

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
      if(!zone) return;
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

  function renderSpecialCards() {
    const root = $('#b_results');
    if (!root) return;
    const zone = $('#specialZone');
    if(!zone) return;

    $$('#b_results > li.b_ans, #b_results > li[data-tag]').forEach(li => {
      if (li.dataset.mbMoved) return;
      if (S.aiMoved && $('#aiBody') && $('#aiBody').contains(li)) return;

      // 避免重复处理 AI
      const aiNode = S.aiMoved ? null : findAI();
      if (aiNode && (li === aiNode || li.contains(aiNode) || aiNode.contains(li))) return;

      const kind = cardKind(li);

      // 过滤无关项
      if (kind === 'normal' && li.innerHTML.trim().length < 30) return;
      if (kind === 'related' || kind === 'ai') return;

      li.dataset.mbMoved = '1';
      const meta = KIND_META[kind] || { label: '特殊结果 · Special', ico: '📌' };

      /* 清理内联宽度 —— ★ 图片卡片例外 */
      li.removeAttribute('style');
      if (kind !== 'image') {
        $$('[style]', li).forEach(el => {
          el.style.removeProperty('width');
          el.style.removeProperty('min-width');
          el.style.removeProperty('max-width');
          if (!el.style.cssText.trim()) el.removeAttribute('style');
        });
      }

      /* ---- raw 模式 ---- */
      if (RAW_KINDS.has(kind)) {
        const w = document.createElement('div');
        w.className = 'sp-card sp-raw';
        w.dataset.kind = kind;
        w.innerHTML = `<div class="sp-tag"><span class="sp-ico">${meta.ico}</span>${meta.label}</div>`;
        w.appendChild(li);
        zone.appendChild(w);
        requestAnimationFrame(() => w.classList.add('in'));
        return;
      }

      /* ---- ★ 可折叠模式 ---- */
      if (FOLD_KINDS.has(kind)) {
        let title = '', count = 0, unit = '';
        if (kind === 'image') {
          const tEl = li.querySelector('.iacf_head span, .iaheader span, h2');
          title = tEl ? tEl.textContent : '';
          count = li.querySelectorAll('.iacfmit').length;
          unit = '张图片';
        } else {
          const h2 = li.querySelector('h2');
          title = h2 ? h2.textContent : '';
          count = li.querySelectorAll('.mc_vtvc, .dg_u, .vsl_t, [data-vid]').length;
          unit = '个视频';
        }
        title = title.replace(/\s+/g, ' ').trim() || meta.label;

        const w = document.createElement('div');
        w.className = 'sp-card ' + (kind === 'image' ? 'sp-img' : 'sp-video');
        w.dataset.kind = kind;
        w.innerHTML = `
          <button class="sp-toggle" type="button" aria-expanded="false">
            <span class="sp-chev">▶</span>
            <span class="sp-tt">${escapeHTML(title.slice(0, 34))}</span>
            ${count ? `<span class="sp-count">${count} ${unit}</span>` : ''}
          </button>
          <div class="sp-fold"><div class="sp-inner"><div class="sp-pad"></div></div></div>`;

        const pad = w.querySelector('.sp-pad');
        if(pad) pad.appendChild(li);

        const toggleBtn = w.querySelector('.sp-toggle');
        if(toggleBtn) {
            toggleBtn.addEventListener('click', e => {
              const open = w.classList.toggle('open');
              e.currentTarget.setAttribute('aria-expanded', String(open));
            });
        }

        zone.appendChild(w);
        requestAnimationFrame(() => w.classList.add('in'));
        return;
      }

      /* ---- tool 模式 ---- */
      if (TOOL_KINDS.has(kind)) {
        const w = document.createElement('div');
        w.className = 'sp-card sp-tool';
        w.dataset.kind = kind;
        w.innerHTML = `<div class="sp-tag"><span class="sp-ico">${meta.ico}</span>${meta.label}</div>`;
        w.appendChild(li);
        zone.appendChild(w);
        requestAnimationFrame(() => w.classList.add('in'));
        return;
      }

      /* ---- standard 模式 ---- */
      const w = document.createElement('div');
      w.className = 'sp-card sp-std';
      w.dataset.kind = kind;
      w.innerHTML = `<div class="sp-tag"><span class="sp-ico">${meta.ico}</span>${meta.label}</div>`;
      w.appendChild(li);
      zone.appendChild(w);
      requestAnimationFrame(() => w.classList.add('in'));
    });
  }

  /* ================= 9. 结果列表渲染 ================= */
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

    const copyBtn = el.querySelector('.rc-copy');
    if(copyBtn) {
        copyBtn.addEventListener('click', e => {
          e.preventDefault(); e.stopPropagation();
          copyText(href, e.currentTarget);
        });
    }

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
    if(!list) return;

    for (let i = S.rendered; i < algos.length; i++) {
      const r = buildCard(algos[i], i);
      if (!r) continue;
      list.appendChild(r.el);
      io.observe(r.el);

      if (r.deeps.length && deepZone) {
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
    if(deepZone) deepZone.hidden = deepZone.querySelectorAll('.deep-group').length === 0;
  }

  /* ================= 10. 翻页与元数据 ================= */
  function renderPager() {
    const src = $('#b_results .b_pag') || $('.b_pag');
    const pager = $('#pager');
    if (!src || !pager) { if(pager) pager.hidden = true; S.prev = S.next = null; return; }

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
    const metaLine = $('#metaLine');
    if(metaLine) metaLine.textContent = parts.length ? parts.join(' · ') : '搜索结果';
  }

  function checkEmpty() {
    const empty = $('#empty');
    if(!empty) return;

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

  /* ================= 11. 统一渲染入口 (带防抖) ================= */
  function renderAll() {
    // 清除之前的定时器
    if (S.renderTimer) clearTimeout(S.renderTimer);

    // 防抖执行
    S.renderTimer = setTimeout(() => {
        try {
            renderAI();
            renderRelated();
            renderSpecialCards();
            renderNew();
            renderPager();
            renderMeta();
            checkEmpty();
        } catch (e) {
            console.warn('[MB] Render error:', e);
        }
    }, CONFIG.debounceTime);
  }

  /* ================= 12. 交互逻辑 ================= */
  function goSearch(val) {
    const old = new URLSearchParams(location.search);
    const sp = new URLSearchParams();
    ['ensearch', 'setlang', 'cc'].forEach(k => { if (old.get(k)) sp.set(k, old.get(k)); });
    sp.set('q', val);
    location.href = location.origin + '/search?' + sp.toString();
  }

  function wireSearch() {
    const input = $('#q'), clear = $('#clearBtn');
    if(!input) return;

    const q = currentQuery();
    input.value = q;
    const qEcho = $('#qEcho');
    if(qEcho) qEcho.textContent = q;
    if(clear) clear.hidden = !q;

    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { const v = input.value.trim(); if (v && v !== q) goSearch(v); }
    });
    input.addEventListener('input', () => { if(clear) clear.hidden = !input.value; });
    if(clear) clear.addEventListener('click', () => { input.value = ''; clear.hidden = true; input.focus(); });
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
    const chips = $('#chips');
    if(chips) chips.innerHTML = items.map(([t, u]) => `<a class="chip" href="${u}">${t}</a>`).join('');
  }

  function wireClock() {
    const h = new Date().getHours();
    const g = h < 5 ? '夜深了' : h < 11 ? '早上好' : h < 13 ? '中午好' : h < 18 ? '下午好' : '晚上好';
    const greet = $('#greet');
    if(greet) greet.textContent = `${g}，${CONFIG.userName}`;

    const tick = () => {
      const d = new Date();
      const clock = $('#clock');
      const dateLine = $('#dateLine');
      if(clock) clock.textContent = d.toLocaleTimeString('zh-CN', { hour12: false });
      if(dateLine) dateLine.textContent = `${d.getMonth() + 1}月${d.getDate()}日 · 周${'日一二三四五六'[d.getDay()]}`;
    };
    tick(); setInterval(tick, 1000);
  }

  function wireTheme() {
    const btn = $('#themeBtn');
    if(!btn) return;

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
      if (e.key === '/' && !typing) { e.preventDefault(); const q=$('#q'); if(q){q.focus(); q.select();} }
      else if (e.key === 'Escape' && typing) { el.blur(); }
      else if (!typing && e.key === 'ArrowLeft' && S.prev) { location.href = S.prev; }
      else if (!typing && e.key === 'ArrowRight' && S.next) { location.href = S.next; }
    });
  }

  function wireTop() {
    const btn = $('#toTop');
    if(!btn) return;
    addEventListener('scroll', () => btn.classList.toggle('show', scrollY > 480), { passive: true });
    btn.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
  }

  /* ================= 13. 监听与启动 ================= */
  function attachObserver() {
    const root = $('#b_results');
    if (!root) return false;

    const mo = new MutationObserver(() => {
      renderAll(); // 内部已包含防抖
    });
    mo.observe(root, { childList: true, subtree: true });
    return true;
  }

  function boot() {
    const style = document.createElement('style');
    style.textContent = MAIN_CSS;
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