/* 마지막 체온 — 공통 데이터/유틸 */

const DATA_URL = 'episodes.json';
const KST = 'Asia/Seoul';

/** episodes.json 을 읽어 회차를 번호순으로 정렬해 돌려준다. */
export async function loadSeries(){
  const res = await fetch(DATA_URL, { cache: 'no-cache' });
  if (!res.ok) throw new Error('episodes.json ' + res.status);
  const data = await res.json();
  data.episodes = (data.episodes || [])
    .slice()
    .sort((a, b) => a.ep - b.ep);
  data.series = data.series || {};
  return data;
}

/** 회차의 공개 상태. release 시각이 지나야 열린다(매일 14:00). */
export function statusOf(ep, now = Date.now()){
  const time = Date.parse(ep.release);
  const released = Number.isFinite(time) && now >= time;
  const images = Array.isArray(ep.images) ? ep.images.filter(Boolean) : [];
  return { time, released, images, hasImages: images.length > 0 };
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

/** 아직 열리지 않은 가장 가까운 회차 */
export function nextRelease(episodes, now = Date.now()){
  return episodes.find((e) => {
    const t = Date.parse(e.release);
    return Number.isFinite(t) && t > now;
  }) || null;
}

/** 지금까지 열린 회차 중 마지막 */
export function latestReleased(episodes, now = Date.now()){
  let found = null;
  for (const e of episodes) if (statusOf(e, now).released) found = e;
  return found;
}

export function esc(str){
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const LAST_KEY = 'linsta:lastEp';

export function setLastRead(ep){
  try { localStorage.setItem(LAST_KEY, String(ep)); } catch (_) {}
}
export function getLastRead(){
  try {
    const n = parseInt(localStorage.getItem(LAST_KEY) || '', 10);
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

/** 상단바 배경 */
export function initTopbar(){
  const bar = document.getElementById('topbar');
  if (!bar) return;
  const sync = () => bar.classList.toggle('is-solid', window.scrollY > 24);
  sync();
  window.addEventListener('scroll', sync, { passive: true });
}
