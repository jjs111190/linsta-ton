/* 마지막 체온 — 세로 스크롤 뷰어 */

import {
  loadSeries, statusOf, fmtDate, fmtTime, countdown, pad2, esc, setLastRead
} from './app.js';

const $ = (sel, root = document) => root.querySelector(sel);
const params = new URLSearchParams(location.search);
const requested = parseInt(params.get('ep') || '1', 10);

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const BG_CYCLE = ['assets/img/cover.jpg', 'assets/img/seojin.jpg', 'assets/img/hayeon.jpg'];

(async function boot(){
  let data;
  try {
    data = await loadSeries();
  } catch (err) {
    console.error('[linsta-toon] 데이터 로드 실패', err);
    $('#cuts').innerHTML = `
      <section class="cut cut--text"><div class="cut__inner">
        <p class="cut__label">ERROR</p>
        <p class="cut__text">회차 정보를 불러오지 못했습니다. 잠시 후 새로고침하거나 <a href="./">회차 목록</a>으로 돌아가 주세요.</p>
      </div></section>`;
    return;
  }

  const eps = data.episodes;
  if (!eps.length){
    $('#cuts').innerHTML = `<section class="cut cut--text"><div class="cut__inner">
      <p class="cut__text">아직 등록된 회차가 없습니다.</p></div></section>`;
    return;
  }

  const ep = eps.find((e) => e.ep === requested) || eps[0];
  const idx = eps.indexOf(ep);
  const prev = eps[idx - 1] || null;
  const next = eps[idx + 1] || null;
  const st = statusOf(ep);

  document.title = `${ep.ep}화 · ${ep.title} — 마지막 체온`;
  document.querySelector('meta[name="description"]')
    ?.setAttribute('content', `${ep.ep}화 ${ep.title}. ${ep.summary || ''}`);

  $('#bar-ep').textContent = `${ep.ep}화`;
  $('#bar-title').textContent = ep.title;

  const cuts = $('#cuts');

  if (st.released && st.hasImages){
    /* 실제 컷 이미지: 위에서 아래로 끊김 없이 */
    cuts.classList.add('is-strip');
    cuts.innerHTML = `<div class="strip">${
      st.images.map((src, i) => `<img src="${esc(src)}" alt="${ep.ep}화 ${i + 1}번째 컷"${i < 2 ? '' : ' loading="lazy"'} decoding="async">`).join('')
    }</div>`;
    setLastRead(ep.ep);
  } else {
    cuts.innerHTML = teaserHTML(data.series, ep, st);
  }

  renderNav(ep, prev, next, st);
  startPreviewCountdown(ep, st);
  initProgressBar();
  initKeyboard(prev, next);
  window.scrollTo(0, 0);
})();

/* ── 예고 컷 ─────────────────────────────────────────────── */

function teaserHTML(series, ep, st){
  const bg = BG_CYCLE[(ep.ep - 1) % BG_CYCLE.length];
  const when = `${fmtDate(ep.release)} ${fmtTime(ep.release)}`;
  const title = esc(series.title || '마지막 체온');

  const notice = st.released
    ? {
        eyebrow: 'STAND BY',
        heading: '이미지를 준비하고 있습니다.',
        count: '잠시 후 다시 확인해 주세요.',
        note: '이미지가 등록되면 이 페이지에서 바로 열립니다.'
      }
    : {
        eyebrow: 'PREVIEW',
        heading: `${ep.ep}화는 ${when}에 열립니다.`,
        count: '',
        note: `매일 오후 2시 · ${series.status || '8부작 완결'} · @${esc(series.author || 'linsta_toon')}`
      };

  return `
    <section class="cut cut--cover">
      <div class="cut__bg" style="background-image:url('${bg}')" aria-hidden="true"></div>
      <div class="cut__inner">
        <p class="cut__eyebrow"><span class="dot"></span>${title} · ${st.released ? '공개' : '예고'}</p>
      </div>
      <div class="cut__inner">
        <p class="cut__no">${pad2(ep.ep)}</p>
        <h1>${esc(ep.title)}</h1>
        <p class="cut__meta">${when} ${st.released ? '공개' : '공개 예정'}</p>
        <span class="cut__tag">${st.released ? '이미지 준비 중' : '다음 화 예고'}</span>
      </div>
    </section>

    <section class="cut cut--quote">
      <div class="cut__inner">
        <p class="cut__eyebrow"><span class="dot"></span>EP.${pad2(ep.ep)} · ${esc(ep.title)}</p>
        <p class="cut__quote">“${esc(ep.quote || '')}”</p>
        <div class="cut__rule" aria-hidden="true"></div>
      </div>
    </section>

    <section class="cut cut--band" aria-hidden="true">
      <div class="cut__bg" style="background-image:url('${BG_CYCLE[ep.ep % BG_CYCLE.length]}')"></div>
    </section>

    <section class="cut cut--text">
      <div class="cut__inner">
        <p class="cut__label">줄거리</p>
        <p class="cut__text">${esc(ep.summary || '')}</p>
      </div>
    </section>

    <section class="cut cut--notice">
      <div class="cut__inner">
        <p class="cut__eyebrow" style="justify-content:center"><span class="dot"></span>${notice.eyebrow}</p>
        <h2 class="cut__title">${notice.heading}</h2>
        <p class="cut__count" id="cut-count">${notice.count}</p>
        <div class="cut__actions">
          <a class="btn btn--primary btn--small" href="./">회차 목록</a>
          <a class="btn btn--ghost btn--small" href="https://www.instagram.com/${esc(series.author || 'linsta_toon')}/" target="_blank" rel="noopener">인스타그램</a>
        </div>
        <p class="cut__note">${notice.note}</p>
      </div>
    </section>
  `;
}

/* ── 예고 카운트다운 ─────────────────────────────────────── */

function startPreviewCountdown(ep, st){
  const el = $('#cut-count');
  if (!el || st.released) return;
  const target = Date.parse(ep.release);
  const tick = () => {
    const left = target - Date.now();
    el.textContent = left > 0 ? `남은 시간 ${countdown(left)}` : '곧 공개됩니다';
  };
  tick();
  setInterval(tick, 1000);
}

/* ── 이전/다음/목록 ──────────────────────────────────────── */

function renderNav(ep, prev, next, st){
  const nav = $('#epnav');
  if (!nav) return;

  let hint;
  if (next){
    const nextSt = statusOf(next);
    hint = nextSt.released
      ? `다음 화 · ${next.ep}화 「${next.title}」`
      : `다음 화 · ${next.ep}화는 ${fmtDate(next.release)} ${fmtTime(next.release)}에 열립니다`;
  } else {
    hint = '마지막 화입니다 · 완결';
  }
  if (!st.released){
    hint = `${ep.ep}화는 ${fmtDate(ep.release)} ${fmtTime(ep.release)}에 열립니다 · ${hint}`;
  }

  nav.innerHTML = `
    <p class="epnav__hint">${esc(hint)}</p>
    <div class="epnav__row">
      <a class="epnav__btn${prev ? '' : ' is-off'}" href="${prev ? `viewer.html?ep=${prev.ep}` : '#'}" ${prev ? '' : 'aria-disabled="true" tabindex="-1"'}>
        <small>이전화</small>
        <span>${prev ? `${prev.ep}화 · ${esc(prev.title)}` : '첫 화'}</span>
      </a>
      <a class="epnav__btn epnav__btn--list" href="./" aria-label="회차 목록">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h16"/>
        </svg>
      </a>
      <a class="epnav__btn epnav__btn--next${next ? '' : ' is-off'}" href="${next ? `viewer.html?ep=${next.ep}` : '#'}" ${next ? '' : 'aria-disabled="true" tabindex="-1"'}>
        <small>다음화</small>
        <span>${next ? `${next.ep}화 · ${esc(next.title)}` : '마지막 화'}</span>
      </a>
    </div>
  `;
}

/* ── 읽기 진행률 · 상단바 ────────────────────────────────── */

function initProgressBar(){
  const bar = $('#progress');
  const topbar = $('#reader-bar');
  if (!bar) return;

  let lastY = window.scrollY;

  const onScroll = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(100, Math.max(0, (y / max) * 100)) : 0;
    bar.style.width = p.toFixed(2) + '%';

    if (topbar){
      if (y > lastY + 8 && y > 90) topbar.classList.add('is-hidden');
      else if (y < lastY - 8 || y < 60) topbar.classList.remove('is-hidden');
    }
    lastY = y;
  };

  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
}

/* ── 키보드 ──────────────────────────────────────────────── */

function initKeyboard(prev, next){
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowLeft' && prev) location.href = `viewer.html?ep=${prev.ep}`;
    if (e.key === 'ArrowRight' && next) location.href = `viewer.html?ep=${next.ep}`;
  });
}
