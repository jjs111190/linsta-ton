/* LINSTA TOON — 홈 (장르 탭 · 검색 · 작품 그리드) */

import {
  loadCatalog, loadEpisodes, episodesFor, findSeries, timingOf,
  fmtDateShort, fmtTime, countdown, esc, normalize,
  getLastRead, initHeader
} from './app.js';

const $ = (sel, root = document) => root.querySelector(sel);

initHeader();

const state = { genre: 'all', q: '' };
let catalog = null;
let episodesMap = {};
let tickerTimer = null;

(async function boot(){
  try {
    const [cat, eps] = await Promise.all([loadCatalog(), loadEpisodes()]);
    catalog = cat;
    episodesMap = eps;
  } catch (err){
    console.error('[linsta-toon] 데이터 로드 실패', err);
    $('#load-error')?.removeAttribute('hidden');
    $('#series-grid')?.setAttribute('hidden', '');
    return;
  }

  const wanted = new URLSearchParams(location.search).get('genre');
  if (wanted && catalog.genres.some((g) => g.id === wanted)) state.genre = wanted;

  buildTabs();
  render();
  bindSearch();
  startTicker();
})();

/* ── 장르 탭 ─────────────────────────────────────────────── */

function buildTabs(){
  const box = $('#genre-tabs');
  if (!box) return;

  box.innerHTML = catalog.genres.map((g) => `
    <button class="tab" type="button" role="tab" id="tab-${esc(g.id)}"
      data-genre="${esc(g.id)}" aria-selected="${g.id === state.genre}">
      ${esc(g.label)}<span class="tab__count" data-count="${esc(g.id)}"></span>
    </button>
  `).join('');

  box.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab');
    if (!btn) return;
    setGenre(btn.dataset.genre);
  });

  box.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const tabs = [...box.querySelectorAll('.tab')];
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    next.focus();
    setGenre(next.dataset.genre);
  });

  updateTabCounts();
}

function updateTabCounts(){
  if (!catalog) return;
  document.querySelectorAll('[data-count]').forEach((el) => {
    const id = el.dataset.count;
    const n = id === 'all'
      ? catalog.series.length
      : catalog.series.filter((s) => (s.genres || []).includes(id)).length;
    el.textContent = n > 0 ? String(n) : '';
  });
}

function setGenre(id){
  if (!catalog || !catalog.genres.some((g) => g.id === id)) return;
  state.genre = id;
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.setAttribute('aria-selected', String(tab.dataset.genre === id));
  });
  syncUrl();
  render();

  // 좁은 화면에서는 결과 목록이 화면 아래로 밀리므로, 목록이 바로 보이게 내린다.
  if (window.matchMedia('(max-width: 719px)').matches){
    document.getElementById('works')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function syncUrl(){
  const url = new URL(location.href);
  if (state.genre === 'all') url.searchParams.delete('genre');
  else url.searchParams.set('genre', state.genre);
  history.replaceState(null, '', url.pathname + (url.search || '') + url.hash);
}

/* ── 추천 배너 ───────────────────────────────────────────── */

function renderFeature(){
  const series = catalog.series.find((s) => s.featured) || catalog.series[0];
  if (!series) return;

  const eps = episodesFor(episodesMap, series.id);
  const now = Date.now();
  const timing = timingOf(eps, now);
  const lastRead = getLastRead(series.id);
  const known = lastRead && eps.some((e) => e.ep === lastRead);
  const target = known ? lastRead : (timing.latest ? timing.latest.ep : (eps[0] ? eps[0].ep : 1));

  const title = $('#feature-title');
  if (title) title.textContent = series.title;
  const genres = $('#feature-genres');
  if (genres) genres.textContent = series.genreLabel || '';
  const tagline = $('#feature-tagline');
  if (tagline) tagline.textContent = `“${series.tagline || ''}”`;

  const status = series.status || 'ongoing';
  const isDone = status === 'completed';
  const pill = document.querySelector('.feature__eyebrow .pill');
  if (pill){
    pill.className = `pill ${isDone ? 'pill--done' : status === 'ongoing' ? 'pill--live' : 'pill--soon'}`;
    pill.textContent = series.statusLabel || (isDone ? '완결' : status === 'ongoing' ? '연재중' : '연재 예정');
  }
  const releaseNote = timing.latest
    ? (isDone ? `${timing.latest.ep}화 완결` : `${timing.latest.ep}화 공개`)
    : (series.releaseNote || '연재 예정');
  const meta = $('#feature-meta');
  if (meta) meta.textContent = `${releaseNote} · ${series.schedule || ''} ${series.totalEpisodes ? `· ${series.totalEpisodes}부작` : ''}`.replace(/\s+/g, ' ').trim();

  const read = $('#feature-read');
  if (read){
    read.href = `viewer.html?series=${encodeURIComponent(series.id)}&ep=${target}`;
    read.textContent = known ? `${target}화 이어보기` : `${target}화 보기`;
  }
  const info = $('#feature-info');
  if (info) info.href = `series.html?id=${encodeURIComponent(series.id)}`;

  const ticker = $('#feature-ticker');
  const label = $('#feature-ticker-label');
  const time = $('#feature-ticker-time');
  if (!ticker || !label || !time) return;

  if (timing.next){
    ticker.hidden = false;
    label.textContent = `${timing.next.ep}화 ${fmtDateShort(timing.next.release)} ${fmtTime(timing.next.release)} 공개까지`;
    time.textContent = countdown(Date.parse(timing.next.release) - now);
    ticker.classList.add('is-live');
  } else if (timing.done){
    ticker.hidden = false;
    label.textContent = '전편 공개 완료';
    time.textContent = `${eps.length}/${eps.length}화`;
    ticker.classList.remove('is-live');
  } else {
    ticker.hidden = true;
  }
}

function startTicker(){
  if (tickerTimer) return;
  tickerTimer = setInterval(() => {
    const time = $('#feature-ticker-time');
    if (!time || time.closest('[hidden]')) return;
    const series = catalog.series.find((s) => s.featured) || catalog.series[0];
    if (!series) return;
    const timing = timingOf(episodesFor(episodesMap, series.id));
    if (timing.next){
      time.textContent = countdown(Date.parse(timing.next.release) - Date.now());
    }
  }, 1000);
}

/* ── 작품 그리드 ─────────────────────────────────────────── */

function visibleSeries(){
  const q = normalize(state.q);

  return catalog.series.filter((s) => {
    if (state.genre !== 'all' && !(s.genres || []).includes(state.genre)) return false;
    if (!q) return true;
    const hay = normalize([
      s.title, s.titleEn, s.genreLabel, s.tagline, s.logline, s.author,
      (s.genres || []).map((id) => (catalog.genres.find((g) => g.id === id) || {}).label || '').join(' ')
    ].join(' '));
    return hay.includes(q);
  });
}

function render(){
  if (!catalog) return;

  renderFeature();

  const list = visibleSeries();
  const grid = $('#series-grid');
  const empty = $('#empty');
  const genre = catalog.genres.find((g) => g.id === state.genre);

  const shelfTitle = $('#shelf-title');
  const shelfCount = $('#shelf-count');
  if (state.q){
    if (shelfTitle) shelfTitle.textContent = `‘${state.q}’ 검색 결과`;
  } else {
    if (shelfTitle) shelfTitle.textContent = state.genre === 'all' ? '전체 작품' : `${genre ? genre.label : ''} 작품`;
  }
  if (shelfCount) shelfCount.textContent = `${list.length}편`;

  if (grid) grid.innerHTML = list.map(cardHTML).join('');
  if (grid) grid.hidden = list.length === 0;

  if (empty){
    empty.hidden = list.length > 0;
    if (!list.length){
      const title = $('#empty-title');
      const desc = $('#empty-desc');
      const reset = $('#empty-reset');
      if (state.q){
        if (title) title.textContent = `‘${state.q}’ 검색 결과가 없습니다`;
        if (desc) desc.textContent = '작품명이나 장르를 다시 확인해 주세요.';
        if (reset) reset.textContent = '검색 지우기';
      } else {
        if (title) title.textContent = '아직 등록된 작품이 없습니다';
        if (desc) desc.textContent = `${genre ? genre.label : '이'} 장르의 새 작품을 준비하고 있습니다. 다른 장르를 둘러보세요.`;
        if (reset) reset.textContent = '전체 작품 보기';
      }
    }
  }

  updateTabCounts();
}

function cardHTML(s){
  const eps = episodesFor(episodesMap, s.id);
  const timing = timingOf(eps);
  const status = s.status || 'ongoing';
  const isDone = status === 'completed';
  const soon = !isDone && status !== 'ongoing';
  const badgeClass = isDone ? 'pill--done' : (soon ? 'pill--soon' : 'pill--live');
  const note = isDone
    ? (s.releaseNote || '완결')
    : soon
      ? (s.releaseNote || '연재 예정')
      : (timing.latest ? `${timing.latest.ep}화 공개` : '연재 준비 중');
  const meta = `${note}${s.schedule ? ` · ${s.schedule}` : ''}`;

  return `
    <a class="card" href="series.html?id=${encodeURIComponent(s.id)}">
      <span class="card__thumb">
        <img src="${esc(s.cover)}" alt="${esc(s.title)} 표지" loading="lazy" width="600" height="750">
        <span class="pill ${badgeClass} card__badge">${esc(s.statusLabel || (soon ? '연재 예정' : '연재중'))}</span>
      </span>
      <span class="card__genres">${esc(s.genreLabel || '')}</span>
      <span class="card__title">${esc(s.title)}</span>
      <span class="card__logline">${esc(s.logline || s.tagline || '')}</span>
      <span class="card__meta">${esc(meta)}</span>
    </a>
  `;
}

/* ── 검색 ───────────────────────────────────────────────── */

function bindSearch(){
  const form = $('#search-form');
  const input = $('#q');
  const clear = $('#q-clear');
  if (!input) return;

  let timer = null;
  const apply = () => {
    state.q = input.value.trim();
    if (clear) clear.hidden = state.q.length === 0;
    render();
  };

  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(apply, 140);
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(timer);
    apply();
  });

  clear?.addEventListener('click', () => {
    input.value = '';
    state.q = '';
    clear.hidden = true;
    input.focus();
    render();
  });

  $('#empty-reset')?.addEventListener('click', () => {
    if (state.q){
      input.value = '';
      state.q = '';
      if (clear) clear.hidden = true;
    } else {
      setGenre('all');
    }
    render();
  });

  const params = new URLSearchParams(location.search);
  if (params.get('q')){
    input.value = params.get('q');
    state.q = params.get('q').trim();
    if (clear) clear.hidden = false;
    render();
  }
}
