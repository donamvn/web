# Hướng dẫn Triển khai GitHub Pages Pro, Tên miền riêng & YouTube Embed

## 1. Đánh giá phương án GitHub Pages (gói Pro) + Nhúng YouTube

### 1.1. Có khả thi và ổn định không?
**Rất ổn định và là phương án tiết kiệm chi phí nhất cho trường học**, đặc biệt khi đã tối ưu dữ liệu như bản prototype hiện tại:
- **Chi phí hosting:** **0 đồng/tháng** (nếu đã có GitHub Pro, bạn còn được bật GitHub Pages cho **Private Repository** và tăng giới hạn Actions/lưu trữ).
- **Tên miền riêng & SSL miễn phí:** Gắn trực tiếp tên miền riêng (ví dụ `thcshongvan2.edu.vn`), GitHub Pages tự động cấp chứng chỉ HTTPS (Let's Encrypt) và CDN toàn cầu qua Fastly.
- **Dung lượng hiện tại vs. Giới hạn GitHub Pages:**
  - Giới hạn bản build GitHub Pages: tối đa **1 GB** cho site xuất bản, băng thông mềm **100 GB/tháng**, khuyến nghị repo < 1–5 GB.
  - Dữ liệu gốc backup từ 2 trang cũ là ~**1,35 GB**, nhưng sau khi chạy `scripts/build_site_data.py` (nén ảnh WebP + tách JSON từng bài), toàn bộ `site/public/` chỉ còn **~79 MB** (chưa tới 8% trần 1 GB), tải trang rất nhanh.

### 1.2. Nhúng Video từ YouTube (`youtube-nocookie.com`)
- **Rất nên làm:** Tuyệt đối **không** upload file `.mp4` trực tiếp lên GitHub Pages (vì GitHub giới hạn 100 MB/tệp và nhanh chạm trần băng thông 100 GB/tháng).
- **Ưu điểm YouTube Embed:** Không tốn dung lượng repo, tự thích ứng tốc độ mạng (360p–1080p), lưu giữ bền vững trên kênh YouTube chính thức của trường.
- **Tối ưu đã áp dụng trong giao diện:** Sử dụng **Lite YouTube Embed** (`src/components/LiteYouTube.tsx`): khi mở trang chỉ tải ảnh đại diện nhẹ, chỉ khi người dùng bấm Play mới tải iframe YouTube (`youtube-nocookie.com` — hạn chế theo dõi/cookie quảng cáo khi phát trên web trường học).
- *Lưu ý nhỏ khi đăng video lên YouTube:* Nên đăng bằng **tài khoản Google/YouTube chính thức của nhà trường**, để chế độ **Công khai (Public)** hoặc **Không công khai (Unlisted)**, **tắt mục "Cho phép kiếm tiền/quảng cáo"** (nếu không thuộc đối tác kiếm tiền, vẫn đảm bảo tắt hiển thị đề xuất rác bằng `rel=0`) và đặt tên chuẩn có tên phân hiệu.

### 1.3. Những điểm cần lưu ý khi vận hành lâu dài với GitHub Pages
1. **Đăng bài mới cho giáo viên không rành code:**
   - GitHub Pages là web tĩnh, không có trang Admin PHP/Database mặc định như WordPress.
   - **Giải pháp ghép thêm hoàn toàn miễn phí:** Dùng **Pages CMS** (`pagescms.org`) hoặc **Decap CMS** kết nối trực tiếp vào repo GitHub: thầy cô đăng nhập bằng tài khoản GitHub được phân quyền, soạn bài trên giao diện giống Word, kéo-thả ảnh và dán link YouTube → hệ thống tự commit vào repo và GitHub Actions tự build lại web sau ~40 giây!
2. **File đính kèm dung lượng lớn (PDF/Video/Bộ ảnh gốc):**
   - Nên giữ ảnh dưới `1 MB/ảnh` (nén WebP trước khi đưa lên repo) và chỉ giữ các PDF thiết yếu (< 10 MB) trong repo; các kho tài liệu học tập nặng (hàng trăm MB) nên đặt trên Google Drive của trường hoặc Cloudflare R2 rồi gắn link vào mục **Văn bản – Học liệu**.
3. **Tính năng động (Biểu mẫu liên hệ / Tra cứu điểm cá nhân):**
   - Form liên hệ trên web tĩnh có thể nối qua **Formspree / Web3Forms / Google Forms** (miễn phí). Tra cứu bảng điểm/học bạ nên liên kết sang hệ thống quản lý điểm của Sở/Ngành (SMAS/VnEdu).

---

## 2. Các bước đưa Website lên GitHub Pages Pro & Trỏ Tên miền riêng

### Bước 1: Đưa mã nguồn lên GitHub Repository (Private Repo)
1. Tạo 1 repository mới trên GitHub (ví dụ `web-thcs-hongvan2`), có thể chọn **Private** vì tài khoản có **GitHub Pro**.
2. Kiểm tra tệp `.gitignore` ở thư mục gốc đã loại trừ `backup/` (~1,35 GB dữ liệu thô chỉ lưu làm bản dự phòng trên máy hoặc ổ cứng rời/Drive, không push lên Git).
3. Push mã nguồn lên nhánh `main` (GitHub Actions workflow tại `.github/workflows/deploy-pages.yml` đã được cấu hình sẵn).

### Bước 2: Bật GitHub Pages dùng GitHub Actions
1. Vào **Repository → Settings → Pages**.
2. Tại mục **Build and deployment → Source**, chọn **GitHub Actions**.
3. Đợi workflow `Deploy THCS Hong Van 2 to GitHub Pages` chạy xong (khoảng 1 phút), website sẽ chạy thử ngay tại `https://<username>.github.io/<repo-name>/`.

### Bước 3: Gắn Tên miền riêng (`Custom Domain`)
1. Đổi tên tệp `site/public/CNAME.example` thành `site/public/CNAME` và ghi đúng 1 dòng tên miền bạn đã mua (ví dụ: `thcshongvan2.edu.vn`), sau đó commit & push.
2. Tại trang quản lý DNS của nhà cung cấp tên miền (hoặc Cloudflare DNS):
   - Trỏ bản ghi **A** cho tên miền gốc (`@`) tới 4 IP của GitHub Pages:
     - `185.199.108.153`
     - `185.199.109.153`
     - `185.199.110.153`
     - `185.199.111.153`
   - Trỏ bản ghi **CNAME** cho `www` về `<username>.github.io`.
3. Quay lại **Settings → Pages → Custom domain**, nhập tên miền, đợi DNS xác nhận xanh và tích chọn **Enforce HTTPS**.
