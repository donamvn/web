# Kế Hoạch Backup & Hợp Nhất Website Trường THCS Hồng Vân 2 (3 Phân Hiệu)

## 1. Kiểm kê dữ liệu đã backup từ 2 website tiền thân

Toàn bộ dữ liệu công khai của 2 website trước khi sáp nhập đã được backup đầy đủ về thư mục `backup/` (đã kiểm tra toàn vẹn, **0 tệp lỗi / 0-byte**):

| Hạng mục | THCS Duyên Thái (`thcsduyenthai.thuongtin.edu.vn`) | Phân hiệu Liên Phương (`lienphuong.thuvienthongminh.vn`) |
|---|---|---|
| **Thư mục lưu trữ** | `backup/duyenthai/` | `backup/lienphuong/` |
| **Tổng số tệp & dung lượng** | **982 tệp** (~**1.027,45 MB**) | **1.175 tệp** (~**322,59 MB**) |
| **Nền tảng cũ** | EduPortal / VHV CMS | SmartLibrary (ASP.NET MVC) |
| **Trang chuyên mục / khung** | 40 trang chuyên mục + 31 mảnh phân trang module | 11 trang khung cổng thư viện & giới thiệu trường |
| **Tin tức / Bài viết** | **51** bài (`Article.News.detail`) | **205** bài (gồm **69** bài Bản tin thư viện + **136** bài tin tức/hoạt động) |
| **Văn bản / Kế hoạch PDF** | **15** văn bản pháp quy + **8** kế hoạch giáo dục PDF (2025–2026) | Chưa có kho văn bản riêng |
| **Nhân sự / Cơ cấu** | **4** hồ sơ nhân sự (Ban Giám hiệu, Tổ chuyên môn) | Thông tin giới thiệu lịch sử từ năm 1993 |
| **Media đa phương tiện** | **17** video clip + **1** album ảnh (Xuân yêu thương 2025) | **189** ảnh đại diện giải mã từ base64 + ảnh nhúng bài viết |
| **Tổng tài nguyên tải về** | **714 tệp** (ảnh gốc `/upload/`, PDF, CSS/JS) | **557 tệp** + ảnh thumbnail/embedded |
| **Khoảng thời gian dữ liệu** | **2017 – 2026** | **2010 – 2026** |
| **Dữ liệu đặc thù khác** | Mục tra cứu Bảng điểm & Thời khóa biểu | Cổng thư viện OPAC (**1.516** đầu sách, **23** bạn đọc) |

> **Nhận xét quan trọng từ dữ liệu thực tế:**
> - Trang `lienphuong.thuvienthongminh.vn` hiện đã đổi tiêu đề hiển thị thành **“Trường THCS Hồng Vân 2 – Phân hiệu Liên Phương”**, và trang `thcsduyenthai.thuongtin.edu.vn` cũng đã đăng nhiều bài mang tên **“Phân hiệu Duyên Thái”** trong năm 2026.
> - Hiện chưa có bài trùng tiêu đề tuyệt đối giữa 2 kho bài (`0` bài trùng khớp hoàn toàn), nhưng một số sự kiện chung năm 2025–2026 (Khai giảng, Tuần lễ học tập suốt đời, Giao lưu văn nghệ...) cần rà soát khi gắn thẻ phân hiệu để tránh hiển thị lặp trên trang chủ.
> - **Phân hiệu thứ 3** hiện chưa có website cũ nên chưa có dữ liệu lịch sử để di chuyển tự động; cần thu thập bộ hồ sơ khởi tạo riêng (lịch sử, địa chỉ, hình ảnh cơ sở vật chất, lãnh đạo phụ trách, tin tức mở đầu).

---

## 2. Kiến trúc Thông tin (Sitemap) Website Hợp Nhất

Website mới lấy thương hiệu chung **Trường THCS Hồng Vân 2**, đóng vai trò cổng thông tin thống nhất cho cả **3 phân hiệu**, trong đó mỗi bài viết/văn bản/sự kiện đều có **2 trục phân loại**:
- **Trục 1 — Phạm vi / Phân hiệu (`campus`):** `Toàn trường` | `Phân hiệu Duyên Thái` | `Phân hiệu Liên Phương` | `Phân hiệu [Thứ 3]`
- **Trục 2 — Chuyên mục nội dung (`category`)**

### Sơ đồ điều hướng (Menu chính đề xuất)

1. **Trang chủ**
   - Banner nhận diện chung **Trường THCS Hồng Vân 2** + thanh chọn nhanh **3 Phân hiệu** (xem tin/thông tin riêng của từng cơ sở chỉ với 1 lần bấm).
   - Tin nổi bật toàn trường & dòng thời gian hợp nhất từ 3 phân hiệu (có badge phân biệt màu cho từng phân hiệu).
   - Khối **Thông báo – Tuyển sinh – Lịch công tác tuần**.
   - Bảng số liệu tổng hợp (quy mô học sinh, giáo viên, thành tích, 3 điểm trường) + Bản đồ Google Maps 3 cơ sở.
2. **Giới thiệu**
   - Tổng quan **Trường THCS Hồng Vân 2** (chức năng, sứ mệnh, mô hình đào tạo sau sáp nhập).
   - **Ban Giám hiệu & Hội đồng trường** (cơ cấu chung toàn trường + Phó Hiệu trưởng phụ trách từng phân hiệu).
   - **Tổ chuyên môn & Công đoàn – Đoàn – Đội**.
   - **3 Trang Giới thiệu Phân hiệu** (sub-pages riêng):
     - *Phân hiệu Duyên Thái* (kế thừa nội dung từ `/gioi-thieu/gioi-thieu-chung` của Duyên Thái).
     - *Phân hiệu Liên Phương* (kế thừa lịch sử thành lập từ 1993 tại xã Liên Phương).
     - *Phân hiệu [Tên phân hiệu 3]* (bổ sung mới).
3. **Tin tức & Hoạt động**
   - Tin tức – Sự kiện chung & từng phân hiệu (lọc theo phân hiệu + năm học).
   - Thông báo từ Sở GD&ĐT / Phòng GD&ĐT / Nhà trường.
   - Hoạt động chuyên môn & Bồi dưỡng học sinh giỏi.
   - Hoạt động Đoàn – Đội & Ngoại khóa.
4. **Thư viện & Văn hóa đọc** *(gom thế mạnh của Liên Phương + Duyên Thái)*
   - Góc Văn hóa đọc – Giới thiệu sách – Ký sự thư viện (**69+** bài Bản tin thư viện từ Liên Phương + Giới thiệu sách Duyên Thái).
   - Liên kết trực tiếp sang hệ thống **Tra cứu sách Thư viện thông minh (OPAC)** của từng phân hiệu nếu vẫn duy trì nghiệp vụ mượn/trả sách trên `thuvienthongminh.vn`.
5. **Văn bản – Kế hoạch – Học liệu**
   - Văn bản chỉ đạo, Quyết định, Công văn Sở/Phòng (**15** văn bản từ Duyên Thái).
   - Kế hoạch giáo dục các môn học & Kho học liệu số (**8** kế hoạch PDF năm 2025–2026 từ Duyên Thái).
   - Tra cứu: Thời khóa biểu & Bảng điểm (phân tách tab theo từng phân hiệu).
6. **Thư viện Ảnh & Video**
   - Album ảnh sự kiện (có bộ lọc phân hiệu) + Kho video clip (**17** video từ Duyên Thái).
7. **Tuyển sinh & Liên hệ**
   - Hướng dẫn tuyển sinh đầu cấp lớp 6 theo từng phân hiệu / khu vực.
   - Địa chỉ, số điện thoại, email, bản đồ chỉ đường cho cả 3 phân hiệu và biểu mẫu liên hệ trực tuyến.

---

## 3. Kế hoạch Di chuyển & Chuẩn hóa Dữ liệu (Data Migration)

### 3.1. Mô hình dữ liệu thống nhất (Unified Content Schema)
Viết script chuyển đổi dữ liệu từ `backup/duyenthai/data/details.json` và `backup/lienphuong/data/articles.json` sang một cấu trúc JSON/DB chuẩn chung:
- `id`, `slug`, `title`, `summary`, `content_html`, `content_markdown`
- `campus`: `toan-truong` | `duyen-thai` | `lien-phuong` | `phan-hieu-3`
- `content_type`: `news` | `announcement` | `library` | `legal_doc` | `teaching_plan` | `photo_album` | `video` | `staff`
- `published_at` (chuẩn ISO-8601 `YYYY-MM-DD`, chuyển đổi từ chuỗi `"Thứ năm, 08/10/2026"` của Duyên Thái và `"10/12/2026"` của Liên Phương)
- `thumbnail_path`, `gallery_paths[]`, `attachments[]`, `source_site`, `legacy_url`

### 3.2. Quy tắc xử lý & làm sạch dữ liệu cũ
1. **Gắn nhãn nguồn mặc định:**
   - 51 tin tức, 17 video, 1 album ảnh, 8 kế hoạch giáo dục của `duyenthai` → gắn `campus: "duyen-thai"` (riêng văn bản Sở/Phòng gắn thêm nhãn `toan-truong`).
   - 205 bài viết của `lienphuong` → gắn `campus: "lien-phuong"`; trong đó 69 bài thuộc `ban-tin-thu-vien` đưa vào `content_type: "library"`.
2. **Làm sạch HTML & ảnh nhúng Base64:**
   - Các bài cũ của Liên Phương lưu ảnh đại diện và một số ảnh nội dung dạng Base64 rất nặng (tổng JSON gốc lên tới ~82 MB!). Khi di chuyển, thay toàn bộ chuỗi Base64 trong `ITEMIMG` và `<img src="data:image/...">` bằng đường dẫn tệp ảnh đã giải mã trong `backup/lienphuong/media/`.
   - Nén và chuyển đổi ảnh dung lượng lớn (từ gói ~1 GB của Duyên Thái) sang chuẩn web tối ưu (`.webp` chiều rộng tối đa `1600px` cho ảnh bài viết, `640px` cho thumbnail) nhưng vẫn giữ ảnh gốc trong kho `backup/` làm tư liệu lưu trữ.
3. **Chuẩn hóa hồ sơ nhân sự:**
   - Cập nhật lại danh sách Ban Giám hiệu và Tổ chuyên môn theo cơ cấu mới sau sáp nhập (lưu ý trong bản backup Duyên Thái có cả bài chia tay nguyên Hiệu trưởng Đinh Thị Thu Oanh nghỉ hưu và hồ sơ Phó Hiệu trưởng Lê Thị Hồng Thắm, cần cập nhật lại đúng chức danh hiện tại của Hiệu trưởng Lê Thúy Hạnh và lãnh đạo các phân hiệu).
4. **Chuyển hướng URL cũ (nếu giữ tên miền cũ):**
   - Dùng trường `legacy_url` trong dữ liệu đã backup để tạo bảng ánh xạ **301 Redirect** từ `thcsduyenthai.thuongtin.edu.vn/...` sang tên miền mới (nếu tên miền cũ vẫn do nhà trường quản lý DNS).

---

## 4. Đề xuất Giải pháp Kỹ thuật (Tech Stack)

Tùy vào nhân sự quản trị (giáo viên Tin học / văn thư) và yêu cầu quản lý của Phòng/Sở, đề xuất 2 phương án:

### Phương án A — Hiện đại, Tối ưu Tốc độ & Chi phí thấp (Khuyên dùng)
- **Frontend:** **Next.js** hoặc **Astro** (tối ưu SEO cho trường học, giao diện hiện đại, hỗ trợ bộ lọc tức thì 3 phân hiệu).
- **Quản trị nội dung (CMS):** **Directus** hoặc **Payload CMS** / **Sanity** (hoặc **Supabase + Admin Dashboard tự thiết kế** gọn nhẹ cho giáo viên đăng bài, chọn phân hiệu bằng 1 ô tick, upload PDF/ảnh kéo-thả).
- **Lưu trữ & Triển khai:** **Cloudflare Pages + Cloudflare R2** (lưu toàn bộ ~1,3 GB ảnh/PDF miễn phí hoặc chi phí cực thấp, CDN tốc độ cao tại Việt Nam).
- **Ưu điểm:** Toàn quyền thiết kế giao diện 3 phân hiệu mượt mà, không bị gò bó bởi giao diện mẫu cũ của EduPortal/SmartLibrary; tìm kiếm nhanh toàn bộ 256+ bài viết và văn bản; tự động hóa việc import toàn bộ dữ liệu từ `backup/` bằng script.

### Phương án B — Dễ vận hành truyền thống (WordPress hoặc giữ EduPortal)
- **WordPress** với Custom Post Types (`Tin tức`, `Văn bản`, `Nhân sự`, `Album`, `Video`) và Taxonomy `Phân hiệu` (`Toàn trường`, `Duyên Thái`, `Liên Phương`, `Phân hiệu 3`).
- **Hoặc** giữ cổng `EduPortal (VHV)` làm trang chính (nếu Sở GD&ĐT Hà Nội yêu cầu dùng hệ thống tên miền `*.edu.vn` chuẩn của ngành) và chỉ **import nội dung từ Liên Phương + bổ sung mục Phân hiệu 3** vào cổng VHV hiện có.
- **Lưu ý riêng cho Thư viện Thông minh (`thuvienthongminh.vn`):** Nền tảng này gắn liền với phần mềm quản lý thư viện trường học (1.516 sách, 23 bạn đọc). Do đó, kể cả khi gom toàn bộ tin tức về website mới, **nên giữ nguyên tài khoản OPAC của `lienphuong.thuvienthongminh.vn` để phục vụ tra cứu sách** và đặt nút **"Tra cứu Thư viện"** trên website hợp nhất trỏ sang.

---

## 5. Lộ trình Triển khai Đề xuất (5 Giai đoạn)

1. **Giai đoạn 1 — Hoàn thiện hồ sơ đầu vào (1–2 ngày):**
   - Chốt tên gọi chính thức của **Phân hiệu thứ 3**, tên miền chính thức của website hợp nhất, cơ cấu Ban Giám hiệu/Tổ chuyên môn hiện tại, và phương án kỹ thuật (A hay B).
   - Thu thập bài giới thiệu, địa chỉ, số điện thoại, ảnh đại diện và tin bài khởi tạo cho Phân hiệu thứ 3.
2. **Giai đoạn 2 — Chuẩn hóa dữ liệu hợp nhất (2–3 ngày):**
   - Viết script ETL gộp `backup/duyenthai` + `backup/lienphuong` thành bộ dữ liệu sạch (tách ảnh, tối ưu WebP, chuẩn hóa ngày tháng, phân loại chuyên mục & phân hiệu, rà soát bài trùng năm 2025–2026).
3. **Giai đoạn 3 — Thiết kế & Xây dựng Website (5–7 ngày):**
   - Dựng trang chủ, bộ lọc 3 phân hiệu, trang chi tiết bài viết, trình xem PDF văn bản/kế hoạch, trang sơ đồ tổ chức, thư viện ảnh/video và trang quản trị đăng bài.
4. **Giai đoạn 4 — Đổ dữ liệu & Kiểm thử (2–3 ngày):**
   - Import toàn bộ 256+ bài viết, 23 văn bản/kế hoạch PDF, 17 video, ảnh và kiểm tra hiển thị trên máy tính + điện thoại; test luồng đăng bài cho giáo viên phụ trách từng phân hiệu.
5. **Giai đoạn 5 — Vận hành & Chuyển tiếp (1–2 ngày):**
   - Trỏ tên miền chính thức, cấu hình SSL, gắn thông báo/chuyển hướng từ 2 trang cũ và bàn giao tài liệu hướng dẫn đăng bài.
