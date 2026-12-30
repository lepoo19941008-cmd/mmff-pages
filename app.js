(function () {
  var UP = 'https://ff.txios.cn';                                // 真实分发站（包 / plist 都在这边）
  var ENTRY = 'https://mmff.cc.cd';                   // 平台托管地址：分享/二维码/复制固定用它
  var DEFAULT_RISK = '本应用尚未备案，依据《移动互联网应用程序信息服务管理规定》，禁止向公众开放测试或传播，\n仅限特定范围内部测试使用，不得商用或推广。\n请您了解风险，谨慎下载。';
  var LABELS = { 'Ver': '版本', 'Ver.': '版本', 'Version': '版本', 'Size': '文件大小', 'Update': '更新时间',
                 'Updated': '更新时间', 'Bundle': '包名', 'Bundle ID': '包名', 'BundleId': '包名',
                 'Package': '包名', 'Package Name': '包名', 'Bundle Identifier': '包名' };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function abs(u) { return /^https?:/i.test(u) ? u : UP + u; }
  function fmtSize(n) {
    n = Number(n) || 0;
    if (n <= 0) return '';
    if (n < 1048576) return (n / 1024).toFixed(0) + ' KB';
    return (n / 1048576).toFixed(2) + ' MB';
  }
  function paintQR(code) {
    var img = $('qr');
    var target = ENTRY + '/d/' + code;
    if (typeof qrcode === 'function') {
      try {
        var q = qrcode(0, 'M');
        q.addData(target);
        q.make();
        var box = document.createElement('div');
        box.innerHTML = q.createSvgTag(4, 2);
        var svg = box.firstChild;
        if (svg && img && img.parentNode) {
          svg.setAttribute('class', 'qrsvg');
          img.parentNode.replaceChild(svg, img);
          return;
        }
      } catch (e) { /* 退回静态图 */ }
    }
    if (!img) return;
    img.onerror = function () { img.onerror = null; img.src = UP + '/qr/' + encodeURIComponent(code) + '.png'; };
    img.src = '/qr/' + encodeURIComponent(code) + '.png';
  }

  function fmtTime(ms) {    var d = new Date(Number(ms));
    if (isNaN(d.getTime())) return '';
    function p(x) { return x < 10 ? '0' + x : '' + x; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' +
           p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }
  function codeFromPath() {
    var p = decodeURIComponent(location.pathname).replace(/\/+$/, '');
    var m = p.match(/^\/(?:d|s|download|app)\/([A-Za-z0-9_.\-]+)$/);
    if (m) return m[1];
    m = p.match(/^\/([A-Za-z0-9_.\-]{2,64})$/);
    if (m && !/^(index\.html?|data|qr|assets|api)$/i.test(m[1])) return m[1];
    return '';
  }

  // ---------- 复制 / 分享 ----------
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  function openCopyMask(text) {
    var m = $('copyMask'), ta = $('copyArea');
    if (!m || !ta) return;
    ta.value = text;
    m.classList.add('on');
    document.body.style.overflow = 'hidden';
    setTimeout(function () {
      try { ta.focus(); ta.select(); ta.setSelectionRange(0, text.length); } catch (e) {}
    }, 80);
  }
  function copyText(text, btn) {
    var label = btn.dataset.label || btn.textContent;
    btn.dataset.label = label;
    function done(ok) {
      btn.textContent = ok ? '✓ 已复制平台地址' : '点这里长按复制';
      setTimeout(function () { btn.textContent = btn.dataset.label || label; }, 2000);
      if (!ok) openCopyMask(text);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); })
        .catch(function () { done(legacyCopy(text)); });
    } else {
      done(legacyCopy(text));
    }
  }

  // ---------- 弹窗 ----------
  var mask = $('riskMask'), okBtn = $('riskOk'), cancelBtn = $('riskCancel');
  var dlTarget = '';
  function openMask() { mask.classList.add('on'); document.body.style.overflow = 'hidden'; okBtn.focus(); }
  function closeMask() { mask.classList.remove('on'); document.body.style.overflow = ''; }
  function doDownload() {
    if (okBtn.dataset.locked === '1' || !dlTarget) return;
    okBtn.dataset.locked = '1';
    okBtn.textContent = '正在调起安装…';
    closeMask();
    window.location.href = dlTarget;
    setTimeout(function () { okBtn.dataset.locked = ''; okBtn.textContent = '我已知晓风险，继续安装'; }, 6000);
  }
  if (cancelBtn) cancelBtn.addEventListener('click', closeMask);
  if (mask) mask.addEventListener('click', function (e) { if (e.target === mask) closeMask(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMask(); });
  if (okBtn) okBtn.addEventListener('click', doDownload);

  // 复制兜底弹层
  var copyMask = $('copyMask'), copyClose = $('copyClose'), copySelect = $('copySelect'), copyArea = $('copyArea');
  function closeCopyMask() {
    if (!copyMask) return;
    copyMask.classList.remove('on');
    document.body.style.overflow = '';
  }
  if (copyClose) copyClose.addEventListener('click', closeCopyMask);
  if (copyMask) copyMask.addEventListener('click', function (e) { if (e.target === copyMask) closeCopyMask(); });
  if (copySelect && copyArea) copySelect.addEventListener('click', function () {
    copyArea.focus(); copyArea.select(); copyArea.setSelectionRange(0, copyArea.value.length);
  });

  // ---------- 渲染 ----------
  function showTip(title, text, link) {
    $('loading').hidden = true;
    $('tipTitle').textContent = title;
    $('tipText').innerHTML = text;
    var a = $('tipLink');
    if (link) { a.href = link; a.hidden = false; } else { a.hidden = true; }
    $('tip').hidden = false;
  }

  function renderApp(app) {
    $('loading').hidden = true;
    $('appBox').hidden = false;

    document.title = (app.name || '应用') + ' - 下载安装';

    var iconEl = $('icon'), phEl = $('iconPh');
    var iconSrc = app.iconLocal ? app.iconLocal : (app.icon ? abs(app.icon) : '');
    if (iconSrc) {
      iconEl.src = iconSrc;
      iconEl.hidden = false;
      iconEl.onerror = function () { iconEl.hidden = true; phEl.hidden = false; };
    } else {
      iconEl.hidden = true;
      phEl.hidden = false;
    }
    phEl.textContent = String(app.name || 'A').charAt(0).toUpperCase();

    $('appName').textContent = app.name || '未命名应用';

    $('badges').innerHTML = (app.badges || []).map(function (b) {
      return '<span class="badge' + (b.s ? ' ' + esc(b.s) : '') + '">' + esc(b.t) + '</span>';
    }).join('');

    $('meta').innerHTML = (app.rows || []).map(function (r) {
      var k = LABELS[r.k] || r.k;
      return '<div class="mrow"><span class="mk">' + esc(k) + '</span><span class="mv">' + esc(r.v) + '</span></div>';
    }).join('');

    paintQR(app.code);

    var riskText = app.risk || DEFAULT_RISK;
    $('riskBody').textContent = riskText;
    $('maskBody').textContent = riskText;
    $('risk').hidden = false;
    if (app.trust) $('trust').hidden = false;

    /* 分享链接：默认平台托管地址；真实地址放备用 */
    var pCode = encodeURIComponent(app.code);
    var mainUrl = ENTRY + '/d/' + pCode;
    var bakUrl = UP + '/d/' + pCode;
    var copyBtn = $('copyBtn'), bakA = $('bakLink'), shareUrlEl = $('shareUrl');
    if (shareUrlEl) { shareUrlEl.textContent = mainUrl.replace(/^https?:\/\//, ''); }
    if (copyBtn) {
      copyBtn.addEventListener('click', function (e) { e.preventDefault(); copyText(mainUrl, copyBtn); });
    }
    if (bakA) {
      bakA.href = bakUrl;
      bakA.textContent = bakUrl;
    }

    dlTarget = UP + (app.dl || ('/dl/' + encodeURIComponent(app.code)));
    $('dlBtn').addEventListener('click', function (e) {
      e.preventDefault();
      openMask();
    });
  }

  function renderList(items) {
    /* 后台对同一个应用重复上传会留下多条记录：列表只显示最新一条，
       各自的 /d/码 仍然都能打开，不影响任何人手里的旧链接 */
    var seen = {}, uniq = [];
    (items || []).forEach(function (x) {
      var k = String(x.name || '').toLowerCase();
      if (k && seen[k]) return;
      if (k) seen[k] = 1;
      uniq.push(x);
    });
    items = uniq;
    $('loading').hidden = true;
    $('listBox').hidden = false;
    if (!items.length) {
      showTip('暂无应用', '这里还没有可以下载的应用。', '');
      $('listBox').hidden = true;
      return;
    }
    $('list').innerHTML = items.map(function (x) {
      var sz = x.sizeText || fmtSize(x.size);
      var meta = [x.version ? 'v' + esc(x.version) : '', esc(sz)].filter(Boolean).join(' · ');
      var src = x.iconLocal ? x.iconLocal : (x.icon ? abs(x.icon) : '');
      var ic = src ? '<img src="' + esc(src) + '" alt="" onerror="this.style.display=\'none\'">'
                   : '<img src="data:," alt="" style="display:none">';
      return '<a class="item" href="/d/' + encodeURIComponent(x.code) + '">' + ic +
             '<div class="mid"><div class="nm">' + esc(x.name) + '</div><div class="mt">' + meta + '</div></div>' +
             '<div class="go">下载</div></a>';
    }).join('');
    document.title = '应用下载';
  }

  // ---------- 取数 ----------
  function localJSON(path) {
    return fetch(path, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) return null;
      return r.text().then(function (t) {
        try { return JSON.parse(t); } catch (e) { return null; }   // 站兜底页不是 JSON
      });
    }).catch(function () { return null; });
  }

  /* 直接读分发站的开放接口：新上传的应用自动出现在这里，不用再等同步 */
  var API = UP + '/api/pub';
  function apiJSON(path) {
    return fetch(API + path + (path.indexOf('?') < 0 ? '?' : '&') + '_=' + Date.now(),
                 { cache: 'no-store', mode: 'cors' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }
  function upstreamData() {
    return apiJSON('/apps').then(function (j) {
      return (j && j.ok && j.apps && j.apps.length) ? j.apps : null;
    });
  }
  function upstreamApp(code) {
    return apiJSON('/app/' + encodeURIComponent(code)).then(function (j) {
      return (j && j.ok && j.app) ? j.app : null;
    });
  }

  function fromLive(a) {
    var badges = a.platform === 'ios' ? [{ t: 'iOS', s: 'green' }]
               : a.platform === 'both' ? [{ t: 'Android / iOS', s: '' }]
               : [{ t: 'Android', s: '' }];
    var rows = [];
    if (a.version) rows.push({ k: '版本', v: a.version });
    if (a.size) rows.push({ k: '文件大小', v: fmtSize(a.size) });
    if (a.updated_at) rows.push({ k: '更新时间', v: fmtTime(a.updated_at) });
    return {
      code: a.slug, name: a.name, icon: a.icon, badges: badges, rows: rows,
      risk: DEFAULT_RISK, dl: '/dl/' + a.slug, trust: a.platform !== 'android'
    };
  }

  var code = codeFromPath();

  if (!code) {
    // 首页：应用列表
    localJSON('/data/index.json?v=' + Date.now()).then(function (list) {
      return upstreamData().then(function (arr) {
        // 本地清单 + 线上清单合并：以后新上传的应用自动出现在列表里
        var merged = (list && list.length) ? list.slice() : [];
        var seen = {};
        merged.forEach(function (x) { seen[x.code] = 1; });
        (arr || []).forEach(function (a) {
          if (!a || !a.slug || seen[a.slug]) return;
          seen[a.slug] = 1;
          merged.push({ code: a.slug, name: a.name, icon: a.icon, version: a.version, size: a.size });
        });
        if (merged.length) return renderList(merged);
        showTip('列表加载失败', '网络不太稳，刷新一下再试。', '');
      });
    });
    return;
  }

  // ---------- 详情页：直接显示分发站后台渲染好的整页 ----------
  /* 皮肤、排版、背景、语言、教程图、风险提示全部跟随「上架设置」，后台一改这边立刻跟着变 */
  function injectBase(html) {
    var out = String(html || '');
    // 页面里的 /d/ 绝对链接换回平台域名；资源(/assets) 和下载(/dl) 仍然指分发站
    out = out.replace(/https:\/\/ff\.txios\.cn\/d\//g, ENTRY + '/d/');
    var base = '<base href="' + UP + '/">';
    if (/<head[^>]*>/i.test(out)) out = out.replace(/(<head[^>]*>)/i, '$1' + base);
    else out = base + out;
    return out;
  }

  function fetchHostedPage(c) {
    var url = UP + '/api/pub/page/' + encodeURIComponent(c) + '?_=' + Date.now();
    var opt = { cache: 'no-store', mode: 'cors' };
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = null;
    if (ctl) { opt.signal = ctl.signal; timer = setTimeout(function () { ctl.abort(); }, 7000); }
    return fetch(url, opt).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) return null;
      return r.text();
    }).then(function (t) {
      return (t && /<html[\s>]/i.test(t) && /<\/html>/i.test(t)) ? t : null;
    }).catch(function () { if (timer) clearTimeout(timer); return null; });
  }

  fetchHostedPage(code).then(function (html) {
    if (html) {
      document.open();
      document.write(injectBase(html));
      document.close();
      return true;
    }
    return false;
  }).then(function (done) {
    if (done) return;
    // 兜底：页面没取到就走原来的本地渲染，再不行直接跳分发站，绝不给白屏
    localJSON('/data/' + encodeURIComponent(code) + '.json?v=' + Date.now()).then(function (app) {
      if (app && app.name) return renderApp(app);
      return upstreamApp(code).then(function (one) {
        if (one) return renderApp(fromLive(one));
        window.location.replace(UP + '/d/' + encodeURIComponent(code));
      });
    }).catch(function () {
      window.location.replace(UP + '/d/' + encodeURIComponent(code));
    });
  });
})();
