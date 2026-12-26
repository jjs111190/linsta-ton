/* LINSTA TOON — 작품 상세 */

import {
  loadCatalog, loadEpisodes, findSeries, episodesFor, statusOf, timingOf,
  fmtDate, fmtTime, fmtDateShort, pad2, esc, getLastRead, initReveal
} from './app.js';

const $ = (sel, root = document) => root.querySelector(sel);

const params = new URLSearchParams(location.search);

(async function boot(){
  let catalog, episodesMap;
  try {
    [catalog, episodesMap] = await Promise.all([loadCatalog(), loadEpisodes()]);
  } catch (err){
    console.error('[linsta-toon] 데이터 로드 실패', err);
    renderError('작품 정보를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.');
    return;
  }

  const wanted = params.get('id');
  const series = wanted
    ? catalog.series.find((s) => s.id === wanted)
    : (catalog.series.find((s) => s.featured) || catalog.series[0]);

  if (!series){
    renderError(wanted ? '요청한 작품을 찾을 수 없습니다.' : '아직 등록된 작품이 없습니다.');
    return;
  }

  const episodes = episodesFor(episodesMap, series.id);
  render(series, episodes);
  document.title = `${series.title} — LINSTA TOON`;
  setMeta('description', `${series.title} · ${series.genreLabel}. ${series.tagline || ''} ${series.schedule || ''}`.trim());
  setMeta('og:title', `${series.title} — LINSTA TOON`, true);
  setMeta('og:description', `${series.genreLabel} · ${series.statusLabel} · ${series.schedule}`, true);
  setMeta('og:image', new URL(series.ogImage || series.cover, location.href).href, true);
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.href = `https://jjs111190.github.io/linsta-ton/series.html?id=${encodeURIComponent(series.id)}`;
})();

function setMeta(name, value, property = false){
  const el = document.querySelector(property ? `meta[property="${name}"]` : `meta[name="${name}"]`);
  if (el) el.setAttribute('content', value);
}

/* ── 오류 ───────────────────────────────────────────────── */

function renderError(message){
  const detail = $('#detail');
  if (!detail) return;
  detail.innerHTML = `
    <div class="wrap">
      <div class="empty empty--page">
        <span class="empty__icon" aria-hidden="true">
          <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <rect x="7" y="9" width="14" height="30" rx="3"/><rect x="27" y="9" width="14" height="30" rx="3"/><path d="M21 13v22M27 13v22"/>
          </svg>
        </span>
        <p class="empty__title">${esc(message)}</p>
        <p class="empty__desc">아래에서 다른 작품을 둘러볼 수 있습니다.</p>
        <a class="btn btn--brand btn--sm" href="./">전체 작품 보기</a>
      </div>
    </div>
  `;
}

/* ── 렌더 ───────────────────────────────────────────────── */

function render(series, episodes){
  const now = Date.now();
  const timing = timingOf(episodes, now);
  const lastRead = getLastRead(series.id);
  const known = lastRead && episodes.some((e) => e.ep === lastRead);
  const firstEp = episodes[0] ? episodes[0].ep : 1;
  const target = known ? lastRead : firstEp;
  const viewerUrl = (ep) => `viewer.html?series=${encodeURIComponent(series.id)}&ep=${ep}`;

  const isDone = series.status === 'completed';
  const releaseNote = timing.latest ? `${timing.latest.ep}화 공개` : (series.releaseNote || '연재 예정');
  const scheduleLine = `${series.schedule || ''}${series.scheduleTime ? ` (${series.scheduleTime} KST)` : ''}`.trim();

  const cover = series.cover || 'assets/img/cover.jpg';
  const banner = series.banner || cover;

  const statusPill = series.status === 'ongoing'
    ? '<span class="pill pill--live">연재중</span>'
    : isDone
      ? '<span class="pill pill--done">완결</span>'
      : '<span class="pill pill--soon">연재 예정</span>';

  const synopsis = Array.isArray(series.summary) ? series.summary : [series.summary].filter(Boolean);
  const stats = Array.isArray(series.stats) ? series.stats : [];
  const characters = Array.isArray(series.characters) ? series.characters : [];

  const detail = $('#detail');
  if (!detail) return;

  detail.innerHTML = `
    <div class="detail__hero">
      <div class="detail__bg" style="background-image:url('${esc(banner)}')" aria-hidden="true"></div>
      <div class="detail__inner">
        <div class="detail__cover">
          <img src="${esc(cover)}" alt="${esc(series.title)} 표지" width="600" height="750">
        </div>
        <div class="detail__head">
          <p class="detail__genres">${esc(series.genreLabel || '')}</p>
          <h1 class="detail__title">${esc(series.title)}</h1>
          <p class="detail__en">${esc(series.titleEn || '')}</p>
        </div>
        <div class="detail__info">
          <p class="detail__status">${statusPill}<span>${esc(releaseNote)} · ${esc(scheduleLine)}</span></p>
          <p class="detail__tagline">“${esc(series.tagline || '')}”</p>
          <p class="detail__logline">${esc(series.logline || '')}</p>
          <div class="detail__actions">
            ${known
              ? `<a class="btn btn--brand" href="${viewerUrl(target)}">${target}화 이어보기</a>${target !== firstEp ? `<a class="btn btn--ghost" href="${viewerUrl(firstEp)}">첫화부터</a>` : ''}`
              : `<a class="btn btn--brand" href="${viewerUrl(firstEp)}">첫화보기</a>`}
          </div>
          <dl class="detail__facts">
            <div><dt>연재</dt><dd>${esc(series.schedule || '')}</dd></div>
            <div><dt>분량</dt><dd>${esc(series.totalEpisodes ? `${series.totalEpisodes}부작` : '')}</dd></div>
            <div><dt>작가</dt><dd>@${esc(series.author || 'linsta_toon')}</dd></div>
          </dl>
        </div>
      </div>
    </div>

    <div class="wrap detail__body">
      <section class="dsec" id="synopsis">
        <div class="dsec__head">
          <h2 class="dsec__title">시놉시스</h2>
          <span class="dsec__hint">SYNOPSIS</span>
        </div>
        <div class="synopsis">
          ${synopsis.map((p) => `<p>${esc(p)}</p>`).join('')}
        </div>
        ${stats.length ? `<dl class="pstats">${stats.map((s) => `<div><dt>${esc(s.label)}</dt><dd>${esc(s.value)}</dd></div>`).join('')}</dl>` : ''}
      </section>

      ${characters.length ? `
      <section class="dsec" id="characters">
        <div class="dsec__head">
          <h2 class="dsec__title">등장인물</h2>
          <span class="dsec__hint">CHARACTERS</span>
        </div>
        <div class="pchars">
          ${characters.map((c) => `
            <article class="pchar">
              <div class="pchar__img" style="background-image:url('${esc(c.image)}')">
                <span class="pchar__name">${esc(c.name)}</span>
              </div>
              <div class="pchar__body">
                <p class="pchar__role">${esc(c.role)}</p>
                <p class="pchar__desc">${esc(c.desc)}</p>
                <p class="pchar__quote">${esc(c.quote)}</p>
              </div>
            </article>
          `).join('')}
        </div>
      </section>` : ''}

      <section class="dsec" id="episodes">
        <div class="dsec__head">
          <h2 class="dsec__title">회차</h2>
          <span class="dsec__hint">${episodes.length ? `${episodes[0].ep}~${episodes[episodes.length - 1].ep}화` : '준비 중'}</span>
        </div>
        <div class="eprows">
          ${episodes.length ? episodes.map((ep) => epRowHTML(ep, series, timing, now)).join('') : `
            <p class="note">아직 공개된 회차가 없습니다. 첫 회차가 열리면 이곳에 표시됩니다.</p>
          `}
        </div>
        <p class="note">${scheduleNote(series, timing, episodes)}</p>
      </section>
    </div>
  `;

  initReveal();
}

function epRowHTML(ep, series, timing, now){
  const st = statusOf(ep, now);
  const isNew = timing.latest && timing.latest.ep === ep.ep;
  const thumb = st.hasImages ? st.images[0] : (series.cover || '');
  const meta = st.released
    ? `${fmtDate(ep.release)} 공개${st.hasImages ? ` · ${st.images.length}컷` : ''}`
    : `${fmtDate(ep.release)} ${fmtTime(ep.release)} 공개 예정`;
  const badge = st.released ? (isNew ? 'NEW' : '공개') : '예정';

  return `
    <a class="eprow${st.released ? ' is-open' : ' is-soon'}" href="viewer.html?series=${encodeURIComponent(series.id)}&ep=${ep.ep}">
      <span class="eprow__thumb">
        ${thumb ? `<img src="${esc(thumb)}" alt="" loading="lazy" width="108" height="135">` : ''}
        <span class="eprow__no">${pad2(ep.ep)}</span>
      </span>
      <span class="eprow__body">
        <span class="eprow__title"><small>${ep.ep}화</small> ${esc(ep.title)}</span>
        <span class="eprow__meta">${esc(meta)}</span>
      </span>
      <span class="eprow__side">
        <span class="eprow__badge${isNew ? ' is-new' : ''}">${badge}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
      </span>
    </a>
  `;
}

function scheduleNote(series, timing, episodes){
  const schedule = series.schedule || '매일 오후 2시';
  if (!episodes.length) return `${schedule} 연재 예정입니다.`;
  if (timing.next){
    return `${schedule}에 한 편씩 열립니다. ${timing.next.ep}화는 ${fmtDateShort(timing.next.release)} ${fmtTime(timing.next.release)}에 공개됩니다.`;
  }
  if (timing.done) return `${schedule} 연재 · ${episodes.length}화까지 모두 공개되었습니다.`;
  return `${schedule}에 한 편씩 열립니다.`;
}
