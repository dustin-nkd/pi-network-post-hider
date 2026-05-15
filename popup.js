/**
 * Pi Network Hider — popup logic (v1.3, +i18n)
 */

const i18n = {
  vi: {
    autoHide:           'Tự động ẩn',
    autoHideOn:         'Tự động ẩn · BẬT',
    autoHideOff:        'Tự động ẩn · TẮT',
    hiddenLabel:        'bài viết đã ẩn',
    keywordsLabel:      'Từ khóa',
    resetDefault:       'khôi phục mặc định',
    keywordsPlaceholder:'Mỗi dòng một từ khóa',
    save:               'Lưu',
    saved:              '✓ Đã lưu',
    foot:               'Cần [F5] lại trang Facebook sau khi đổi từ khóa để quét lại toàn bộ feed.',
    taglineHTML:        'Ẩn <em>Pi</em>.<br>Đọc feed.',
  },
  en: {
    autoHide:           'Auto-hide',
    autoHideOn:         'Auto-hide · ON',
    autoHideOff:        'Auto-hide · OFF',
    hiddenLabel:        'posts hidden',
    keywordsLabel:      'Keywords',
    resetDefault:       'reset to default',
    keywordsPlaceholder:'One keyword per line',
    save:               'Save',
    saved:              '✓ Saved',
    foot:               'Press [F5] on Facebook after changing keywords to re-scan the entire feed.',
    taglineHTML:        'Hide the <em>Pi</em>.<br>See the feed.',
  },
};

const DEFAULT_KEYWORDS = [
  'pi network','pinetwork','pi coin','picoin','pi crypto',
  'pi mainnet','mainnet pi','pi pioneer','pioneer pi','pi kyc',
  'pi node','pi browser','pi wallet','minepi','mine pi','$pi',
  'token pi','đồng pi','coin pi','ví pi','đào pi','tiền pi'
];

const $ = (id) => document.getElementById(id);
const toggle    = $('toggle');
const statusLab = $('statusLab');
const countEl   = $('count');
const kwTa      = $('keywords');
const saveBtn   = $('save');
const resetLink = $('resetKw');
const tagline   = $('tagline');
const foot      = $('foot');

let currentLang = 'vi';

function applyLang(lang) {
  const dict = i18n[lang] || i18n.vi;
  currentLang = lang in i18n ? lang : 'vi';

  // text content theo data-i18n
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict[key] != null) el.textContent = dict[key];
  });

  // placeholder
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (dict[key] != null) el.placeholder = dict[key];
  });

  // tagline có markup (<em>) → set qua innerHTML
  tagline.innerHTML = dict.taglineHTML;

  // foot có placeholder [F5] → đổi thành <kbd>F5</kbd>
  foot.innerHTML = dict.foot.replace('[F5]', '<kbd>F5</kbd>');

  // trạng thái toggle (label dynamic)
  paintStatus(toggle.checked);

  // active button
  document.querySelectorAll('.lang-btn').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-lang') === currentLang);
  });

  document.documentElement.lang = currentLang;
}

function paintStatus(enabled) {
  const dict = i18n[currentLang];
  statusLab.textContent = enabled ? dict.autoHideOn : dict.autoHideOff;
  statusLab.classList.toggle('on', enabled);
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

// ----- Khởi tạo từ storage -----
chrome.storage.local.get(['enabled', 'keywords', 'hiddenCount', 'lang'], (res) => {
  const enabled = res.enabled !== false;
  toggle.checked = enabled;
  countEl.textContent = res.hiddenCount || 0;

  const kws = (Array.isArray(res.keywords) && res.keywords.length)
    ? res.keywords
    : DEFAULT_KEYWORDS;
  kwTa.value = kws.join('\n');

  applyLang(res.lang || 'vi');
});

// ----- Toggle bật/tắt -----
toggle.addEventListener('change', async () => {
  const enabled = toggle.checked;
  paintStatus(enabled);
  chrome.storage.local.set({ enabled });
  const tab = await getActiveTab();
  if (tab && tab.id != null) {
    try { await chrome.tabs.sendMessage(tab.id, { action: 'toggle', enabled }); } catch (e) {}
  }
});

// ----- Lưu từ khóa -----
saveBtn.addEventListener('click', async () => {
  const kws = kwTa.value.split('\n').map((s) => s.trim()).filter(Boolean);
  chrome.storage.local.set({ keywords: kws });

  const tab = await getActiveTab();
  if (tab && tab.id != null) {
    try { await chrome.tabs.sendMessage(tab.id, { action: 'updateKeywords', keywords: kws }); } catch (e) {}
  }

  const original = i18n[currentLang].save;
  saveBtn.textContent = i18n[currentLang].saved;
  saveBtn.classList.add('saved');
  saveBtn.classList.remove('primary');
  setTimeout(() => {
    saveBtn.textContent = original;
    saveBtn.classList.remove('saved');
    saveBtn.classList.add('primary');
  }, 1400);
});

// ----- Khôi phục từ khóa mặc định -----
resetLink.addEventListener('click', (e) => {
  e.preventDefault();
  kwTa.value = DEFAULT_KEYWORDS.join('\n');
  kwTa.focus();
});

// ----- Đổi ngôn ngữ -----
document.querySelectorAll('.lang-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const lang = btn.getAttribute('data-lang');
    if (lang === currentLang) return;
    applyLang(lang);
    chrome.storage.local.set({ lang });
  });
});

// ----- Cập nhật counter real-time -----
setInterval(() => {
  chrome.storage.local.get(['hiddenCount'], (res) => {
    countEl.textContent = res.hiddenCount || 0;
  });
}, 1000);
