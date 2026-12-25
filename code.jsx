// ==UserScript==
// @name         Translator (v2.1 - Draggable)
// @namespace    https://LuisFerSuarez.com/
// @version      2.1.0
// @description  Traduce captions dinámicos con overlay arrastrable y posición persistente
// @author       LuisFerSuarez.com
// @copyright    2026, LuisFerSuarez.com (https://LuisFerSuarez.com/)
// @license      All Rights Reserved (Solo uso permitido; ver archivo LICENSE)
// @match        *://*/*
// @grant        GM_xmlhttpRequest
// @connect      translate.googleapis.com
// @connect      api.mymemory.translated.net
// ==/UserScript==

(function () {
  'use strict';

  const TARGET_LANG = 'es';
  const SOURCE_LANG = 'en';
  const POS_KEY = 'tm_eleven_caption_pos_v1';
  const cache = new Map();
  let lastText = '';
  let timer = null;
  let overlay, bodyEl, statusEl, closeBtn;
  let isDragging = false;
  let dragOffsetX = 0;
  let dragOffsetY = 0;

  function loadPos() {
    try {
      const raw = localStorage.getItem(POS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (typeof parsed?.left === 'number' && typeof parsed?.top === 'number') {
        return parsed;
      }
    } catch {}
    return null;
  }

  function savePos(left, top) {
    try {
      localStorage.setItem(POS_KEY, JSON.stringify({ left, top }));
    } catch {}
  }

  function clampPos(left, top) {
    const rect = overlay.getBoundingClientRect();
    const w = rect.width || 300;
    const h = rect.height || 64;
    const maxLeft = Math.max(8, window.innerWidth - w - 8);
    const maxTop = Math.max(8, window.innerHeight - h - 8);
    return {
      left: Math.min(Math.max(8, left), maxLeft),
      top: Math.min(Math.max(8, top), maxTop)
    };
  }

  function resetPos() {
    localStorage.removeItem(POS_KEY);
    overlay.style.transform = 'translateX(-50%)';
    overlay.style.left = '50%';
    overlay.style.top = '';
    overlay.style.bottom = '20px';
  }

  function applySavedOrDefaultPos() {
    const saved = loadPos();
    if (!saved) {
      resetPos();
      return;
    }
    overlay.style.bottom = 'auto';
    overlay.style.transform = 'none';
    const clamped = clampPos(saved.left, saved.top);
    overlay.style.left = `${clamped.left}px`;
    overlay.style.top = `${clamped.top}px`;
  }

  function makeDraggable(el) {
    el.addEventListener('pointerdown', (e) => {
      if (e.target === closeBtn) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      const rect = el.getBoundingClientRect();
      isDragging = true;
      dragOffsetX = e.clientX - rect.left;
      dragOffsetY = e.clientY - rect.top;

      el.style.bottom = 'auto';
      el.style.transform = 'none';
      el.style.left = `${rect.left}px`;
      el.style.top = `${rect.top}px`;
      el.style.cursor = 'grabbing';
      el.setPointerCapture(e.pointerId);
      e.preventDefault();
    });

    el.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const clamped = clampPos(e.clientX - dragOffsetX, e.clientY - dragOffsetY);
      el.style.left = `${clamped.left}px`;
      el.style.top = `${clamped.top}px`;
    });

    const endDrag = (e) => {
      if (!isDragging) return;
      isDragging = false;
      el.style.cursor = 'grab';
      const rect = el.getBoundingClientRect();
      savePos(rect.left, rect.top);
      if (el.hasPointerCapture?.(e.pointerId)) {
        el.releasePointerCapture(e.pointerId);
      }
    };

    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);

    el.addEventListener('dblclick', (e) => {
      if (e.target === closeBtn) return;
      resetPos();
    });
  }

  function ensureOverlay() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.style.cssText =
      'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:2147483647;' +
      'max-width:min(860px,94vw);padding:10px 34px 10px 16px;border-radius:12px;' +
      'background:rgba(15,17,21,0.95);color:#fff;font:500 15px/1.4 system-ui,sans-serif;' +
      'text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.18);' +
      'pointer-events:auto;cursor:grab;user-select:none;touch-action:none;display:none;';

    closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '×';
    closeBtn.title = 'Ocultar';
    closeBtn.style.cssText =
      'position:absolute;top:6px;right:8px;width:22px;height:22px;border:0;border-radius:999px;' +
      'background:rgba(255,255,255,.12);color:#fff;font:600 14px/1 system-ui,sans-serif;cursor:pointer;';
    closeBtn.addEventListener('click', () => {
      overlay.style.display = 'none';
    });

    statusEl = document.createElement('div');
    statusEl.style.cssText = 'font-size:11px;opacity:.65;margin-bottom:4px;';
    bodyEl = document.createElement('div');
    overlay.append(closeBtn, statusEl, bodyEl);
    (document.body || document.documentElement).appendChild(overlay);

    makeDraggable(overlay);
    applySavedOrDefaultPos();
  }

  function findCaption() {
    return (
      document.querySelector('[data-tour-id*="tour-caption"]') ||
      document.querySelector('[data-tour-id*="caption"]') ||
      document.querySelector('[aria-live="polite"]')
    );
  }

  function requestJson(url) {
    return new Promise((resolve, reject) => {
      if (typeof GM_xmlhttpRequest === 'function') {
        GM_xmlhttpRequest({
          method: 'GET',
          url,
          onload: (r) => {
            if (r.status >= 200 && r.status < 300) resolve(r.responseText);
            else reject(new Error('HTTP ' + r.status));
          },
          onerror: () => reject(new Error('GM_xmlhttpRequest error'))
        });
      } else {
        fetch(url)
          .then((r) => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status))))
          .then(resolve)
          .catch(reject);
      }
    });
  }

  async function translate(text) {
    const key = `${SOURCE_LANG}|${TARGET_LANG}|${text}`;
    if (cache.has(key)) return { text: cache.get(key), src: 'cache' };

    try {
      const gUrl =
        `https://translate.googleapis.com/translate_a/single?client=gtx` +
        `&sl=${SOURCE_LANG}&tl=${TARGET_LANG}&dt=t&q=${encodeURIComponent(text)}`;
      const raw = await requestJson(gUrl);
      const data = JSON.parse(raw);
      const out = Array.isArray(data?.[0])
        ? data[0].map((x) => x?.[0] || '').join('').trim()
        : '';
      if (out) {
        cache.set(key, out);
        return { text: out, src: 'google' };
      }
    } catch (e) {
      console.warn('[TM Caption] Google falló:', e);
    }

    try {
      const mUrl =
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}` +
        `&langpair=${SOURCE_LANG}|${TARGET_LANG}`;
      const raw = await requestJson(mUrl);
      const data = JSON.parse(raw);
      const out = data?.responseData?.translatedText?.trim();
      if (out) {
        cache.set(key, out);
        return { text: out, src: 'mymemory' };
      }
    } catch (e) {
      console.warn('[TM Caption] MyMemory falló:', e);
    }

    return { text, src: 'sin traducir (revisa consola)' };
  }

  async function tick() {
    const el = findCaption();
    if (!el) return;

    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text || text === lastText) return;
    lastText = text;

    ensureOverlay();
    overlay.style.display = 'block';
    statusEl.textContent = 'Traduciendo... (arrastra para mover)';
    bodyEl.textContent = text;

    const res = await translate(text);
    if (lastText === text) {
      statusEl.textContent = `ES (${res.src}) · arrastrable`;
      bodyEl.textContent = res.text;
    }
  }

  window.addEventListener('resize', () => {
    if (!overlay || overlay.style.display === 'none') return;
    if (overlay.style.transform === 'none') {
      const rect = overlay.getBoundingClientRect();
      const clamped = clampPos(rect.left, rect.top);
      overlay.style.left = `${clamped.left}px`;
      overlay.style.top = `${clamped.top}px`;
    }
  });

  const mo = new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(tick, 150);
  });

  mo.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true
  });

  setInterval(tick, 500);
  tick();
})();