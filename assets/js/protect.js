/* LINSTA TOON — 불펌 · 복사 방지 스크립트
   ─ 텍스트 선택·드래그·이미지 저장(우클릭/길게 누르기)·복사·인쇄·주요 단축키 차단
   ─ 뷰어에서는 창 전환·캡처 시도 때 이미지를 잠깐 가린다
   ─ 정적 사이트이므로 서버 차원의 차단은 아니며, 브라우저에서 가능한 범위의 억제 장치다. */
(function () {
  'use strict';

  var doc = document;
  var isReader = !!(doc.body && doc.body.classList.contains('page-reader'));

  function isField(el) {
    if (!el || el.nodeType !== 1) return false;
    var tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
  }

  /* ── 1. 이미지 드래그 금지 (동적으로 추가되는 컷도 포함) ────────── */
  function hardenImage(img) {
    if (!img || img.__linstaHardened) return;
    img.__linstaHardened = true;
    img.setAttribute('draggable', 'false');
    img.setAttribute('ondragstart', 'return false');
  }
  doc.querySelectorAll('img').forEach(hardenImage);
  try {
    new MutationObserver(function (records) {
      records.forEach(function (r) {
        Array.prototype.forEach.call(r.addedNodes || [], function (node) {
          if (!node || node.nodeType !== 1) return;
          if (node.tagName === 'IMG') hardenImage(node);
          else if (node.querySelectorAll) node.querySelectorAll('img').forEach(hardenImage);
        });
      });
    }).observe(doc.documentElement, { childList: true, subtree: true });
  } catch (_) { /* 구형 브라우저 */ }

  /* ── 2. 안내 토스트 ──────────────────────────────────────────── */
  var toast = null;
  var toastTimer = null;
  function showToast(message) {
    if (!toast) {
      toast = doc.createElement('div');
      toast.className = 'linsta-toast';
      toast.setAttribute('role', 'status');
      doc.body.appendChild(toast);
    }
    toast.textContent = message || '이미지와 글은 무단으로 복사할 수 없습니다 · ⓒ @linsta_toon';
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 1900);
  }

  /* ── 3. 보호막 (창 전환 · 캡처 시도) ────────────────────────── */
  var guard = null;
  var guardTimer = null;
  function ensureGuard() {
    if (guard) return guard;
    guard = doc.createElement('div');
    guard.className = 'linsta-guard';
    guard.setAttribute('aria-hidden', 'true');
    guard.innerHTML =
      '<div>' +
        '<div class="linsta-guard__mark"></div>' +
        '<p class="linsta-guard__title">화면을 잠시 가립니다</p>' +
        '<p class="linsta-guard__desc">「마지막 체온」은 @linsta_toon의 작품입니다.<br>창을 다시 선택하면 이어서 볼 수 있습니다.</p>' +
      '</div>';
    doc.body.appendChild(guard);
    return guard;
  }
  function showGuard(ms) {
    ensureGuard().classList.add('is-on');
    clearTimeout(guardTimer);
    if (ms) guardTimer = setTimeout(hideGuard, ms);
  }
  function hideGuard() {
    if (guard) guard.classList.remove('is-on');
  }

  if (isReader) {
    var blurTimer = null;
    window.addEventListener('blur', function () {
      clearTimeout(blurTimer);
      blurTimer = setTimeout(function () {
        if (!doc.hasFocus()) showGuard(0);
      }, 160);
    });
    window.addEventListener('focus', function () {
      clearTimeout(blurTimer);
      hideGuard();
    });
    doc.addEventListener('visibilitychange', function () {
      if (doc.visibilityState === 'hidden') showGuard(0);
      else hideGuard();
    });
    window.addEventListener('pageshow', hideGuard);
    // 보호막이 남아 조작을 막는 일이 없도록, 화면을 다시 누르면 바로 걷는다
    doc.addEventListener('pointerdown', hideGuard, { capture: true, passive: true });
  }

  /* ── 4. 우클릭 · 복사 · 드래그 · 선택 차단 ──────────────────── */
  doc.addEventListener('contextmenu', function (e) {
    if (isField(e.target)) return;           // 입력란에서는 붙여넣기 메뉴 허용
    e.preventDefault();
    showToast('우클릭 저장은 사용할 수 없습니다 · ⓒ @linsta_toon');
  }, true);

  doc.addEventListener('copy', onCopyCut, true);
  doc.addEventListener('cut', onCopyCut, true);
  function onCopyCut(e) {
    if (isField(e.target)) return;
    e.preventDefault();
    showToast('이미지와 글은 무단으로 복사할 수 없습니다 · ⓒ @linsta_toon');
  }

  doc.addEventListener('dragstart', function (e) {
    if (isField(e.target)) return;
    e.preventDefault();
  }, true);

  doc.addEventListener('selectstart', function (e) {
    if (isField(e.target)) return;
    e.preventDefault();
  }, true);

  /* ── 5. 주요 단축키 차단 ────────────────────────────────────── */
  function isBlocked(e) {
    var key = (e.key || '').toLowerCase();

    if (key === 'f12' || e.code === 'F12') return true;
    if (key === 'printscreen' || e.code === 'PrintScreen') return true;

    var mod = e.ctrlKey || e.metaKey;
    if (!mod || e.altKey) return false;

    // 개발자 도구 · 콘솔 · 소스 보기
    if (e.shiftKey) {
      if (['i', 'j', 'c', 'k', 's', 'p', 'e'].indexOf(key) >= 0) return true;
      return false;
    }
    // 복사·잘라내기·저장·인쇄·소스·전체 선택
    if (['c', 'x', 's', 'u', 'p', 'a'].indexOf(key) >= 0) return true;

    return false;
  }

  doc.addEventListener('keydown', function (e) {
    var key = (e.key || '').toLowerCase();
    if (key === 'printscreen' || e.code === 'PrintScreen') {
      showGuard(1400);
      showToast('화면 캡처는 작품 보호를 위해 제한됩니다 · @linsta_toon');
      return;
    }
    if (!isBlocked(e)) return;
    if (isField(e.target) && (key === 'c' || key === 'x' || key === 'a')) return; // 입력란 복사는 허용
    e.preventDefault();
    e.stopPropagation();
    if (key === 'f12' || (e.shiftKey && ['i', 'j', 'c', 'k'].indexOf(key) >= 0)) {
      showToast('개발자 도구는 사용할 수 없습니다 · @linsta_toon');
    } else if (key === 'p' || key === 's') {
      showToast('저장 · 인쇄는 사용할 수 없습니다 · ⓒ @linsta_toon');
    } else {
      showToast('이미지와 글은 무단으로 복사할 수 없습니다 · ⓒ @linsta_toon');
    }
  }, true);

  /* ── 6. 인쇄(브라우저 메뉴) 시에도 백지 ────────────────────── */
  window.addEventListener('beforeprint', function () {
    doc.documentElement.classList.add('is-printing');
  });
  window.addEventListener('afterprint', function () {
    doc.documentElement.classList.remove('is-printing');
  });

  /* ── 밖에서 쓸 수 있게 (뷰어 등) ───────────────────────────── */
  window.__linstaProtect = { showGuard: showGuard, hideGuard: hideGuard, toast: showToast };
})();
