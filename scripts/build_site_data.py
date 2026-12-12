"""Chuyển đổi và nén dữ liệu từ backup (Duyên Thái & Liên Phương) + khởi tạo Phân hiệu chính Hà Hồi
sang bộ dữ liệu tĩnh tối ưu cho GitHub Pages tại site/public/."""

from __future__ import annotations

import hashlib
import html
import json
import os
import re
import shutil
import urllib.parse
from pathlib import Path

import lxml.html
from PIL import Image, ImageOps

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKUP_DT = ROOT_DIR / "backup" / "duyenthai"
BACKUP_LP = ROOT_DIR / "backup" / "lienphuong"

PUBLIC_DIR = ROOT_DIR / "site" / "public"
DATA_DIR = PUBLIC_DIR / "data"
POSTS_DIR = DATA_DIR / "posts"
MEDIA_DIR = PUBLIC_DIR / "media"
THUMBS_DIR = MEDIA_DIR / "thumbs"
INLINE_DIR = MEDIA_DIR / "inline"
ALBUMS_DIR = MEDIA_DIR / "albums"
STAFF_DIR = MEDIA_DIR / "staff"
DOCS_DIR = MEDIA_DIR / "docs"

JUNK_IMG_SUBSTRS = (
    "/Common/images/",
    "icon_print",
    "icon_letter",
    "nhat.png",
    "dam.png",
    "btn-share",
    "time.png",
    "no-image",
    "loading.gif",
    "pinterest.com",
)


def reset_output_dirs() -> None:
    for d in (POSTS_DIR, THUMBS_DIR, INLINE_DIR, ALBUMS_DIR, STAFF_DIR, DOCS_DIR):
        if d.exists():
            shutil.rmtree(d)
        d.mkdir(parents=True, exist_ok=True)


def clean_html_text(text: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(text or "")).strip()


def extract_iso_date(*candidates: str) -> str:
    for text in candidates:
        if not text:
            continue
        # Match DD/MM/YYYY
        m = re.search(r"(\d{1,2})/(\d{1,2})/(20\d{2})", text)
        if m:
            d, mo, y = int(m.group(1)), int(m.group(2)), int(m.group(3))
            if 1 <= mo <= 12 and 1 <= d <= 31:
                return f"{y:04d}-{mo:02d}-{d:02d}"
        # Match YYYY-MM-DD
        m2 = re.search(r"(20\d{2})-(\d{2})-(\d{2})", text)
        if m2:
            return m2.group(0)
        # Match /upload/29681/YYYYMMDD/
        m3 = re.search(r"/(20\d{2})(\d{2})(\d{2})/", text)
        if m3:
            return f"{m3.group(1)}-{m3.group(2)}-{m3.group(3)}"
    return "2025-01-01"


def compress_to_webp(
    src_path: Path,
    dest_path: Path,
    max_size: tuple[int, int],
    quality: int = 78,
) -> bool:
    if not src_path.exists() or src_path.stat().st_size == 0:
        return False
    if dest_path.exists() and dest_path.stat().st_size > 0:
        return True
    try:
        with Image.open(src_path) as img:
            img = ImageOps.exif_transpose(img)
            if img.mode in ("RGBA", "LA", "P"):
                bg = Image.new("RGB", img.size, (255, 255, 255))
                if img.mode == "P":
                    img = img.convert("RGBA")
                bg.paste(img, mask=img.split()[-1] if "A" in img.mode else None)
                img = bg
            elif img.mode != "RGB":
                img = img.convert("RGB")
            img.thumbnail(max_size, Image.Resampling.LANCZOS)
            dest_path.parent.mkdir(parents=True, exist_ok=True)
            img.save(dest_path, format="WEBP", quality=quality, method=4)
        return True
    except Exception:
        return False


def resolve_dt_asset(url: str, asset_map: dict[str, str]) -> Path | None:
    if not url:
        return None
    candidates = [url]
    if url.startswith("/"):
        candidates.append("https://thcsduyenthai.thuongtin.edu.vn" + url)
    # Also try stripping thumbnail prefix to get full-res upload
    m = re.search(r"/publish/thumbnail/\d+/[^/]+/(upload/.+)$", url)
    if m:
        orig_u = "https://thcsduyenthai.thuongtin.edu.vn/" + m.group(1)
        candidates.insert(0, orig_u)

    for cand in candidates:
        rel = asset_map.get(cand)
        if rel:
            p = BACKUP_DT / rel
            if p.exists() and p.stat().st_size > 0:
                return p
    # Fallback by path suffix under backup/duyenthai/media
    parsed = urllib.parse.urlparse(candidates[0])
    rel_p = urllib.parse.unquote(parsed.path).lstrip("/")
    if rel_p:
        direct = BACKUP_DT / "media" / rel_p
        if direct.exists() and direct.stat().st_size > 0:
            return direct
    return None


def classify_dt_category(url: str, title: str) -> str:
    low = (url + " " + title).lower()
    if "thong-bao" in low or "tuyen-sinh" in low or "hướng dẫn" in low:
        return "thong-bao"
    if "doan-the" in low or "ngoai-khoa" in low or "đoàn" in low or "trung thu" in low or "ngoài giờ" in low:
        return "doan-doi"
    if "chuyen-mon" in low or "chuyên đề" in low or "thành tích" in low or "bồi dưỡng" in low:
        return "chuyen-mon"
    if "gioi-thieu-sach" in low or "thư viện" in low or "đọc sách" in low or "học tập suốt đời" in low:
        return "thu-vien"
    return "tin-tuc"


def classify_lp_category(filters: list[str], title: str) -> str:
    low = title.lower()
    if "ban-tin-thu-vien" in filters:
        return "thu-vien"
    if any(k in low for k in ("sách", "thư viện", "văn hóa đọc", "góc sáng tạo", "đọc ", "báo ", "truyện")):
        return "thu-vien"
    if any(k in low for k in ("thông báo", "hướng dẫn", "kế hoạch")):
        return "thong-bao"
    return "tin-tuc"


def sanitize_fragment_html(node: lxml.html.HtmlElement, image_replacer=None) -> str:
    cloned = lxml.html.fromstring(lxml.html.tostring(node, encoding="unicode"))
    for bad in cloned.xpath(".//script | .//style | .//iframe[contains(@src,'facebook')] | .//*[contains(@class,'social') or contains(@class,'share')]"):
        bad.drop_tree()
    for img in cloned.xpath(".//img"):
        src = (img.get("src") or "").strip()
        if not src or any(j in src for j in JUNK_IMG_SUBSTRS):
            img.drop_tree()
            continue
        if image_replacer:
            new_src = image_replacer(src)
            if new_src:
                img.set("src", new_src)
            else:
                img.drop_tree()
        img.attrib.pop("width", None)
        img.attrib.pop("height", None)
        img.set("loading", "lazy")
    for el in cloned.xpath(".//*[@style]"):
        st = el.get("style", "")
        # Strip fixed widths that overflow mobile containers
        st = re.sub(r"width\s*:\s*\d+(?:px|pt)\s*;?", "", st, flags=re.I)
        if st.strip():
            el.set("style", st)
        else:
            el.attrib.pop("style", None)
    return lxml.html.tostring(cloned, encoding="unicode")


def process_duyenthai(
    articles: list[dict],
    videos: list[dict],
    documents: list[dict],
    albums: list[dict],
    staff_photos: dict[str, str],
) -> None:
    details = json.loads((BACKUP_DT / "data" / "details.json").read_text(encoding="utf-8"))
    asset_map = json.loads((BACKUP_DT / "data" / "asset_map.json").read_text(encoding="utf-8"))

    inline_counter = 0

    def copy_inline_img(src: str, prefix: str) -> str | None:
        nonlocal inline_counter
        src_path = resolve_dt_asset(src, asset_map)
        if not src_path:
            return None
        inline_counter += 1
        fname = f"{prefix}_{inline_counter}.webp"
        if compress_to_webp(src_path, INLINE_DIR / fname, (1280, 960), quality=80):
            return f"./media/inline/{fname}"
        return None

    news_idx = 0
    for rec in details:
        pid = rec.get("page_id") or ""
        raw_rel = rec.get("raw_html_file")
        if not raw_rel:
            continue
        html_path = BACKUP_DT / raw_rel
        if not html_path.exists():
            continue
        html_text = html_path.read_text(encoding="utf-8")
        doc = lxml.html.fromstring(html_text)
        og_img = (doc.xpath("//meta[@property='og:image']/@content") or [""])[0].strip()
        og_desc = clean_html_text((doc.xpath("//meta[@property='og:description']/@content") or [""])[0])
        time_txt = clean_html_text(" ".join(doc.xpath("(//article)[1]//*[contains(@class,'time-news')]/text()")))

        if pid == "Article.News.detail":
            news_idx += 1
            post_id = f"dt-{news_idx:03d}"
            thumb_rel = ""
            if og_img and not og_img.endswith("/"):
                src_p = resolve_dt_asset(og_img, asset_map)
                if src_p and compress_to_webp(src_p, THUMBS_DIR / f"{post_id}.webp", (640, 400), quality=78):
                    thumb_rel = f"./media/thumbs/{post_id}.webp"

            body_nodes = doc.xpath("(//article)[1]//div[contains(@class,'content-detail')]")
            if not body_nodes:
                body_nodes = doc.xpath("(//article)[1]//div[contains(@class,'article-content')]")
            content_html = ""
            if body_nodes:
                content_html = sanitize_fragment_html(
                    body_nodes[0],
                    image_replacer=lambda s: copy_inline_img(s, post_id),
                )
            if not content_html.strip():
                content_html = f"<p>{og_desc or rec.get('title','')}</p>"

            if not thumb_rel:
                # Try first inline image if og_image absent
                m_in = re.search(r'src="(\./media/inline/[^"]+)"', content_html)
                if m_in:
                    thumb_rel = m_in.group(1)

            pub_iso = extract_iso_date(rec.get("published_at", ""), time_txt, og_img)
            cat = classify_dt_category(rec.get("canonical_url", ""), rec.get("title", ""))
            summary = og_desc or clean_html_text(lxml.html.fromstring(f"<div>{content_html}</div>").text_content())[:220]

            articles.append({
                "id": post_id,
                "title": clean_html_text(rec.get("title", "")),
                "summary": summary[:240],
                "campus": "duyen-thai",
                "category": cat,
                "publishedAt": pub_iso,
                "thumbnail": thumb_rel,
                "sourceSite": "thcsduyenthai.thuongtin.edu.vn",
                "legacyUrl": rec.get("canonical_url", ""),
                "isSample": False,
            })
            (POSTS_DIR / f"{post_id}.json").write_text(
                json.dumps({
                    "id": post_id,
                    "title": clean_html_text(rec.get("title", "")),
                    "campus": "duyen-thai",
                    "category": cat,
                    "publishedAt": pub_iso,
                    "thumbnail": thumb_rel,
                    "legacyUrl": rec.get("canonical_url", ""),
                    "contentHtml": content_html,
                }, ensure_ascii=False),
                encoding="utf-8",
            )

        elif pid == "Article.Video.detail":
            yt_matches = re.findall(
                r"(?:youtube\.com/(?:embed/|watch\?v=)|youtu\.be/)([A-Za-z0-9_-]{11})",
                html_text,
            )
            if not yt_matches:
                continue
            yt_id = yt_matches[0]
            vid_id = f"vid-{len(videos) + 1:02d}"
            thumb_rel = ""
            if og_img and not og_img.endswith("/"):
                src_p = resolve_dt_asset(og_img, asset_map)
                if src_p and compress_to_webp(src_p, THUMBS_DIR / f"{vid_id}.webp", (640, 400), quality=78):
                    thumb_rel = f"./media/thumbs/{vid_id}.webp"
            pub_iso = extract_iso_date(time_txt, og_img, rec.get("title", ""))
            videos.append({
                "id": vid_id,
                "title": clean_html_text(rec.get("title", "")),
                "youtubeId": yt_id,
                "campus": "duyen-thai",
                "publishedAt": pub_iso,
                "thumbnail": thumb_rel or f"https://i.ytimg.com/vi/{yt_id}/hqdefault.jpg",
                "summary": og_desc or clean_html_text(rec.get("title", "")),
            })

        elif pid == "Article.PhotoAlbum.detail":
            raw_hrefs = doc.xpath("//div[contains(@class,'detail-photoalbum')]//a/@href")
            album_imgs: list[str] = []
            for idx, href in enumerate(raw_hrefs[:20], 1):
                src_p = resolve_dt_asset(href, asset_map)
                if src_p:
                    fname = f"album1_{idx:02d}.webp"
                    if compress_to_webp(src_p, ALBUMS_DIR / fname, (1280, 960), quality=80):
                        album_imgs.append(f"./media/albums/{fname}")
            if album_imgs:
                albums.append({
                    "id": "album-xuan-yeu-thuong-2025",
                    "title": clean_html_text(rec.get("title", "")),
                    "campus": "duyen-thai",
                    "publishedAt": "2025-03-21",
                    "cover": album_imgs[0],
                    "images": album_imgs,
                    "count": len(raw_hrefs),
                })

        elif pid in ("Article.PDF.detail", "Article.LegalDocument.detail"):
            doc_url = ""
            issuer = "Trường THCS Duyên Thái"
            pub_raw = ""
            if pid == "Article.PDF.detail":
                iframes = doc.xpath("//iframe[contains(@src,'viewer.html')]/@src")
                if iframes:
                    qs = urllib.parse.parse_qs(urllib.parse.urlparse(iframes[0]).query)
                    doc_url = (qs.get("file") or [""])[0]
            else:
                box = doc.xpath("//div[contains(@class,'legal-document-detailLayout-default')]")
                if box:
                    links = box[0].xpath(".//a[contains(@href,'/upload/')]/@href")
                    if links:
                        doc_url = links[0]
                    else:
                        iframes = box[0].xpath(".//iframe[contains(@src,'viewer.html')]/@src")
                        if iframes:
                            qs = urllib.parse.parse_qs(urllib.parse.urlparse(iframes[0]).query)
                            doc_url = (qs.get("file") or [""])[0]
                    for tr in box[0].xpath(".//tr"):
                        cells = [clean_html_text(c.text_content()) for c in tr.xpath("./td|./th")]
                        for i, c in enumerate(cells):
                            if "Cơ quan ban hành" in c and i + 1 < len(cells) and cells[i + 1]:
                                issuer = cells[i + 1]
                            if "Ngày ban hành" in c and i + 1 < len(cells) and cells[i + 1]:
                                pub_raw = cells[i + 1]

            local_file = ""
            file_ext = "pdf"
            file_size_kb = 0
            if doc_url:
                src_p = resolve_dt_asset(doc_url, asset_map)
                if src_p and src_p.exists() and src_p.stat().st_size < 12 * 1024 * 1024:
                    ext = src_p.suffix.lower().lstrip(".") or "pdf"
                    file_ext = ext
                    safe_name = f"doc_{len(documents) + 1:02d}_{src_p.stem[:50]}.{ext}"
                    safe_name = re.sub(r"[^a-zA-Z0-9._-]+", "_", safe_name)
                    shutil.copy2(src_p, DOCS_DIR / safe_name)
                    local_file = f"./media/docs/{safe_name}"
                    file_size_kb = max(1, src_p.stat().st_size // 1024)

            doc_type = "ke-hoach" if pid == "Article.PDF.detail" else "cong-van"
            pub_iso = extract_iso_date(pub_raw, doc_url, rec.get("title", ""))
            documents.append({
                "id": f"doc-{len(documents) + 1:02d}",
                "title": clean_html_text(rec.get("title", "")),
                "docType": doc_type,
                "campus": "duyen-thai" if doc_type == "ke-hoach" else "toan-truong",
                "issuer": issuer,
                "publishedAt": pub_iso,
                "fileUrl": local_file,
                "fileExt": file_ext,
                "fileSizeKb": file_size_kb,
            })

        elif pid == "Article.Person.detail":
            name = clean_html_text(rec.get("title", ""))
            if og_img and not og_img.endswith("/"):
                src_p = resolve_dt_asset(og_img, asset_map)
                if src_p:
                    slug_name = hashlib.md5(name.encode("utf-8")).hexdigest()[:8]
                    fname = f"staff_{slug_name}.webp"
                    if compress_to_webp(src_p, STAFF_DIR / fname, (480, 600), quality=82):
                        staff_photos[name] = f"./media/staff/{fname}"


def process_lienphuong(articles: list[dict]) -> None:
    lp_articles = json.loads((BACKUP_LP / "data" / "articles.json").read_text(encoding="utf-8"))
    emb_counter = 0

    for item in lp_articles:
        iid = item["item_id"]
        post_id = f"lp-{iid}"
        thumb_rel = ""
        raw_thumb = item.get("thumbnail_local")
        if raw_thumb:
            src_p = BACKUP_LP / raw_thumb
            if compress_to_webp(src_p, THUMBS_DIR / f"{post_id}.webp", (640, 400), quality=78):
                thumb_rel = f"./media/thumbs/{post_id}.webp"

        content_html = item.get("content_html") or ""
        if content_html.strip():
            try:
                frag = lxml.html.fromstring(f"<div>{content_html}</div>")

                def replace_lp_img(src: str) -> str | None:
                    nonlocal emb_counter
                    if src.startswith("data:image/"):
                        emb_counter += 1
                        # Check if we already decoded embedded images or skip giant blobs
                        cand = sorted((BACKUP_LP / "media" / "content_embedded").glob(f"item_{iid}_img_*"))
                        for c in cand:
                            out_name = f"lp_{iid}_{emb_counter}.webp"
                            if compress_to_webp(c, INLINE_DIR / out_name, (1280, 960), quality=80):
                                return f"./media/inline/{out_name}"
                        return None
                    if src.startswith(("http://", "https://")):
                        if "lienphuong.thuvienthongminh.vn" not in src:
                            return src
                    return None

                content_html = sanitize_fragment_html(frag, image_replacer=replace_lp_img)
            except Exception:
                pass

        if not clean_html_text(content_html):
            short = clean_html_text(re.sub(r"<[^>]+>", " ", item.get("short_content") or ""))
            content_html = f"<p>{short or item.get('title','')}</p>"

        pub_iso = extract_iso_date(item.get("published_at", ""), item.get("str_publish_date", ""))
        cat = classify_lp_category(item.get("filters") or [], item.get("title", ""))
        short_clean = clean_html_text(re.sub(r"<[^>]+>", " ", item.get("short_content") or ""))
        if not short_clean:
            short_clean = clean_html_text(item.get("content_text") or "")[:220]

        articles.append({
            "id": post_id,
            "title": clean_html_text(item.get("title", "")),
            "summary": short_clean[:240],
            "campus": "lien-phuong",
            "category": cat,
            "publishedAt": pub_iso,
            "thumbnail": thumb_rel,
            "sourceSite": "lienphuong.thuvienthongminh.vn",
            "legacyUrl": item.get("url", ""),
            "isSample": False,
        })
        (POSTS_DIR / f"{post_id}.json").write_text(
            json.dumps({
                "id": post_id,
                "title": clean_html_text(item.get("title", "")),
                "campus": "lien-phuong",
                "category": cat,
                "publishedAt": pub_iso,
                "thumbnail": thumb_rel,
                "legacyUrl": item.get("url", ""),
                "contentHtml": content_html,
            }, ensure_ascii=False),
            encoding="utf-8",
        )


def add_hahoi_sample_posts(articles: list[dict]) -> None:
    samples = [
        {
            "id": "hh-001",
            "title": "Ra mắt Cổng thông tin điện tử hợp nhất Trường THCS Hồng Vân 2 — Kết nối 3 phân hiệu Hà Hồi, Duyên Thái và Liên Phương",
            "summary": "Đánh dấu bước chuyển mình đồng bộ trong công tác quản lý, truyền thông và kết nối phụ huynh – học sinh trên toàn địa bàn xã mới, đặt trụ sở điều hành chính tại Phân hiệu Hà Hồi.",
            "campus": "toan-truong",
            "category": "thong-bao",
            "publishedAt": "2026-12-12",
            "thumbnail": "",
            "isSample": True,
            "contentHtml": (
                "<p><strong>(Bài viết khởi tạo mẫu cho giai đoạn sáp nhập)</strong> — Thực hiện lộ trình sắp xếp, tinh gọn và nâng cao chất lượng giáo dục toàn diện, "
                "<strong>Trường THCS Hồng Vân 2</strong> chính thức xây dựng Cổng thông tin điện tử hợp nhất cho cả 3 cơ sở gồm: "
                "<strong>Phân hiệu Hà Hồi (Phân hiệu chính)</strong>, <strong>Phân hiệu Duyên Thái</strong> và <strong>Phân hiệu Liên Phương</strong>.</p>"
                "<p>Toàn bộ thông báo điều hành, lịch công tác tuần, kế hoạch giáo dục, hoạt động chuyên môn, phong trào Đoàn – Đội và kho tư liệu video của 3 phân hiệu "
                "được quy tụ về một địa chỉ duy nhất, giúp phụ huynh và học sinh tra cứu thuận tiện chỉ với bộ lọc theo từng phân hiệu.</p>"
                "<p>Các dữ liệu lịch sử từ hai trang tiền thân (Duyên Thái từ năm 2017 và Liên Phương từ năm 2010) đều được bảo toàn nguyên vẹn trên hệ thống mới.</p>"
            ),
        },
        {
            "id": "hh-002",
            "title": "[Mẫu khởi tạo] Phân hiệu chính Hà Hồi: Trung tâm điều phối chuyên môn và hoạt động mũi nhọn của Trường THCS Hồng Vân 2",
            "summary": "Giới thiệu vai trò trung tâm điều hành của Phân hiệu Hà Hồi — nơi đặt văn phòng Ban Giám hiệu và điều phối các kỳ thi học sinh giỏi, sinh hoạt cụm chuyên môn.",
            "campus": "ha-hoi",
            "category": "tin-tuc",
            "publishedAt": "2026-12-10",
            "thumbnail": "",
            "isSample": True,
            "contentHtml": (
                "<p><strong>(Nội dung mẫu — chờ cập nhật ảnh và bài giới thiệu chính thức của Phân hiệu Hà Hồi)</strong></p>"
                "<p>Là <strong>Phân hiệu chính</strong> của Trường THCS Hồng Vân 2, Phân hiệu Hà Hồi giữ vai trò đầu mối điều hành chung công tác hành chính, "
                "quản lý chất lượng dạy – học và tổ chức các hội nghị giao ban, sinh hoạt chuyên môn liên phân hiệu.</p>"
                "<p>Khi nhà trường bổ sung hình ảnh thực tế, lịch sử truyền thống và tin bài hoạt động tại cơ sở Hà Hồi, các tin tức sẽ hiển thị đồng bộ tại mục này.</p>"
            ),
        },
        {
            "id": "hh-003",
            "title": "[Mẫu khởi tạo] Kế hoạch sinh hoạt chuyên môn liên phân hiệu Tổ Toán – Tin học kỳ I năm học 2026–2027",
            "summary": "Tổ chuyên môn Toán – Tin tổ chức dự giờ, trao đổi chuyên đề ứng dụng công nghệ số và thống nhất bộ đề kiểm tra giữa các phân hiệu Hà Hồi, Duyên Thái và Liên Phương.",
            "campus": "ha-hoi",
            "category": "chuyen-mon",
            "publishedAt": "2026-11-28",
            "thumbnail": "",
            "isSample": True,
            "contentHtml": (
                "<p><strong>(Bài viết mẫu minh họa chuyên mục Hoạt động chuyên môn tại Phân hiệu chính Hà Hồi)</strong></p>"
                "<p>Nhằm bảo đảm mặt bằng chất lượng đồng đều giữa 3 phân hiệu, Tổ chuyên môn Toán – Tin (do Cô Dương Thanh Nga làm Tổ trưởng) "
                "đã tổ chức chuyên đề liên phân hiệu tại Phân hiệu Hà Hồi với sự tham gia của giáo viên cả 3 cơ sở.</p>"
                "<p>Các thầy cô thống nhất kế hoạch giảng dạy, chia sẻ học liệu số và phương pháp ôn thi vào lớp 10 THPT đạt hiệu quả cao.</p>"
            ),
        },
        {
            "id": "hh-004",
            "title": "[Mẫu khởi tạo] Hướng dẫn phụ huynh và học sinh theo dõi tin tức, thời khóa biểu theo từng phân hiệu",
            "summary": "Phụ huynh có thể bấm chọn tên phân hiệu ngay trên thanh lọc đầu trang để xem riêng thông báo tuyển sinh, lịch học và hoạt động ngoại khóa tại cơ sở con em mình theo học.",
            "campus": "toan-truong",
            "category": "thong-bao",
            "publishedAt": "2026-11-15",
            "thumbnail": "",
            "isSample": True,
            "contentHtml": (
                "<p><strong>(Hướng dẫn sử dụng Cổng thông tin hợp nhất)</strong></p>"
                "<ul><li><strong>Xem chung toàn trường:</strong> Giữ nguyên chế độ <em>Tất cả 3 Phân hiệu</em> để nắm các thông báo chỉ đạo của Ban Giám hiệu và các sự kiện lớn.</li>"
                "<li><strong>Xem riêng từng cơ sở:</strong> Chọn <em>Phân hiệu Hà Hồi (Chính)</em>, <em>Phân hiệu Duyên Thái</em> hoặc <em>Phân hiệu Liên Phương</em> ở thanh lọc phía trên.</li>"
                "<li><strong>Xem Video hoạt động:</strong> Vào mục <em>Video &amp; Ảnh</em> để xem các phóng sự, podcast và lễ kỷ niệm phát trực tiếp từ kênh YouTube nhà trường.</li></ul>"
            ),
        },
    ]

    for s in samples:
        articles.append({
            "id": s["id"],
            "title": s["title"],
            "summary": s["summary"],
            "campus": s["campus"],
            "category": s["category"],
            "publishedAt": s["publishedAt"],
            "thumbnail": s["thumbnail"],
            "sourceSite": "hongvan2.edu.vn",
            "legacyUrl": "",
            "isSample": True,
        })
        (POSTS_DIR / f"{s['id']}.json").write_text(
            json.dumps({
                "id": s["id"],
                "title": s["title"],
                "campus": s["campus"],
                "category": s["category"],
                "publishedAt": s["publishedAt"],
                "thumbnail": s["thumbnail"],
                "legacyUrl": "",
                "contentHtml": s["contentHtml"],
            }, ensure_ascii=False),
            encoding="utf-8",
        )


def main() -> None:
    reset_output_dirs()
    articles: list[dict] = []
    videos: list[dict] = []
    documents: list[dict] = []
    albums: list[dict] = []
    staff_photos: dict[str, str] = {}

    print("[1/4] Processing Duyen Thai backup...")
    process_duyenthai(articles, videos, documents, albums, staff_photos)

    print("[2/4] Processing Lien Phuong backup...")
    process_lienphuong(articles)

    print("[3/4] Adding Ha Hoi main campus & unified sample articles...")
    add_hahoi_sample_posts(articles)

    # Sort newest first
    articles.sort(key=lambda x: x["publishedAt"], reverse=True)
    videos.sort(key=lambda x: x["publishedAt"], reverse=True)
    documents.sort(key=lambda x: x["publishedAt"], reverse=True)

    lp_info = json.loads((BACKUP_LP / "data" / "school_info.json").read_text(encoding="utf-8"))
    dt_info = json.loads((BACKUP_DT / "data" / "school_info.json").read_text(encoding="utf-8"))

    site_data = {
        "school": {
            "name": "Trường THCS Hồng Vân 2",
            "shortName": "THCS Hồng Vân 2",
            "tagline": "Cổng thông tin điện tử hợp nhất 3 phân hiệu • Hà Hồi (Chính) – Duyên Thái – Liên Phương",
            "location": "Thành phố Hà Nội",
            "opacUrl": "http://lienphuong.thuvienthongminh.vn/SearchOpac/Index?materialtype=b&limit=12&Zdbname=-1&isHiddenFormSearch=true&display=icon&titlePage=S%C3%A1ch%20b%C3%A1o%20gi%E1%BA%A5y&pageindex=1",
            "libraryBooksCount": int(lp_info.get("total_books") or 1516),
        },
        "campuses": [
            {
                "id": "ha-hoi",
                "name": "Phân hiệu Hà Hồi",
                "shortLabel": "Hà Hồi",
                "roleBadge": "Phân hiệu chính • Trụ sở điều hành",
                "isMain": True,
                "address": "Xã Hà Hồi, Thành phố Hà Nội (cần bổ sung số nhà/thôn cụ thể)",
                "phone": "Đang cập nhật",
                "email": "Đang cập nhật",
                "legacyUrl": "",
                "summary": "Phân hiệu chính nơi đặt văn phòng điều hành trung tâm của Trường THCS Hồng Vân 2 sau sáp nhập, điều phối các hoạt động chuyên môn và phong trào chung toàn trường.",
                "historyText": "Phân hiệu Hà Hồi đảm nhận vai trò cơ sở trung tâm (trụ sở chính) của Trường THCS Hồng Vân 2. Hồ sơ lịch sử, hình ảnh cơ sở vật chất và danh sách nhân sự phụ trách đang được chuẩn bị để cập nhật đồng bộ.",
            },
            {
                "id": "duyen-thai",
                "name": "Phân hiệu Duyên Thái",
                "shortLabel": "Duyên Thái",
                "roleBadge": "Phân hiệu trực thuộc",
                "isMain": False,
                "address": "Duyên Thái, Thành phố Hà Nội",
                "phone": "02433769672",
                "email": "c2duyenthai-tht@hanoiedu.vn",
                "legacyUrl": "https://thcsduyenthai.thuongtin.edu.vn",
                "summary": "Tiền thân là Trường THCS Duyên Thái — mô hình giáo dục chất lượng cao, giàu thành tích học sinh giỏi, thi vào lớp 10 THPT và hoạt động truyền thông video sôi nổi.",
                "historyText": dt_info.get("intro_text", ""),
            },
            {
                "id": "lien-phuong",
                "name": "Phân hiệu Liên Phương",
                "shortLabel": "Liên Phương",
                "roleBadge": "Phân hiệu trực thuộc",
                "isMain": False,
                "address": "Trục đường liên xã giữa thôn Bạch Liên và Phương Quế, Liên Phương, Hà Nội",
                "phone": "Đang cập nhật",
                "email": "Đang cập nhật",
                "legacyUrl": "http://lienphuong.thuvienthongminh.vn/News/overviews",
                "summary": "Tiền thân là Trường THCS Liên Phương thành lập năm 1993, nổi bật với mô hình Thư viện thông minh (1.516 đầu sách) và 205 bài viết lan tỏa văn hóa đọc từ năm 2010–2026.",
                "historyText": lp_info.get("intro_detail", ""),
            },
        ],
        "staff": [
            {
                "name": "Cô Lê Thúy Hạnh",
                "role": "Hiệu trưởng Trường THCS Hồng Vân 2",
                "campus": "toan-truong",
                "photo": "",
                "note": "Phụ trách điều hành chung cả 3 phân hiệu",
            },
            {
                "name": "Cô Lê Thị Hồng Thắm",
                "role": "Phó Hiệu trưởng phụ trách Phân hiệu Duyên Thái",
                "campus": "duyen-thai",
                "photo": staff_photos.get("Lê Thị Hồng Thắm", ""),
                "note": "Trình độ: Thạc sĩ",
            },
            {
                "name": "Cô Dương Thanh Nga",
                "role": "Tổ trưởng Tổ chuyên môn Toán – Tin",
                "campus": "duyen-thai",
                "photo": "",
                "note": "Điều phối chuyên môn khối Toán – Tin",
            },
            {
                "name": "Cô Nguyễn Thị Khánh Huyền",
                "role": "Giáo viên môn Toán",
                "campus": "duyen-thai",
                "photo": "",
                "note": "Tổ chuyên môn Toán – Tin",
            },
            {
                "name": "Cô Nguyễn Thị Kim Ngân",
                "role": "Tổ trưởng Tổ Khoa học xã hội",
                "campus": "duyen-thai",
                "photo": staff_photos.get("Nguyễn Thị Kim Ngân", ""),
                "note": "Trình độ: Đại học",
            },
        ],
        "stats": {
            "totalCampuses": 3,
            "totalArticles": len(articles),
            "totalVideos": len(videos),
            "totalDocuments": len(documents),
            "totalLibraryPosts": sum(1 for a in articles if a["category"] == "thu-vien"),
            "totalBooks": int(lp_info.get("total_books") or 1516),
        },
        "articles": articles,
        "videos": videos,
        "documents": documents,
        "albums": albums,
    }

    print("[4/4] Writing site-data.json...")
    (DATA_DIR / "site-data.json").write_text(
        json.dumps(site_data, ensure_ascii=False),
        encoding="utf-8",
    )

    total_bytes = sum(f.stat().st_size for f in PUBLIC_DIR.rglob("*") if f.is_file())
    print("=== BUILD SITE DATA DONE ===")
    print(f"Articles: {len(articles)} (HH/ToanTruong={sum(1 for a in articles if a['campus'] in ('ha-hoi','toan-truong'))}, DT={sum(1 for a in articles if a['campus']=='duyen-thai')}, LP={sum(1 for a in articles if a['campus']=='lien-phuong')})")
    print(f"Videos: {len(videos)} | Documents: {len(documents)} | Albums: {len(albums)}")
    print(f"Total site/public size: {total_bytes / (1024 * 1024):.2f} MB")


if __name__ == "__main__":
    main()
