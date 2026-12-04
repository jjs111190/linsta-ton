/* 마지막 체온 — 홈 */

import {
  loadSeries, statusOf, fmtDate, fmtTime, countdown, nextRelease,
  latestReleased, pad2, esc, initReveal, initTopbar, getLastRead
} from './app.js';

const $ = (sel, root = document) => root.querySelector(sel);

initReveal();
initTopbar();

let data = null;

(async function boot(){
  try {
    data = await loadSeries();
  } catch (err) {
    console.error('[linsta-toon] 데이터 로드 실패', err);
    $('#load-error')?.removeAttribute('hidden');
    $('#episode-list')?.setAttribute('hidden', '');
    $('#ticker')?.setAttribute('hidden', '');
    return;
  }

  renderCharacters(data.characters || []);
  renderEpisodes(data.episodes);
  setupHero();
  startTicker();
})();

/* ── 등장인물 ─────────────────────────────────────────────── */

function renderCharacters(list){
  const box = $('#characters-list');
  if (!box || !list.length) return;

  box.innerHTML = list.map((c) => `
    <article class="char">
      <div class="char__img" style="background-image:url('${esc(c.image)}')">
        <div class="char__label">
          <span class="char__role">${esc(c.role)}</span>
          <span class="char__name">${esc(c.name)}</span>
        </div>
      </div>
      <div class="char__body">
        <p class="char__desc">${esc(c.desc)}</p>
        <p class="char__quote">${esc(c.quote)}</p>
      </div>
    </article>
  `).join('');
}

/* ── 회차 목록 ────────────────────────────────────────────── */

function renderEpisodes(eps){
  const box = $('#episode-list');
  if (!box || !eps.length) return;

  const now = Date.now();
  const latest = latestReleased(eps, now);

  box.innerHTML = eps.map((e) => {
    const st = statusOf(e, now);
    const isNew = latest && latest.ep === e.ep;
    const soon = !st.released;
    const cls = ['ep', soon ? 'is-soon' : 'is-open', isNew ? 'is-new' : ''].filter(Boolean).join(' ');
    const badge = isNew ? 'NEW' : (soon ? '예고' : '공개');
    const meta = soon
      ? `${fmtDate(e.release)} ${fmtTime(e.release)} 공개 예정`
      : `${fmtDate(e.release)} 공개`;

    return `
      <a class="${cls}" href="viewer.html?ep=${e.ep}" data-ep="${e.ep}">
        <span class="ep__thumb"><span class="ep__num">${pad2(e.ep)}</span></span>
        <span class="ep__body">
          <span class="ep__no">${e.ep}화</span>
          <span class="ep__title">${esc(e.title)}</span>
          <span class="ep__meta">${meta}</span>
        </span>
        <span class="ep__side">
          <span class="ep__badge">${badge}</span>
          <svg class="ep__arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
        </span>
      </a>
    `;
  }).join('');

  const hint = $('#episode-hint');
  if (hint){
    const first = eps[0].ep;
    const last = eps[eps.length - 1].ep;
    hint.textContent = `${first}~${last}화 · ${data.series.schedule || '매일 오후 2시'}`;
  }
}

/* ── 히어로 CTA · 카운트다운 ─────────────────────────────── */

function setupHero(){
  const eps = data.episodes;
  if (!eps.length) return;

  const now = Date.now();
  const latest = latestReleased(eps, now);
  const lastRead = getLastRead();
  const known = lastRead && eps.some((e) => e.ep === lastRead);

  const target = known ? lastRead : (latest ? latest.ep : eps[0].ep);
  const cta = $('#hero-cta');
  const label = $('#hero-cta-label');
  const topCta = $('#topbar-cta');

  if (cta) cta.href = `viewer.html?ep=${target}`;
  if (topCta){
    topCta.href = `viewer.html?ep=${target}`;
    topCta.textContent = known ? `${target}화 이어보기` : `${target}화 보기`;
  }
  if (label) label.textContent = known ? `${target}화 이어보기` : `${target}화 보기`;
}

function startTicker(){
  const labelEl = $('#ticker-label');
  const timeEl = $('#ticker-time');
  if (!labelEl || !timeEl) return;

  const tick = () => {
    const now = Date.now();
    const next = nextRelease(data.episodes, now);

    if (!next){
      labelEl.textContent = '전편 공개 완료';
      timeEl.textContent = `${data.episodes.length}/${data.episodes.length}`;
      timeEl.classList.remove('is-live');
      return;
    }

    labelEl.textContent = `${next.ep}화 공개까지`;
    timeEl.textContent = countdown(Date.parse(next.release) - now);
    timeEl.classList.toggle('is-live', Date.parse(next.release) - now < 3600 * 1000);
  };

  tick();
  setInterval(tick, 1000);
}
