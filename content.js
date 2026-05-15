/**
 * Pi Network Post Hider — content script (v1.2)
 * Ẩn cả bài viết thường VÀ bài quảng cáo (Sponsored) trên Facebook.
 *
 * V1.1 chỉ quét div[role="article"] — nhưng FB không gắn role="article" cho
 * ads. Ads dùng markup riêng [data-ad-rendering-role="story_message" | ...].
 *
 * Chiến lược v1.2:
 *  1) Quét post thường qua div[role="article"] (như cũ).
 *  2) Quét post quảng cáo qua [data-ad-rendering-role="story_message"].
 *     Khi gặp, đi ngược lên DOM tìm container có đủ {like_button, comment_button}
 *     — đó là wrapper hoàn chỉnh của ad post, đem ẩn.
 *  3) Tất cả vẫn chạy trên MutationObserver + interval 800ms + scroll listener.
 */
(function () {
  'use strict';

  const DEFAULT_KEYWORDS = [
    'pi network',
    'pinetwork',
    'pi coin',
    'picoin',
    'pi crypto',
    'pi mainnet',
    'mainnet pi',
    'pi pioneer',
    'pioneer pi',
    'pi kyc',
    'pi node',
    'pi browser',
    'pi wallet',
    'minepi',
    'mine pi',
    '$pi',
    'token pi',
    'đồng pi',
    'coin pi',
    'ví pi',
    'đào pi',
    'tiền pi',
  ];

  const state = {
    enabled: true,
    keywords: DEFAULT_KEYWORDS,
    hiddenCount: 0,
  };

  function escapeReg(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function matchKeyword(text) {
    if (!text) return null;
    const lower = text.toLowerCase();
    for (const kw of state.keywords) {
      const k = kw.toLowerCase().trim();
      if (!k) continue;
      if (k.length <= 3) {
        const re = new RegExp(`(^|[^a-z0-9])${escapeReg(k)}([^a-z0-9]|$)`, 'i');
        if (re.test(lower)) return kw;
      } else {
        if (lower.includes(k)) return kw;
      }
    }
    return null;
  }

  function hidePost(post, kw) {
    if (!post || post.dataset.piHidden === '1') return;
    post.dataset.piHidden = '1';
    post.dataset.piKw = kw;
    post.dataset.piPrevDisplay = post.style.display || '';
    post.style.display = 'none';
    state.hiddenCount += 1;
    persistCount();
  }

  function unhideAll() {
    document.querySelectorAll('[data-pi-hidden="1"]').forEach((el) => {
      el.style.display = el.dataset.piPrevDisplay || '';
      delete el.dataset.piHidden;
      delete el.dataset.piKw;
      delete el.dataset.piPrevDisplay;
    });
    state.hiddenCount = 0;
    persistCount();
  }

  /**
   * Từ một element bên trong ad post (vd story_message), đi ngược lên DOM
   * tìm container có chứa đủ markers của một post hoàn chỉnh.
   * Markers: like_button + comment_button (đôi khi share_button).
   */
  function findAdPostWrapper(inner) {
    let node = inner;
    for (let depth = 0; depth < 18; depth++) {
      node = node.parentElement;
      if (!node || node === document.body) return null;

      const hasLike = node.querySelector('[data-ad-rendering-role="like_button"]');
      const hasComment = node.querySelector('[data-ad-rendering-role="comment_button"]');
      const hasShare = node.querySelector('[data-ad-rendering-role="share_button"]');
      const hasProfile = node.querySelector('[data-ad-rendering-role="profile_name"]');

      // Cần ít nhất 2 marker khác loại để chắc chắn đây là post wrapper hoàn chỉnh,
      // không phải chỉ một phần (vd: chỉ riêng phần action bar).
      const score = [hasLike, hasComment, hasShare, hasProfile].filter(Boolean).length;
      if (score >= 2) {
        // Đi lên thêm 1-2 cấp nữa nếu cha cũng chỉ chứa post này (tránh để khoảng
        // trống do wrapper bên ngoài có padding/border).
        let candidate = node;
        for (let up = 0; up < 2; up++) {
          const parent = candidate.parentElement;
          if (!parent) break;
          // Nếu parent có nhiều hơn 1 child element → đã là feed/list, dừng.
          if (parent.children.length > 1) break;
          candidate = parent;
        }
        return candidate;
      }
    }
    return null;
  }

  function scanPosts() {
    if (!state.enabled) return;

    // ---- 1) Post thường (organic) ----
    const articles = document.querySelectorAll('div[role="article"]');
    for (const post of articles) {
      if (post.dataset.piHidden === '1') continue;
      const text = post.textContent || '';
      if (text.length < 3) continue;
      const kw = matchKeyword(text);
      if (kw) hidePost(post, kw);
    }

    // ---- 2) Post quảng cáo (sponsored) ----
    const adMessages = document.querySelectorAll(
      '[data-ad-rendering-role="story_message"], [data-ad-preview="message"]'
    );
    const seen = new Set();
    for (const msgEl of adMessages) {
      const post = findAdPostWrapper(msgEl);
      if (!post || seen.has(post)) continue;
      seen.add(post);
      if (post.dataset.piHidden === '1') continue;
      const text = post.textContent || '';
      if (text.length < 3) continue;
      const kw = matchKeyword(text);
      if (kw) hidePost(post, kw);
    }

    // ---- 3) Fallback: dò qua alt của ảnh (ad post có ảnh dạng "PI NETWORK ...") ----
    //   Profile name "Pi Network Mainnet" thường đã đủ để match qua textContent,
    //   nhưng phòng trường hợp post chỉ là ảnh, mình check thêm alt.
    const adImages = document.querySelectorAll('[data-ad-rendering-role="story_message"] ~ * img[alt], [data-ad-preview="message"] ~ * img[alt]');
    for (const img of adImages) {
      const alt = img.getAttribute('alt') || '';
      if (alt.length < 5) continue;
      const kw = matchKeyword(alt);
      if (!kw) continue;
      const post = findAdPostWrapper(img);
      if (!post || post.dataset.piHidden === '1') continue;
      hidePost(post, kw);
    }
  }

  function persistCount() {
    try {
      chrome.storage.local.set({ hiddenCount: state.hiddenCount });
    } catch (e) { /* ignore */ }
  }

  function loadSettings(cb) {
    try {
      chrome.storage.local.get(['enabled', 'keywords', 'hiddenCount'], (res) => {
        if (typeof res.enabled === 'boolean') state.enabled = res.enabled;
        if (Array.isArray(res.keywords) && res.keywords.length) state.keywords = res.keywords;
        if (typeof res.hiddenCount === 'number') state.hiddenCount = res.hiddenCount;
        cb && cb();
      });
    } catch (e) {
      cb && cb();
    }
  }

  // ----- Triggers -----

  let rafScheduled = false;
  function scheduleScan() {
    if (rafScheduled) return;
    rafScheduled = true;
    requestAnimationFrame(() => {
      rafScheduled = false;
      scanPosts();
    });
  }

  const observer = new MutationObserver(scheduleScan);
  function startObserver() {
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  const periodicScan = setInterval(() => {
    if (state.enabled) scanPosts();
  }, 800);

  let scrollT = null;
  window.addEventListener('scroll', () => {
    if (!state.enabled) return;
    if (scrollT) clearTimeout(scrollT);
    scrollT = setTimeout(scanPosts, 150);
  }, { passive: true });

  // ----- Messaging với popup -----

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || !msg.action) return;

    if (msg.action === 'toggle') {
      state.enabled = !!msg.enabled;
      chrome.storage.local.set({ enabled: state.enabled });
      if (state.enabled) scanPosts();
      else unhideAll();
      sendResponse({ ok: true, enabled: state.enabled });
    }
    else if (msg.action === 'updateKeywords') {
      if (Array.isArray(msg.keywords)) {
        state.keywords = msg.keywords;
        chrome.storage.local.set({ keywords: state.keywords });
        if (state.enabled) scanPosts();
      }
      sendResponse({ ok: true });
    }
    else if (msg.action === 'getStats') {
      sendResponse({
        hiddenCount: state.hiddenCount,
        enabled: state.enabled,
        keywords: state.keywords,
      });
    }
    return true;
  });

  // ----- Khởi động -----

  loadSettings(() => {
    startObserver();
    if (state.enabled) {
      scanPosts();
      setTimeout(scanPosts, 500);
      setTimeout(scanPosts, 1500);
      setTimeout(scanPosts, 3000);
    }
  });

  window.addEventListener('beforeunload', () => {
    clearInterval(periodicScan);
    observer.disconnect();
  });
})();
