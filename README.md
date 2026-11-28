# Profile Basic — Phạm Vũ Tuấn Anh

[![Live Demo](https://img.shields.io/badge/Live%20Demo-phamtuan812.github.io%2Fprofile--basic-000000?style=for-the-badge&logo=githubpages&logoColor=white)](https://phamtuan812.github.io/profile-basic/)

> **Xem Demo trực tiếp tại đây:** https://phamtuan812.github.io/profile-basic/

Trang web bio profile cá nhân tối giản phong cách dark glass trong suốt, hỗ trợ video nền fullscreen, hiệu ứng khói trắng WebGL theo con trỏ, trình phát nhạc kèm lời bài hát đồng bộ `.lrc` và bộ đếm lượt xem / thả tim toàn cục.

## Tính năng chính

- **Video nền fullscreen sáng nguyên bản** (`assets/video/bg.mp4`) chạy `autoplay muted loop playsinline`, tự động fallback sang WebGL plasma (`scripts/plasma-effect.js`) nếu video lỗi.
- **Khung profile trong suốt & 3D Tilt**:
  - Card trong suốt không làm mờ nền video, nghiêng 3D mượt theo chuột (`tilt.min.js`).
  - Tên hiển thị với hiệu ứng ánh kim shimmer, glow thở và tia sáng `✦`.
  - Bio tự gõ (Typewriter), vị trí **Hải Phòng** nổi bật kèm pin phát sáng.
  - Dãy icon mạng xã hội monochrome phát sáng khi rê chuột.
- **Hiệu ứng khói trắng WebGL (Navier-Stokes Fluid Solver)** (`scripts/smoke-cursor.js`):
  - Giải mô phỏng chất lỏng 2D trên GPU (curl + vorticity confinement + buoyancy + Jacobi pressure).
  - Chỉ phát khói trắng khi di chuyển chuột, dừng chuột tự tan sạch, nổi trên toàn bộ giao diện.
- **Trình phát nhạc & Synced Lyrics `.lrc`**:
  - Hỗ trợ playlist nhiều bài, nút prev/next xoay vòng, tua trực tiếp trên thanh progress, phím tắt `Space` (dừng/phát) và `←` / `→` (tua 5 giây).
  - Nút âm lượng góc trái trên tự bung thanh trượt khi hover.
  - Lời bài hát đồng bộ chuẩn từ `lrclib.net`, sáng mượt cả câu đang hát với dải màu gradient glow.
- **Bộ đếm Lượt xem & Thả tim toàn cục** (`src/features/profileCounters.js`):
  - Chỉ tính `+1` view khi người xem bấm vào qua màn `click to enter...`, có cooldown 6 tiếng/thiết bị chống spam F5.
  - Bấm tim có hiệu ứng nảy lò xo, vòng sóng hồng và hạt tim/sao bắn tỏa lên.
  - Mặc định đồng bộ toàn cục qua `abacus.jasoncameron.dev` (không cần cấu hình), tự ưu tiên Firestore realtime nếu điền key thật vào `src/firebase/firebase.js`, và fallback `localStorage` khi offline.

## Cấu trúc thư mục

```text
profile-basic/
├── index.html                  # Trang chính, bố cục profile + trình phát nhạc & lyrics
├── serve.py                    # Local HTTP server hỗ trợ Range 206 (tua mượt MP3/MP4)
├── styles/
│   ├── custom-profile.css      # Toàn bộ giao diện, animation tên/tim/lyrics
│   └── tippy_scale.css         # Animation tooltip
├── scripts/
│   ├── smoke-cursor.js         # WebGL Navier-Stokes fluid white smoke cursor
│   ├── plasma-effect.js        # WebGL plasma fallback
│   ├── jquery-3.6.0.min.js     # Thư viện hỗ trợ tilt
│   ├── tilt.min.js             # Hiệu ứng nghiêng 3D card
│   ├── popper.min.js           # Định vị tooltip
│   ├── tippy-bundle.umd.min.js # Tooltip
│   └── typewritter.min.js      # Hiệu ứng gõ chữ bio
├── src/
│   ├── features/
│   │   └── profileCounters.js  # Logic đếm view & tim toàn cục + hiệu ứng bắn tim
│   └── firebase/
│       ├── firebase.js         # Cấu hình Firebase (tùy chọn)
│       └── firestore.js        # Reference Firestore (tùy chọn)
└── assets/
    ├── audio/                  # File nhạc .mp3
    ├── lyrics/                 # File lời bài hát đồng bộ .lrc
    ├── images/                 # Avatar, favicon, ảnh bìa nhạc
    └── video/
        └── bg.mp4              # Video nền fullscreen
```

## Chạy thử trên máy (Local)

Chạy bằng server tích hợp sẵn (hỗ trợ `Accept-Ranges: bytes` / `206 Partial Content` để tua nhạc mượt):

```bash
python serve.py
```

Sau đó mở trình duyệt tại: **http://localhost:8765**

## Tùy chỉnh nhanh

- **Đổi thông tin cá nhân / link MXH**: chỉnh trực tiếp trong `index.html`.
- **Đổi avatar / favicon**: thay `assets/images/avatar.jpg` và `assets/images/favicon.png`.
- **Đổi video nền**: thay `assets/video/bg.mp4`.
- **Thêm/đổi nhạc & lời**: thêm file `.mp3` vào `assets/audio/`, `.lrc` vào `assets/lyrics/` rồi cập nhật mảng `playlist` trong `index.html`.
- **Deploy miễn phí**: push lên GitHub và bật **GitHub Pages** (Source: `main` / root) hoặc kéo vào Vercel / Cloudflare Pages.
