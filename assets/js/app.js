/* LINSTA TOON — 공통 데이터/유틸 */

const CATALOG_URL = 'data/catalog.json';
const EPISODES_URL = 'data/episodes.json';
const KST = 'Asia/Seoul';

/** 작품 목록(catalog.json)을 읽는다. */
export async function loadCatalog(){
  const res = await fetch(CATALOG_URL, { cache: 'no-cache' });
  if (!res.ok) throw new Error('catalog.json ' + res.status);
  const data = await res.json();
  data.genres = Array.isArray(data.genres) ? data.genres : [];
  data.series = Array.isArray(data.series) ? data.series : [];
  return data;
}

/** 작품별 회차(episodes.json)를 읽는다. { series: { id: { episodes:[...] } } } */
export async function loadEpisodes(){
  const res = await fetch(EPISODES_URL, { cache: 'no-cache' });
  if (!res.ok) throw new Error('episodes.json ' + res.status);
  const data = await res.json();
  const map = (data && data.series) || {};
  const out = {};
  for (const [id, entry] of Object.entries(map)){
    const list = Array.isArray(entry) ? entry : (entry && entry.episodes) || [];
    out[id] = list.slice().sort((a, b) => a.ep - b.ep);
  }
  return out;
}

/** 카탈로그에서 작품 찾기. 없으면 첫 작품. */
export function findSeries(catalog, id){
  if (!catalog) return null;
  const list = catalog.series || [];
  return list.find((s) => s.id === id) || list[0] || null;
}

export function episodesFor(allEpisodes, seriesId){
  return (allEpisodes && allEpisodes[seriesId]) || [];
}

/** 회차의 공개 상태. release 시각이 지나야 열린다(매일 14:00). */
export function statusOf(ep, now = Date.now()){
  const time = Date.parse(ep.release);
  const released = Number.isFinite(time) && now >= time;
  const images = Array.isArray(ep.images) ? ep.images.filter(Boolean) : [];
  return { time, released, images, hasImages: images.length > 0 };
}

/** 작품 전체의 연재 상태 — 공개된 회차, 최신 회차, 다음 회차. */
export function timingOf(episodes = [], now = Date.now()){
  const released = episodes.filter((e) => statusOf(e, now).released);
  const upcoming = episodes.filter((e) => {
    const t = Date.parse(e.release);
    return Number.isFinite(t) && t > now;
  });
  return {
    released,
    latest: released[released.length - 1] || null,
    next: upcoming[0] || null,
    done: episodes.length > 0 && upcoming.length === 0 && released.length === episodes.length
  };
}

export function pad2(n){
  return String(n).padStart(2, '0');
}

/** 2026.12.05 (토) — 한국 시간 기준 */
export function fmtDate(iso){
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const parts = new Intl.DateTimeFormat('ko-KR', {
    timeZone: KST, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short'
  }).formatToParts(d);
  const get = (t) => (parts.find((p) => p.type === t) || {}).value || '';
  return `${get('year')}.${get('month')}.${get('day')} (${get('weekday')})`;
}

/** 12.06 (일) — 카드용 짧은 날짜 */
export function fmtDateShort(iso){
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const parts = new Intl.DateTimeFormat('ko-KR', {
    timeZone: KST, month: '2-digit', day: '2-digit', weekday: 'short'
  }).formatToParts(d);
  const get = (t) => (parts.find((p) => p.type === t) || {}).value || '';
  return `${get('month')}.${get('day')} (${get('weekday')})`;
}

/** 14:00 */
export function fmtTime(iso){
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: KST, hour: '2-digit', minute: '2-digit', hour12: false
  }).format(d);
}

/** 남은 시간 → "2일 04:11:09" / "04:11:09" */
export function countdown(ms){
  if (!Number.isFinite(ms) || ms <= 0) return '00:00:00';
  const total = Math.floor(ms / 1000);
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const clock = `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
  return d > 0 ? `${d}일 ${clock}` : clock;
}

export function esc(str){
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** 검색어 정규화 — 공백/대소문자/가운뎃점 무시 */
export function normalize(str){
  return String(str ?? '')
    .toLowerCase()
    .replace(/[\s·・.,\-_/]/g, '');
}

const LAST_KEY = 'linsta:lastEp';

export function setLastRead(seriesId, ep){
  try { localStorage.setItem(`${LAST_KEY}:${seriesId}`, String(ep)); } catch (_) {}
}
export function getLastRead(seriesId){
  try {
    const n = parseInt(localStorage.getItem(`${LAST_KEY}:${seriesId}`) || '', 10);
    return Number.isFinite(n) ? n : null;
  } catch (_) { return null; }
}

/** 스크롤 진입 애니메이션 */
export function initReveal(){
  const items = document.querySelectorAll('.reveal');
  if (!items.length) return;
  if (!('IntersectionObserver' in window)){
    items.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting){
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
  items.forEach((el) => io.observe(el));
}

/** 헤더에 스크롤 그림자 */
export function initHeader(){
  const bar = document.getElementById('ph');
  if (!bar) return;
  const sync = () => bar.classList.toggle('is-stuck', window.scrollY > 8);
  sync();
  window.addEventListener('scroll', sync, { passive: true });
}
