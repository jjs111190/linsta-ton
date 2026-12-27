/* LINSTA TOON — 세로 스크롤 뷰어
   viewer.html?series=last-warmth&ep=1
   viewer.html?ep=1  (기존 공유 링크 · 대표 작품으로 열림) */

import {
  loadCatalog, loadEpisodes, findSeries, episodesFor,
  statusOf, timingOf, fmtDate, fmtTime, countdown, pad2, esc, setLastRead
} from './app.js';

const $ = (sel, root = document) => root.querySelector(sel);

const params = new URLSearchParams(location.search);
const requestedEp = parseInt(params.get('ep') || '1', 10);
const requestedSeries = params.get('series');

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const BG_CYCLE = ['assets/img/cover.jpg', 'assets/img/seojin.jpg', 'assets/img/hayeon.jpg'];

/** 작품별 예고 배경 — 작품 배너·표지·등장인물 이미지를 돌려 쓴다. */
function bgCycleFor(series){
  const list = [];
  if (series && series.banner) list.push(series.banner);
  if (series && series.cover && !list.includes(series.cover)) list.push(series.cover);
  for (const c of (series && series.characters) || []){
    if (c.image && !list.includes(c.image)) list.push(c.image);
  }
  return list.length ? list : BG_CYCLE;
}

(async function boot(){
  let catalog, episodesMap;
  try {
    [catalog, episodesMap] = await Promise.all([loadCatalog(), loadEpisodes()]);
  } catch (err){
    console.error('[linsta-toon] 데이터 로드 실패', err);
    $('#cuts').innerHTML = `
      <section class="cut cut--text"><div class="cut__inner">
        <p class="cut__label">ERROR</p>
        <p class="cut__text">회차 정보를 불러오지 못했습니다. 잠시 후 새로고침하거나 <a href="./">작품 목록</a>으로 돌아가 주세요.</p>
      </div></section>`;
    return;
  }

  const series = requestedSeries
    ? catalog.series.find((s) => s.id === requestedSeries)
    : (catalog.series.find((s) => s.featured) || catalog.series[0]);

  if (!series){
    $('#cuts').innerHTML = `<section class="cut cut--text"><div class="cut__inner">
      <p class="cut__text">요청한 작품을 찾을 수 없습니다. <a href="./">작품 목록</a>으로 돌아가 주세요.</p></div></section>`;
    return;
  }

  const seriesUrl = `series.html?id=${encodeURIComponent(series.id)}`;
  const back = $('#bar-back');
  if (back) back.href = seriesUrl;

  const eps = episodesFor(episodesMap, series.id);
  if (!eps.length){
    renderComingSoon(series, seriesUrl);
    return;
  }

  const ep = eps.find((e) => e.ep === requestedEp) || eps[0];
  const idx = eps.indexOf(ep);
  const prev = eps[idx - 1] || null;
  const next = eps[idx + 1] || null;
  const st = statusOf(ep);

  document.title = `${ep.ep}화 · ${ep.title} — ${series.title}`;
  const desc = `${series.title} ${ep.ep}화 ${ep.title}. ${ep.summary || ''}`;
  document.querySelector('meta[name="description"]')?.setAttribute('content', desc);
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', `${series.title} ${ep.ep}화 — LINSTA TOON`);
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', desc);
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.href = `https://jjs111190.github.io/linsta-ton/viewer.html?series=${encodeURIComponent(series.id)}&ep=${ep.ep}`;

  $('#bar-ep').textContent = `${ep.ep}화`;
  $('#bar-title').textContent = ep.title;

  const cuts = $('#cuts');

  if (st.released && st.hasImages){
    /* 실제 컷 이미지: 위에서 아래로 끊김 없이 */
    cuts.classList.add('is-strip');
    /* 각 컷을 보호 오버레이(워터마크)로 감싼다 — 우클릭·길게 눌러 저장 차단 */
    cuts.innerHTML = `<div class="strip">${
      st.images.map((src, i) => `<figure class="cutwrap">
        <img src="${esc(src)}" alt="${esc(series.title)} ${ep.ep}화 ${i + 1}번째 컷" draggable="false"${i < 2 ? '' : ' loading="lazy"'} decoding="async">
        <span class="cutwrap__veil" aria-hidden="true"></span>
      </figure>`).join('')
    }</div>`
    setLastRead(series.id, ep.ep);
  } else {
    cuts.innerHTML = teaserHTML(series, ep, st, seriesUrl);
  }

  renderNav(series, ep, prev, next, st, seriesUrl);
  startPreviewCountdown(ep, st);
  initProgressBar();
  initKeyboard(prev, next, series.id);
  initCopyGuard();
  window.scrollTo(0, 0);
})();

/* ── 연재 예정 작품 ──────────────────────────────────────── */

function renderComingSoon(series, seriesUrl){
  document.title = `${series.title} — LINSTA TOON`;
  $('#bar-ep').textContent = series.statusLabel || '연재 예정';
  $('#bar-title').textContent = series.title;

  $('#cuts').innerHTML = `
    <section class="cut cut--notice">
      <div class="cut__inner">
        <p class="cut__eyebrow" style="justify-content:center"><span class="dot"></span>COMING SOON</p>
        <h2 class="cut__title">「${esc(series.title)}」은 연재 준비 중입니다.</h2>
        <p class="cut__count">${esc(series.genreLabel || '')}</p>
        <div class="cut__actions">
          <a class="btn btn--primary btn--small" href="${seriesUrl}">작품 정보</a>
          <a class="btn btn--ghost btn--small" href="./">전체 작품</a>
        </div>
        <p class="cut__note">${esc(series.schedule || '')} 첫 회차가 열리면 이곳에서 바로 볼 수 있습니다.</p>
      </div>
    </section>
  `;

  const nav = $('#epnav');
  if (nav){
    nav.innerHTML = `
      <p class="epnav__hint">아직 공개된 회차가 없습니다.</p>
      <div class="epnav__row">
        <a class="epnav__btn epnav__btn--list" href="./" aria-label="작품 목록">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
        </a>
      </div>
    `;
  }
}

/* ── 예고 컷 ─────────────────────────────────────────────── */

function teaserHTML(series, ep, st, seriesUrl){
  const BG = bgCycleFor(series);
  const bg = BG[(ep.ep - 1) % BG.length];
  const when = `${fmtDate(ep.release)} ${fmtTime(ep.release)}`;
  const title = esc(series.title || 'LINSTA TOON');
  const schedule = esc(series.schedule || '매일 오후 2시');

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
        note: `${schedule} · ${esc(series.genreLabel || '')} · @${esc(series.author || 'linsta_toon')}`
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
      <div class="cut__bg" style="background-image:url('${BG[ep.ep % BG.length]}')"></div>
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
          <a class="btn btn--primary btn--small" href="${seriesUrl}">작품 정보</a>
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

function renderNav(series, ep, prev, next, st, seriesUrl){
  const nav = $('#epnav');
  if (!nav) return;

  const url = `viewer.html?series=${encodeURIComponent(series.id)}&ep=`;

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
      <a class="epnav__btn${prev ? '' : ' is-off'}" href="${prev ? `${url}${prev.ep}` : '#'}" ${prev ? '' : 'aria-disabled="true" tabindex="-1"'}>
        <small>이전화</small>
        <span>${prev ? `${prev.ep}화 · ${esc(prev.title)}` : '첫 화'}</span>
      </a>
      <a class="epnav__btn epnav__btn--list" href="${seriesUrl}" aria-label="작품 정보 · 회차 목록">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h16"/>
        </svg>
      </a>
      <a class="epnav__btn epnav__btn--next${next ? '' : ' is-off'}" href="${next ? `${url}${next.ep}` : '#'}" ${next ? '' : 'aria-disabled="true" tabindex="-1"'}>
        <small>다음화</small>
        <span>${next ? `${next.ep}화 · ${esc(next.title)}` : '마지막 화'}</span>
      </a>
    </div>
    <a class="epnav__info" href="${seriesUrl}">「${esc(series.title)}」 작품 정보 · 등장인물 보기</a>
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

/* ── 컷 보호 (불펌 방지 보조) ─────────────────────────────── */

function initCopyGuard(){
  // 동적으로 그려진 컷에도 드래그 금지 속성을 한 번 더 고정
  document.querySelectorAll('.strip img').forEach((img) => {
    img.setAttribute('draggable', 'false');
    img.addEventListener('dragstart', (e) => e.preventDefault());
  });
  // 길게 누르기(모바일)로 컨텍스트 메뉴가 열리는 경로 차단
  document.querySelectorAll('.strip img, .cutwrap__veil').forEach((el) => {
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  });
}

/* ── 키보드 ──────────────────────────────────────────────── */

function initKeyboard(prev, next, seriesId){
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowLeft' && prev) location.href = `viewer.html?series=${encodeURIComponent(seriesId)}&ep=${prev.ep}`;
    if (e.key === 'ArrowRight' && next) location.href = `viewer.html?series=${encodeURIComponent(seriesId)}&ep=${next.ep}`;
  });
}
