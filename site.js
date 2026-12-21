(() => {
  const el = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* LeiBox CardSwap: four real project images, no outer demo frame. */
  function initHeroCardSwap() {
    const host = el('hero-card-swap');
    if (!host || !window.CardSwap?.mount) return;
    const poster = host.querySelector('.hero-photo');
    const artwork = new Image();
    artwork.src = './assets/work-racer.jpg';
    const showCards = () => mountCards(host, poster, artwork.naturalWidth ? artwork.src : poster.querySelector('img').src);
    artwork.decode().then(showCards, showCards);
  }

  function mountCards(host, poster, firstImage) {
    window.CardSwap.mount(host, {
      auto: false,
      height: 350,
      cards: [
        { title: '卡丁车小游戏 · 第一期学员作品', src: firstImage },
        { title: '太阳系探索任务 · 第一期学员作品', src: './assets/work-solar-system.jpg' },
        { title: '拍照背单词卡 · 第一期学员作品', src: './assets/work-word-cards.jpg' },
        { title: '下一件作品 · 敬请期待', src: './assets/work-soon.svg' },
      ],
    });
    const surface = host.querySelector('[data-motion-surface]');
    const scene = surface?.shadowRoot?.querySelector('.csw-scene');
    if (scene) {
      scene.style.background = 'transparent';
      poster?.remove();
    }
  }

  function initHeroOcean() {
    const host = el('idea-ocean');
    if (!host || !window.AsciiSharks) return;
    const ocean = window.AsciiSharks.mount(host, {
      height: host.parentElement.clientHeight, showComposer: true,
      fishCount: 100, sharks: [{kind: 'hammerhead', size: 1}, {kind: 'classic', size: .8}],
      onSubmit: () => {
        document.dispatchEvent(new Event('open-support-consultation'));
      },
    });
    const root = ocean.root;
    root.querySelector('.ao-title').textContent = '你想做出什么？';
    const input = root.querySelector('.ao-input');
    input.placeholder = '比如，做一个会游动的海洋世界…';
    input.setAttribute('aria-label', '写下你的作品想法');
    root.querySelector('.ao-send').setAttribute('aria-label', '发送作品想法');
    root.querySelector('.ao-hint').textContent = '发送后可添加许老师微信咨询';
    root.querySelector('.ao-history-wrap').hidden = true;
    root.querySelector('.ao-add').hidden = true;
    root.querySelector('.ao-voice').hidden = true;
    root.querySelector('canvas').setAttribute('aria-label', '字符鲨鱼与鱼群。移动指针或轻点水面可与鱼群互动，空格暂停。');
    const style = document.createElement('style');
    style.textContent = '.ao-scene{--ao-bg:#f7faff}.ao-title{font-family:inherit;font-size:clamp(23px,3vw,32px);margin-bottom:14px}.ao-composer{top:65%;bottom:auto;transform:translateX(-50%);width:calc(100% - 40px);max-width:580px}.ao-history-wrap{display:none!important}@media(max-width:960px){.ao-composer{top:var(--composer-mobile-top,420px);bottom:auto}}.ao-form{background:#ffffffed}.ao-canvas{touch-action:pan-y}.ao-haze{display:none!important}';
    root.append(style);
    const updateOceanLayout = () => {
      const copy = document.querySelector('.hero-copy');
      const grid = document.querySelector('.hero-grid');
      const sticky = host.parentElement;
      const object = el('hero-object');
      const extra = window.matchMedia('(max-width: 960px)').matches && object ? object.offsetHeight + 46 : 0;
      /* 手机端品牌标放在文案和输入框之间：输入框整体下移 logo 高度，首屏栅格间距一起让开。 */
      sticky.style.setProperty('--composer-mobile-top', (grid.offsetTop + copy.offsetTop + copy.offsetHeight + 30 + extra) + 'px');
      grid.style.setProperty('--hero-grid-mobile-gap', (230 + extra) + 'px');
      ocean.update({height: host.parentElement.clientHeight});
    };
    new ResizeObserver(updateOceanLayout).observe(host.parentElement);
    updateOceanLayout();
  }

  /* 首屏中央的品牌标：粒子（默认）或玻璃，?hero=glass 切换。桌面和手机都挂，
     空闲时启动粒子，不等待其他资源。 */
  function initHeroObject() {
    const host = el('hero-object');
    if (!host) return;
    const compact = window.matchMedia('(max-width: 960px)');
    const variant = new URLSearchParams(location.search).get('hero') === 'glass' ? 'glass' : 'particle';
    let loaded = false;
    let mounted = null;
    const mount = () => {
      mounted?.destroy();
      mounted = window.HeroObject?.mount(host, { variant, src: host.querySelector('.hero-object-poster')?.src || './assets/brand-wave-512.png' }) || null;
    };
    const load = () => {
      if (loaded) return;
      loaded = true;
      const offlineBundle = el('offline-hero-object');
      if (offlineBundle) {
        const script = document.createElement('script');
        script.textContent = offlineBundle.textContent;
        document.head.append(script);
        mount();
        return;
      }
      const script = document.createElement('script');
      script.src = host.dataset.src;
      script.onload = mount;
      script.onerror = () => { host.dataset.state = 'error'; };
      document.head.append(script);
    };
    const schedule = () => {
      if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 800 });
      else setTimeout(load, 800);
    };
    /* 跨断点重挂：手机版粒子数按面积缩过，直接改成桌面尺寸会偏稀。 */
    compact.addEventListener('change', () => { if (loaded) mount(); });
    schedule();
  }

  function initCapabilityScenes() {
    if (!window.DeepAgentUI) return;
    const composer = window.DeepAgentUI.mountComposer(el('cap-composer'), {
      height: 280, models: ['创作练习'], selectedModel: '创作练习',
      onSubmit: () => {
        el('cap-feedback').textContent = '再想一想：谁会用它？怎样操作？做到什么就算成功？';
      },
    });
    const slider = window.DeepAgentUI.mountSlider(el('cap-effort'), {
      height: 280,
      onValueChange: (value) => {
        const labels = {simple: '简单 · 先试一个小步骤', medium: '中度 · 拆开问题，逐步检查', deep: '深度 · 多想几种方案，再比较'};
        el('effort-feedback').textContent = labels[value];
      },
    });
    for (const control of [composer, slider]) {
      const style = document.createElement('style');
      style.textContent = '.original-deep-agent-stage{padding:12px 8px;min-height:280px;background:transparent}.original-composer-container{max-width:100%}.original-deep-agent-stage button[aria-label="添加文件"],.original-deep-agent-stage button[aria-label^="Context"],.original-deep-agent-stage button[class~="max-w-full"][class~="whitespace-nowrap"]{display:none}';
      control.root.append(style);
    }
  }

  function loadCapabilityScenes() {
    const host = el('cap-composer');
    const section = host?.closest('.capability-chapter');
    if (!section) return;

    const load = () => {
      const script = document.createElement('script');
      const offlineBundle = el('offline-deep-agent');
      if (offlineBundle) {
        script.textContent = offlineBundle.textContent;
        document.head.append(script);
        initCapabilityScenes();
        return;
      }
      script.src = host.dataset.agentSrc;
      script.onload = initCapabilityScenes;
      script.onerror = () => {
        el('cap-feedback').textContent = '互动暂时无法加载，请刷新后再试。';
        el('effort-feedback').textContent = '互动暂时无法加载。';
      };
      document.head.append(script);
    };

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      load();
    }, {rootMargin: ['#events', '#contact'].includes(location.hash) ? '-110px 0px 0px' : '480px 0px'});
    observer.observe(section);
  }

  /* QR lightbox uses the already loaded thumbnail, including standalone demos. */
  function initQrLightbox() {
    const dialog = el('qr-dialog');
    const image = el('qr-lightbox-img');
    const note = el('qr-lightbox-note');
    if (!dialog) return;
    const sources = {
      support: { title: '添加许老师微信', alt: '许老师客服微信二维码', download: '少年创想家-许老师客服微信.jpg' },
      channels: { title: '关注视频号', alt: '老师视频号名片大图', download: '少年创想家-视频号.jpg' },
    };
    const open = (key, community = false) => {
      const source = sources[key];
      const thumbnail = document.querySelector('.qr-thumb[data-lightbox="' + key + '"] img');
      if (!source || !thumbnail) return;
      image.src = thumbnail.currentSrc || thumbnail.src;
      image.alt = source.alt;
      image.setAttribute('width', thumbnail.getAttribute('width'));
      image.setAttribute('height', thumbnail.getAttribute('height'));
      el('qr-lightbox-title').textContent = community
        ? '添加许老师微信，了解如何加入社群' : source.title;
      note.textContent = '长按图片可保存到相册或识别二维码；也可点击下方下载图片。';
      el('qr-download').href = image.src;
      el('qr-download').download = source.download;
      dialog.showModal();
    };
    document.querySelectorAll('.qr-thumb').forEach((button) => {
      button.addEventListener('click', () => open(button.dataset.lightbox));
    });
    document.querySelectorAll('[data-course-consult]').forEach(button => button.addEventListener('click', () => open('support', !!button.closest('[data-detail="community"]'))));
    document.addEventListener('open-support-consultation', () => {
      open('support');
      el('qr-lightbox-title').textContent = '添加许老师微信，聊聊你的作品想法';
      note.textContent = '长按保存或扫码添加，将你的想法发给老师，了解课程详情。';
    });
    el('qr-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }

  function initCopyButton() {
    const button = el('copy-link-btn');
    if (!button) return;
    const label = button.querySelector('.copy-label');
    let timer = 0;
    button.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(window.location.href); } catch {}
      label.textContent = '已复制链接';
      button.classList.add('is-copied');
      clearTimeout(timer);
      timer = setTimeout(() => {
        label.textContent = '复制本页链接';
        button.classList.remove('is-copied');
      }, 2000);
    });
  }

  function initNavigation() {
    const bar = el('scroll-bar');
    const sections = [...document.querySelectorAll('main > section[id]')];
    const links = [...document.querySelectorAll('.main-nav a')];
    const update = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      if (bar) bar.style.transform = `scaleX(${Math.min(1, Math.max(0, scrollY / max))})`;
      const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
      const current = atEnd ? sections.at(-1) : sections.filter((section) => section.getBoundingClientRect().top <= innerHeight * 0.35).at(-1) || sections[0];
      links.forEach((link) => {
        if (current && link.hash === `#${current.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    };
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
  }

  function initScrollMotion() {
    const { gsap, ScrollTrigger } = window;
    if (!gsap || !ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo('.split-left', { x: 18 }, { x: -18, ease: 'none', scrollTrigger: { trigger: '.manifesto-chapter', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.fromTo('.split-right', { x: -18 }, { x: 18, ease: 'none', scrollTrigger: { trigger: '.manifesto-chapter', start: 'top bottom', end: 'bottom top', scrub: true } });

      gsap.fromTo('.manifesto-inner', {y: 26}, {
        y: 0, ease: 'none',
        scrollTrigger: {trigger: '#manifesto', start: 'top bottom', end: 'top 40%', scrub: true},
      });
      gsap.to('.hero-grid', {
        opacity: 0, y: -46, scale: .97, ease: 'none',
        scrollTrigger: {trigger: '#manifesto', start: 'top 88%', end: 'top 42%', scrub: .45},
      });
      /* The object mounts after this runs, so its CSS opacity is still 0 here; pin the start values explicitly.
         x/y start at 0 because the mark is centred by CSS margins, not by a translate GSAP would have to decode. */
      gsap.fromTo('.hero-object', {opacity: 1, x: 0, y: 0, scale: 1}, {
        opacity: 0, x: 0, y: -46, scale: .97, ease: 'none', immediateRender: false,
        scrollTrigger: {trigger: '#manifesto', start: 'top 88%', end: 'top 42%', scrub: .45},
      });
      gsap.to('.hero-stage', {
        y: -32, rotation: -1, ease: 'none',
        scrollTrigger: {trigger: '.hero-chapter', start: 'top top', end: 'bottom top', scrub: .5},
      });
      gsap.fromTo('.ink-line', {opacity: .3, y: 10}, {
        opacity: 1, y: 0, stagger: .22, ease: 'none',
        scrollTrigger: {trigger: '.ink-statement', start: 'top 85%', end: 'bottom 55%', scrub: .4},
      });

      const reveals = [
        ['.program-list .program-row', '.program-list', 0.06],
        ['.mentor-card', '.mentor-grid', 0.08],
        ['.cap-item', '.capability-strip', 0.09],
        ['.contact-card, .qr-card', '.contact-options', 0.08],
      ];
      for (const [selector, trigger, stagger] of reveals) {
        const nodes = [...document.querySelectorAll(selector)];
        if (!nodes.length) continue;
        gsap.from(nodes, {
          y: 18, opacity: 0, duration: 0.55, stagger, ease: 'power3.out', clearProps: 'transform,opacity',
          scrollTrigger: { trigger, start: 'top 88%', once: true },
        });
      }
    });
  }


  // Keep static posters usable while optional animations download.
  function enhanceHero() {
    const load = (host, available, mount) => {
      if (available) return mount();
      if (!host?.dataset.src) return;
      const script = document.createElement('script');
      script.src = host.dataset.src;
      script.fetchPriority = 'auto';
      script.onload = mount;
      document.head.append(script);
    };
    load(el('hero-card-swap'), window.CardSwap, initHeroCardSwap);
    load(el('idea-ocean'), window.AsciiSharks, initHeroOcean);
    initHeroObject();
  }

  if (location.hash && location.hash !== '#top' && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      enhanceHero();
    });
    observer.observe(el('top'));
  } else {
    enhanceHero();
  }
  loadCapabilityScenes();
  initQrLightbox();
  initCopyButton();
  initNavigation();
  if (window.gsap && window.ScrollTrigger) initScrollMotion();
  else document.addEventListener('DOMContentLoaded', initScrollMotion, { once: true });
})();
