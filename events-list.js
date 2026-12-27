// Native fragment navigation can wait for unrelated deferred scripts.
      if (location.hash === '#events' && scrollY === 0 &&
          performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
        document.getElementById('events').scrollIntoView({ behavior: 'instant' });
      }
      (() => {
        const el = (id) => document.getElementById(id);
        const standalone = location.protocol === 'file:' || document.documentElement.hasAttribute('data-standalone-demo');

        /* 活动卡片读两份数据：
           ./data/events.json —— 飞书活动表同步生成（site/tools/sync-feishu-events.mjs），只放近期场次；
           ./data/past-events.json —— 往期回顾，人工/素材工作流维护，带现场照片和视频号链接。
           有 photos 的往期活动点开进站内回顾页，没有的按链接直跳。 */
        function eventHref(event) {
          if (event.id && Array.isArray(event.photos) && event.photos.length) {
            return (standalone ? './event-demo.html?slug=' : './event.html?slug=') + encodeURIComponent(event.id);
          }
          return event.channelsUrl || event.href || event.articleUrl || event.signupUrl || '';
        }

        function timeLabel(value) {
          if (!value) return '';
          return new Intl.DateTimeFormat('zh-CN', {
            timeZone: 'Asia/Shanghai', year: 'numeric', month: 'long', day: 'numeric',
          }).format(new Date(value));
        }

        function metadata(event) {
          const flag = event.cancelled ? '已取消 · ' : event.postponed ? '时间待定 · ' : '';
          const start = timeLabel(event.start);
          const end = timeLabel(event.end ? event.end - 1 : null);
          const range = end && start !== end ? `${start} 至 ${end}` : start;
          return flag + range;
        }

        function eventCard(event) {
          const href = eventHref(event);
          const image = event.thumbnail || event.cover || event.image || '';
          const item = document.createElement(href ? 'a' : 'div');
          item.className = 'event-item' + (image ? ' has-cover' : '') + (href ? '' : ' is-static');
          if (href) {
            item.href = href;
            const internal = event.sameTab || (event.id && Array.isArray(event.photos) && event.photos.length);
            if (!internal) {
              item.target = '_blank';
              item.rel = 'noopener noreferrer';
            }
          }

          if (image) {
            const cover = document.createElement('img');
            cover.className = 'event-cover';
            window.SiteMedia.defer(cover, image);
            cover.alt = `${event.title}封面`;
            cover.loading = 'lazy';
            cover.decoding = 'async';
            item.append(cover);
          }

          const meta = document.createElement('span');
          meta.className = 'event-date';
          meta.textContent = event.real ? event.date : metadata(event);

          const content = document.createElement('span');
          content.className = 'event-content';
          const title = document.createElement('strong');
          title.textContent = event.title;
          const excerpt = document.createElement('small');
          excerpt.textContent = event.real
            ? event.excerpt
            : [event.summary || '查看活动介绍与报名入口。', event.location].filter(Boolean).join(' · ');
          content.append(title, excerpt);

          const arrow = document.createElement('span');
          arrow.className = 'event-read';
          arrow.setAttribute('aria-hidden', 'true');
          arrow.innerHTML = '<svg width="18" height="18" viewBox="0 0 16 16" fill="none"><path d="M4.5 11.5L11.5 4.5M11.5 4.5H6M11.5 4.5V10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

          item.append(meta, content, arrow);
          return item;
        }

        function emptyNotice(text) {
          const note = document.createElement('p');
          note.className = 'event-empty';
          note.textContent = text;
          return note;
        }

        function renderPast(history, past, failed = false) {
          /* 往期回顾按日期倒序（新的在前）。数据里的 date 是「2026年11月29日」，
             没有 start/end，所以单独取年月日排序，避免依赖 JSON 里的数组顺序。 */
          const historyKey = (item) => {
            const guess = String(item.date || '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/)
              || String(item.id || '').match(/(\d{4})-(\d{2})-(\d{2})/);
            return guess ? `${guess[1]}${String(guess[2]).padStart(2, '0')}${String(guess[3]).padStart(2, '0')}` : '';
          };
          const orderedHistory = [...history].sort((a, b) => historyKey(b).localeCompare(historyKey(a)));

          const allPast = [...orderedHistory, ...past];
          const next = allPast.length
            ? allPast.map(eventCard)
            : [emptyNotice(failed ? '往期活动暂时无法加载，请刷新重试。' : '还没有公开的活动回顾。')];
          const list = el('past');
          if (next.length === list.children.length && next.every((node, i) => node.isEqualNode(list.children[i]))) return;
          list.replaceChildren(...next);
        }

        async function readEvents(path) {
          if (document.documentElement.hasAttribute('data-static-hosting')) {
            return path.endsWith('/past-events.json')
              ? {events: JSON.parse(el('past-snapshot').textContent)}
              : JSON.parse(el('upcoming-snapshot').textContent);
          }
          const response = await fetch(path, {
            headers: { Accept: 'application/json' },
            signal: window.AbortSignal?.timeout?.(10000),
          });
          if (!response.ok) throw new Error(path);
          const data = await response.json();
          if (!Array.isArray(data.events)) throw new Error(path);
          return data;
        }

        function loadEvents() {
          if (standalone) {
            let history = [];
            try {
              history = JSON.parse(el('offline-past-events')?.textContent || '{}').events || [];
            } catch { history = []; }
            el('upcoming').replaceChildren(emptyNotice('近期暂无公开场次，新一期排期会在这里和公众号同步。'));
            renderPast(history, []);
            return;
          }

          let history = JSON.parse(el('past-snapshot').textContent);
          renderPast(history, []);
          let past = [];
          let historyFailed = false;

          readEvents('./data/past-events.json').then((data) => {
            history = data.events;
            renderPast(history, past);
          }, () => {
            historyFailed = true;
            if (!history.length) renderPast(history, past, true);
          });

          readEvents('./data/events.json').then(({ events, generatedAt }) => {
            const near = [];
            const now = Date.now();
            for (const event of events) {
              (event.cancelled || (event.end && now >= event.end) ? past : near).push(event);
            }
            near.sort((a, b) => (a.start || Infinity) - (b.start || Infinity));
            past.sort((a, b) => (b.end || 0) - (a.end || 0));
            el('upcoming').replaceChildren(...(near.length
              ? near.map(eventCard)
              : [emptyNotice('近期暂无公开场次，新一期排期会在这里和公众号同步。')]));
            if (events.length) {
              const stamp = new Date(generatedAt);
              el('event-source').textContent = '活动信息来自团队活动表'
                + (Number.isNaN(stamp.getTime()) ? '' : `，更新于 ${timeLabel(stamp)}`) + '。';
            }
            if (past.length) renderPast(history, past, historyFailed);
          }, () => {
            el('upcoming').replaceChildren(emptyNotice('近期活动暂时无法加载，请刷新重试。'));
          });
        }

        function initEventFilter() {
          const buttons = [...document.querySelectorAll('.filter-btn')];
          const pill = document.querySelector('.filter-pill');
          const columns = [...document.querySelectorAll('.event-column')];
          buttons.forEach((button, index) => {
            button.addEventListener('click', () => {
              const filter = button.dataset.filter;
              buttons.forEach((item) => {
                const on = item === button;
                item.classList.toggle('is-active', on);
                item.setAttribute('aria-selected', String(on));
              });
              if (pill) pill.style.transform = `translateX(${index * 100}%)`;
              columns.forEach((column) => {
                column.hidden = filter !== 'all' && column.dataset.group !== filter;
              });
            });
          });
        }

        initEventFilter();
        loadEvents();
      })();
