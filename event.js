(() => {
  const el = (id) => document.getElementById(id);
  const staticHosting = document.documentElement.hasAttribute('data-static-hosting');
  const standalone = location.protocol === 'file:' || document.documentElement.hasAttribute('data-standalone-demo');
  const samples = {
    recruit: {
      title: '活动招募 · 页面示例',
      meta: '页面示例 · 非真实活动',
      summary: '这里将展示活动主题、流程、适龄范围与参与方式。',
      body: '这是活动介绍页面的版式示例，并非真实活动。正式内容发布后，这里会显示对应活动的完整介绍，并按实际情况提供报名入口与公众号原文。',
    },
    recap: {
      title: '活动回顾 · 页面示例',
      meta: '页面示例 · 非真实活动',
      summary: '这里将汇总现场记录、孩子的作品与活动复盘。',
      body: '这是活动回顾页面的版式示例，并非真实活动。正式内容发布后，这里会保留同一个活动网址，并补充现场照片、作品介绍与公众号原文。',
    },
  };

  if (standalone && !staticHosting) {
    const inPreview = location.pathname.split('/').includes('preview');
    document.querySelectorAll('[data-back-home]').forEach((link) => {
      link.href = inPreview ? './index.html#events' : './site-demo.html#events';
    });
  } else if (!staticHosting) {
    document.querySelectorAll('[data-back-home]').forEach((link) => { link.href = '/index.html#events'; });
  }

  function httpsUrl(value, host) {
    try {
      const url = new URL(value);
      if (url.protocol !== 'https:' || url.username || url.password) return '';
      if (host && url.hostname !== host) return '';
      return url.href;
    } catch { return ''; }
  }

  function timeLabel(value) {
    if (!value) return '';
    return new Intl.DateTimeFormat('zh-CN', {
      timeZone: 'Asia/Shanghai', year: 'numeric', month: 'long', day: 'numeric',
    }).format(new Date(value));
  }

  function metadata(event) {
    if (event.cancelled) return '已取消';
    if (event.postponed) return '时间待定';
    const now = Date.now();
    const state = now < event.start ? '即将开始' : now < event.end ? '进行中' : '已结束';
    const start = timeLabel(event.start);
    const end = timeLabel(event.end ? event.end - 1 : null);
    return [state, end && start !== end ? `${start} 至 ${end}` : start].filter(Boolean).join(' · ');
  }

  /* 照片墙：点击任意一张打开灯箱，原图尺寸查看。 */
  function openLightbox(src, alt) {
    const dialog = el('event-lightbox');
    if (!dialog || typeof dialog.showModal !== 'function') return;
    const image = el('event-lightbox-img');
    image.src = src;
    image.alt = alt || '';
    dialog.showModal();
  }

  /* 视频区放在照片上面：站内 mp4 直接播，只有视频号链接时用封面 + 播放入口，
     点开新窗口看视频号。 */
  function renderVideo(event) {
    const box = el('event-video');
    if (!box) return '';
    box.replaceChildren();
    const poster = event.videoPoster || event.cover || (event.photos?.[0]?.src) || '';
    const local = typeof event.video === 'string' && event.video.trim() ? event.video.trim() : '';

    if (local) {
      const player = document.createElement('video');
      player.controls = true;
      player.preload = 'metadata';
      player.playsInline = true;
      if (poster) player.poster = poster;
      player.src = local;
      box.append(player);
      box.hidden = false;
      return poster;
    }

    const channels = httpsUrl(event.channelsUrl, 'weixin.qq.com');
    if (!channels) {
      box.hidden = true;
      return '';
    }
    const link = document.createElement('a');
    link.className = 'event-video-card';
    link.href = channels;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    if (!poster) link.classList.add('is-bare');
    if (poster) {
      const image = document.createElement('img');
      image.src = poster;
      image.alt = '';
      image.loading = 'eager';
      image.decoding = 'sync';
      /* 封面不是宽幅（竖版海报、手机截图）时按完整显示，别让 16:9 把标题裁掉。 */
      const widen = () => {
        const ratio = image.naturalWidth / image.naturalHeight;
        if (ratio && ratio < 1.5) link.classList.add('is-contain');
      };
      if (image.complete) widen();
      else image.addEventListener('load', widen, { once: true });
      link.append(image);
    }
    const play = document.createElement('span');
    play.className = 'event-video-play';
    play.setAttribute('aria-hidden', 'true');
    play.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>';
    const meta = document.createElement('span');
    meta.className = 'event-video-meta';
    meta.innerHTML = '<strong>观看活动视频</strong><small>视频号 · 点开在微信里继续看</small>';
    link.append(play, meta);
    box.append(link);
    box.hidden = false;
    return poster;
  }

  /* 照片墙：三列瀑布流。按 w/h 估算高度、每张放进当前最矮的一列，
     这样最后一列不会像 CSS columns 那样留出一大片空白。 */
  let galleryPhotos = [];
  let galleryEvent = null;

  function galleryColumnCount() {
    const width = window.innerWidth;
    if (width <= 560) return 1;
    if (width <= 900) return 2;
    return 3;
  }

  /* 按列高度分照片：保持时间顺序（每列是一段连续的照片），
     用 DP 找让「最高一列」最矮的切分点——这样末尾不会留出一大块空白。
     ratio = 高/宽，GAP 是 14px 列间距相对列宽的估算。 */
  function packColumns(photos, count) {
    const GAP = 0.035;
    const n = photos.length;
    const ratio = photos.map((photo) => (photo.w && photo.h ? photo.h / photo.w : 1.33) + GAP);
    const prefix = [0];
    for (let i = 0; i < n; i += 1) prefix.push(prefix[i] + ratio[i]);
    const sum = (a, b) => prefix[b] - prefix[a];
    const cols = Math.min(count, n);

    const dp = Array.from({ length: cols + 1 }, () => new Array(n + 1).fill(Infinity));
    const cut = Array.from({ length: cols + 1 }, () => new Array(n + 1).fill(0));
    dp[0][0] = 0;
    for (let k = 1; k <= cols; k += 1) {
      for (let i = k; i <= n - (cols - k); i += 1) {
        for (let j = k - 1; j < i; j += 1) {
          const value = Math.max(dp[k - 1][j], sum(j, i));
          if (value < dp[k][i] - 1e-9) {
            dp[k][i] = value;
            cut[k][i] = j;
          }
        }
      }
    }

    const bounds = [];
    let end = n;
    for (let k = cols; k >= 1; k -= 1) {
      const start = cut[k][end];
      bounds.unshift([start, end]);
      end = start;
    }
    return bounds.map(([start, stop]) => ({ items: photos.slice(start, stop) }));
  }

  function buildGallery(event) {
    const gallery = el('event-gallery');
    if (!gallery) return;
    const count = galleryColumnCount();
    const columns = packColumns(galleryPhotos, count).map((col) => {
      const element = document.createElement('div');
      element.className = 'event-gallery-col';
      for (const photo of col.items) element.append(galleryFigure(event, photo));
      return element;
    });
    gallery.replaceChildren(...columns);
    gallery.dataset.columns = String(count);
  }

  function galleryFigure(event, photo) {
    const figure = document.createElement('figure');
    const img = document.createElement('img');
    window.SiteMedia ? window.SiteMedia.defer(img, photo.preview || photo.src) : (img.src = photo.preview || photo.src);
    img.alt = photo.alt || `${event.title}现场照片`;
    if (photo.w && photo.h) {
      img.width = photo.w;
      img.height = photo.h;
      img.style.aspectRatio = `${photo.w} / ${photo.h}`; // 未下载完也占对形状，瀑布流才排得准
    }
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('click', () => openLightbox(photo.src, img.alt));
    figure.append(img);
    return figure;
  }

  function renderGallery(event, skipSrc = '') {
    const gallery = el('event-gallery');
    if (!gallery) return 0;
    galleryPhotos = (Array.isArray(event.photos) ? event.photos : [])
      .filter((photo) => photo.src !== skipSrc);
    galleryEvent = event;
    gallery.replaceChildren();
    if (!galleryPhotos.length) {
      const hint = document.createElement('p');
      hint.className = 'event-gallery-empty';
      hint.textContent = '现场照片整理中，稍后补充。';
      gallery.hidden = false;
      gallery.append(hint);
      return 0;
    }
    gallery.hidden = false;
    buildGallery(event);
    return galleryPhotos.length;
  }

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    const gallery = el('event-gallery');
    if (!gallery || gallery.hidden || !galleryPhotos.length) return;
    if (gallery.dataset.columns === String(galleryColumnCount())) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => buildGallery(galleryEvent || { title: '' }), 200);
  });

  /* 孩子的作品墙：每张卡是官网托管的作品（works/<场次>/wNN/），整卡点开新窗口直接玩。 */
  function renderWorks(event) {
    const works = Array.isArray(event.works) ? event.works.filter((w) => w && w.url) : [];
    const box = el('event-works');
    if (box) box.remove();
    if (!works.length) return null;
    const section = document.createElement('section');
    section.className = 'event-works';
    section.id = 'event-works';
    section.setAttribute('aria-label', '孩子的作品');
    const head = document.createElement('div');
    head.className = 'event-section-head';
    head.innerHTML = '<span class="event-section-kicker">孩子的作品</span>'
      + '<h2>一天做出来的，点开就能玩</h2>'
      + '<p>下面每一个都是当天孩子自己从零写出来的网页，我们把它原样放在官网上。点开就是孩子交付时的样子。</p>';
    if (event.worksHeading) head.querySelector('h2').textContent = event.worksHeading;
    if (event.worksIntro) head.querySelector('p').textContent = event.worksIntro;
    const grid = document.createElement('div');
    grid.className = 'event-works-grid';
    for (const work of works) {
      const link = document.createElement('a');
      link.className = 'event-work';
      link.href = work.url;
      link.target = '_blank';
      link.rel = 'noopener';
      const shot = document.createElement('span');
      shot.className = 'event-work-shot' + (work.cover ? '' : ' event-work-shot-unavailable');
      if (work.cover) {
        const img = document.createElement('img');
        window.SiteMedia ? window.SiteMedia.defer(img, work.cover) : (img.src = work.cover);
        img.alt = '';
        img.loading = 'lazy';
        shot.append(img);
      }
      if (!work.cover) {
        const label = document.createElement('strong');
        label.className = 'event-work-title-preview';
        label.textContent = work.title || '网页作品';
        shot.append(label);
        if (work.previewStatus) {
          const status = document.createElement('small');
          status.className = 'event-work-preview-status';
          status.textContent = work.previewStatus;
          shot.append(status);
        }
      }
      const play = document.createElement('span');
      play.className = 'event-work-play';
      play.textContent = work.linkLabel || '点开玩';
      shot.append(play);
      const meta = document.createElement('span');
      meta.className = 'event-work-meta';
      const title = document.createElement('strong');
      title.textContent = work.title || '未命名作品';
      const author = document.createElement('small');
      author.textContent = work.author ? `${work.author} 的作品` : '';
      meta.append(title, author);
      if (work.note) meta.dataset.note = work.note;
      link.append(shot, meta);
      grid.append(link);
    }
    section.append(head, grid);
    return section;
  }

  /* 按 sections 顺序排列区块（每场可在 JSON 里自定义顺序），缺的不显示。 */
  function renderSections(event, poster) {
    const host = el('event-sections');
    if (!host) return;
    const cover = event.id === 'camp-2026-12-26' ? document.createElement('img') : null;
    if (cover) {
      cover.src = event.cover;
      cover.alt = '少年 AI 创作实验室：让 AI 帮你，把学习变得更有趣';
      cover.style.cssText = 'display:block;width:100%;height:auto;margin:24px 0;border-radius:16px;background:#fff';
    }
    const blocks = {
      cover,
      video: el('event-video'),
      text: el('event-detail-body'),
      works: renderWorks(event),
      photos: el('event-gallery'),
    };
    const order = Array.isArray(event.sections) && event.sections.length ? event.sections : ['video', 'text', 'photos'];
    host.replaceChildren();
    for (const name of order) {
      const node = blocks[name];
      if (!node) continue;
      if (name === 'text' && !event.body) { node.hidden = true; continue; }
      if (name === 'text') node.hidden = false;
      if (name === 'photos') {
        const head = document.createElement('div');
        head.className = 'event-section-head';
        head.innerHTML = '<span class="event-section-kicker">现场</span><h2>这一天，他们是这样度过的</h2>';
        if (event.galleryHeading) head.querySelector('h2').textContent = event.galleryHeading;
        host.append(head);
      }
      host.append(node);
    }
    renderGallery(event, poster);
  }

  function render(event, real = false) {
    el('general-event').hidden = false;
    el('event-detail-title').textContent = event.title;
    el('event-detail-meta').textContent = real ? (event.date || metadata(event)) : event.meta;
    el('event-detail-summary').textContent = real
      ? (event.summary || (event.body ? event.body.slice(0, 120) : '活动介绍待补充。'))
      : event.summary;
    el('event-detail-body').textContent = real ? (event.body || '') : event.body;
    document.title = `${event.title}｜少年创想家`;

    if (!real) {
      const gallery = el('event-gallery');
      if (gallery) gallery.hidden = true;
      const video = el('event-video');
      if (video) video.hidden = true;
      return;
    }

    document.body.classList.add('is-recap');
    const poster = renderVideo(event);
    renderSections(event, poster);

    const article = httpsUrl(event.articleUrl, 'mp.weixin.qq.com');
    const signup = !event.cancelled && !event.postponed && Date.now() < event.start ? httpsUrl(event.signupUrl) : '';
    const articleLink = el('event-article');
    const signupLink = el('event-signup');
    const resources = httpsUrl(event.resourcesUrl);
    articleLink.hidden = !article && !resources;
    signupLink.hidden = !signup;
    if (article || resources) {
      articleLink.href = article || resources;
      if (!article) articleLink.textContent = event.id === 'camp-2026-12-26' ? '打开课程课件' : '查看活动资料';
    }
    if (signup) signupLink.href = signup;
    const submission = httpsUrl(event.submissionUrl);
    if (submission) {
      const link = document.createElement('a');
      link.className = 'ghost';
      link.href = submission;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = '提交我的作品';
      el('event-detail-actions').append(link);
    }

    const audio = httpsUrl(event.audioUrl);
    const player = el('event-detail-audio');
    player.hidden = !audio;
    if (audio) player.src = audio;
  }

  async function readPastEvents() {
    if (standalone) {
      try {
        return JSON.parse(el('offline-past-events')?.textContent || '{}').events || [];
      } catch { return []; }
    }
    try {
      const response = await fetch('./data/past-events.json', { headers: { Accept: 'application/json' }, signal: window.AbortSignal?.timeout?.(10000) });
      if (!response.ok) throw new Error('往期活动读取失败');
      const result = await response.json();
      return Array.isArray(result.events) ? result.events : [];
    } catch { return []; }
  }

  /* 单场详情：data/events/<slug>.json（build-events-from-base.mjs 生成），
     比首页索引多正文、作品和区块顺序；没有就退回索引里的精简版。 */
  async function readDetail(slug) {
    if (standalone) return null;
    try {
      const response = await fetch(`./data/events/${encodeURIComponent(slug)}.json`, { headers: { Accept: 'application/json' }, signal: window.AbortSignal?.timeout?.(10000) });
      if (!response.ok) return null;
      return await response.json();
    } catch { return null; }
  }

  async function load() {
    const params = new URLSearchParams(location.search);
    const sample = params.get('sample');
    if (sample && samples[sample]) {
      render(samples[sample]);
      return;
    }
    const pathMatch = location.pathname.match(/\/events\/([^/]+)\/?$/);
    const slug = params.get('slug') || (pathMatch ? decodeURIComponent(pathMatch[1]) : '');
    if (!slug) {
      render(samples.recap);
      return;
    }

    let cached = null;
    try { cached = JSON.parse(el('event-snapshot')?.textContent || '{}')[slug]; } catch {}
    if (cached?.id === slug) {
      render(cached, true);
      return;
    }
    const detail = await readDetail(slug);
    if (detail?.id === slug) {
      render(detail, true);
      return;
    }

    const past = await readPastEvents();
    const history = past.find((item) => item.id === slug);
    if (history) {
      render(history, true);
      return;
    }

    if (staticHosting) {
      el('event-detail-title').textContent = '暂时找不到这个活动';
      el('event-detail-meta').textContent = '内容不可用或活动尚未发布';
      el('event-detail-summary').textContent = '请返回活动列表查看当前公开的内容。';
      el('event-detail-body').textContent = '';
      return;
    }

    try {
      const response = await fetch('/api/events', { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error('活动读取失败');
      const result = await response.json();
      const event = Array.isArray(result.events) ? result.events.find((item) => item.id === slug) : null;
      if (!event) throw new Error('活动不存在');
      render(event, true);
    } catch {
      el('event-detail-title').textContent = '暂时找不到这个活动';
      el('event-detail-meta').textContent = '内容不可用或活动尚未发布';
      el('event-detail-summary').textContent = '请返回活动列表查看当前公开的内容。';
      el('event-detail-body').textContent = '';
    }
  }

  const lightbox = el('event-lightbox');
  if (lightbox) {
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) lightbox.close();
    });
  }
  el('event-lightbox-close')?.addEventListener('click', () => lightbox?.close());

  load();
})();
