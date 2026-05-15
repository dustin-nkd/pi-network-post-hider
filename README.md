# Pi Network Post Hider

Extension Edge / Chrome tự động ẩn các bài viết Facebook có nhắc tới Pi Network — kể cả bài quảng cáo (Sponsored).
Edge/Chrome extension that auto-hides Facebook posts mentioning Pi Network — including sponsored ads.

---

## 🇻🇳 Tiếng Việt

### Cài đặt trên Microsoft Edge

1. Giải nén `pi-hider.zip` ra một thư mục bất kỳ (ví dụ `D:\pi-hider`).
2. Mở Edge, vào: `edge://extensions/`
3. Bật **Chế độ nhà phát triển** (Developer mode) ở góc dưới bên trái.
4. Bấm **Tải tiện ích đã giải nén** (Load unpacked), chọn thư mục vừa giải nén.
5. Ghim biểu tượng extension lên thanh công cụ.
6. Mở/Reload Facebook là chạy.

### Sử dụng

- Nhấn vào icon trên thanh công cụ để mở popup.
- **VI / EN**: chuyển ngôn ngữ giao diện popup (góc phải trên).
- **Tự động ẩn**: bật/tắt nhanh.
- **Bộ đếm**: số bài đã ẩn.
- **Từ khóa**: mỗi dòng một từ. Bấm **Lưu** để áp dụng.
- Sau khi đổi từ khóa, F5 lại Facebook để extension quét lại toàn bộ feed.

### Cập nhật phiên bản

Sau khi tải bản mới, vào `edge://extensions/`, tìm extension, bấm icon ↻ Reload (hoặc gỡ rồi load unpacked lại).

---

## 🇬🇧 English

### Install on Microsoft Edge

1. Unzip `pi-hider.zip` to any folder (e.g. `D:\pi-hider`).
2. Open Edge, go to: `edge://extensions/`
3. Enable **Developer mode** (bottom-left corner).
4. Click **Load unpacked**, select the unzipped folder.
5. Pin the extension icon to the toolbar.
6. Open or reload Facebook.

### Usage

- Click the toolbar icon to open the popup.
- **VI / EN**: switch popup language (top-right).
- **Auto-hide**: quick toggle on/off.
- **Counter**: number of hidden posts.
- **Keywords**: one per line. Click **Save** to apply.
- After changing keywords, press F5 on Facebook to re-scan the whole feed.

---

## Default keywords

```
pi network, pinetwork, pi coin, picoin, pi crypto,
pi mainnet, mainnet pi, pi pioneer, pioneer pi, pi kyc,
pi node, pi browser, pi wallet, minepi, mine pi, $pi,
token pi, đồng pi, coin pi, ví pi, đào pi, tiền pi
```

## How it works / Cách hoạt động

The content script scans `facebook.com` for two types of post containers:
- **Organic posts**: `div[role="article"]`
- **Sponsored ads**: detected via `[data-ad-rendering-role="story_message"]`, then walks up the DOM to find the post wrapper (the container holding both message and action bar — `like_button`, `comment_button`, `share_button`).

If any keyword appears in the post's `textContent` (case-insensitive), the container is set to `display: none`. A `MutationObserver` plus a 800ms safety-net interval catches lazily-loaded posts as you scroll. All processing happens locally in your browser; no data is sent anywhere.

## Notes / Lưu ý

- If Facebook changes its DOM, the extension may need updated selectors.
- Reels and Stories aren't touched (only the main feed).
- Posts that are only an image (no text/profile name match) cannot be detected — this is an inherent limit of text-based filtering.
