"""Backup toàn bộ nội dung và tài nguyên từ lienphuong.thuvienthongminh.vn."""

from __future__ import annotations

import base64
import hashlib
import json
import os
import re
import time
import urllib.parse
from pathlib import Path

import lxml.html
import requests
import urllib3

urllib3.disable_warnings()

BASE_URL = "http://lienphuong.thuvienthongminh.vn"
ROOT_DIR = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT_DIR / "backup" / "lienphuong"
PAGES_DIR = OUT_DIR / "pages"
DATA_DIR = OUT_DIR / "data"
MEDIA_DIR = OUT_DIR / "media"

ATTACHMENT_EXTS = (
    ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
    ".zip", ".rar", ".7z", ".mp4", ".mp3", ".webm",
)
IMAGE_EXTS = (".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".svg")


def create_session() -> requests.Session:
    session = requests.Session()
    session.headers.update({
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        ),
        "Accept-Language": "vi-VN,vi;q=0.9,en;q=0.8",
    })
    session.verify = False
    return session


def fetch_with_retry(
    session: requests.Session,
    method: str,
    url: str,
    delay: float = 0.25,
    retries: int = 4,
    **kwargs,
) -> requests.Response:
    last_exc: Exception | None = None
    for attempt in range(retries):
        time.sleep(delay * (1 + attempt * 0.5))
        try:
            resp = session.request(method, url, timeout=45, **kwargs)
            if resp.status_code in (429, 500, 502, 503, 504):
                time.sleep(1.5 * (attempt + 1))
                continue
            return resp
        except Exception as exc:
            last_exc = exc
            time.sleep(1.0 * (attempt + 1))
    if last_exc:
        raise last_exc
    raise RuntimeError(f"Failed to fetch {url} after {retries} retries")


def safe_slug(text: str, max_len: int = 120) -> str:
    cleaned = urllib.parse.unquote(text.strip().strip("/"))
    cleaned = re.sub(r'[<>:"/\\|?*\x00-\x1f]+', "_", cleaned)
    cleaned = re.sub(r"_+", "_", cleaned).strip("._")
    if not cleaned:
        cleaned = "index"
    if len(cleaned) > max_len:
        digest = hashlib.md5(text.encode("utf-8")).hexdigest()[:8]
        cleaned = f"{cleaned[:max_len - 9]}_{digest}"
    return cleaned


def detect_image_ext(raw_bytes: bytes) -> str:
    if raw_bytes.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if raw_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if raw_bytes.startswith((b"GIF87a", b"GIF89a")):
        return ".gif"
    if raw_bytes.startswith(b"RIFF") and b"WEBP" in raw_bytes[:16]:
        return ".webp"
    if raw_bytes.startswith(b"BM"):
        return ".bmp"
    if b"<svg" in raw_bytes[:200].lower():
        return ".svg"
    return ".jpg"


def decode_and_save_base64_image(raw_val: str, target_stem: Path) -> str | None:
    if not raw_val or not isinstance(raw_val, str):
        return None
    val = raw_val.strip()
    ext_hint = ""
    if val.startswith("data:image/"):
        header, _, b64_part = val.partition(",")
        if not b64_part:
            return None
        fmt = header.split(";")[0].split("/")[-1].lower()
        if fmt == "jpeg":
            fmt = "jpg"
        elif fmt == "svg+xml":
            fmt = "svg"
        ext_hint = f".{fmt}"
        val = b64_part

    # Clean whitespace
    val_clean = re.sub(r"\s+", "", val)
    if len(val_clean) < 32:
        return None
    try:
        img_bytes = base64.b64decode(val_clean, validate=False)
    except Exception:
        return None
    if len(img_bytes) < 32:
        return None

    ext = ext_hint or detect_image_ext(img_bytes)
    target = target_stem.with_suffix(ext)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(img_bytes)
    return str(target.relative_to(OUT_DIR)).replace("\\", "/")


def normalize_url(href: str, current_url: str = BASE_URL) -> str | None:
    if not href:
        return None
    href = href.strip()
    if href.startswith(("javascript:", "mailto:", "tel:", "#", "data:")):
        return None
    full = urllib.parse.urljoin(current_url, href)
    parsed = urllib.parse.urlparse(full)
    if parsed.scheme not in ("http", "https"):
        return None
    return full


def is_internal(url: str) -> bool:
    host = urllib.parse.urlparse(url).netloc.lower()
    return host in ("lienphuong.thuvienthongminh.vn", "")


def download_asset(
    session: requests.Session,
    url: str,
    downloaded_map: dict[str, str],
) -> str | None:
    if url in downloaded_map:
        return downloaded_map[url]

    parsed = urllib.parse.urlparse(url)
    rel_path = urllib.parse.unquote(parsed.path).lstrip("/")
    if not rel_path:
        return None
    parts = [safe_slug(p, max_len=100) for p in rel_path.split("/") if p]
    if not parts:
        return None
    orig_name = urllib.parse.unquote(parsed.path.split("/")[-1])
    _, ext = os.path.splitext(orig_name)
    if ext and not parts[-1].lower().endswith(ext.lower()):
        parts[-1] = parts[-1] + ext.lower()
    if parsed.query:
        qhash = hashlib.md5(parsed.query.encode("utf-8")).hexdigest()[:8]
        stem, e2 = os.path.splitext(parts[-1])
        parts[-1] = f"{stem}_{qhash}{e2}"

    target = MEDIA_DIR.joinpath(*parts)
    if len(str(target)) > 220:
        h = hashlib.md5(url.encode("utf-8")).hexdigest()
        target = MEDIA_DIR / "_long" / f"{h}{ext.lower() or '.bin'}"
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists() and target.stat().st_size > 0:
        rel_str = str(target.relative_to(OUT_DIR)).replace("\\", "/")
        downloaded_map[url] = rel_str
        return rel_str

    try:
        resp = fetch_with_retry(session, "GET", url, delay=0.12, retries=3, stream=True)
        if resp.status_code == 200 and resp.content:
            ctype = resp.headers.get("Content-Type", "").lower()
            if "text/html" in ctype and not target.suffix.lower() in (".html", ".htm"):
                return None
            if not target.suffix and "image/" in ctype:
                target = target.with_suffix(detect_image_ext(resp.content))
            target.write_bytes(resp.content)
            rel_str = str(target.relative_to(OUT_DIR)).replace("\\", "/")
            downloaded_map[url] = rel_str
            return rel_str
    except Exception as exc:
        print(f"  [WARN] Asset failed {url}: {exc}")
    return None


def save_html(sub_folder: str, name_key: str, html_text: str) -> str:
    folder = PAGES_DIR / sub_folder
    folder.mkdir(parents=True, exist_ok=True)
    fpath = folder / f"{safe_slug(name_key)}.html"
    fpath.write_text(html_text, encoding="utf-8")
    return str(fpath.relative_to(OUT_DIR)).replace("\\", "/")


def main() -> None:
    for d in (PAGES_DIR, DATA_DIR, MEDIA_DIR):
        d.mkdir(parents=True, exist_ok=True)

    session = create_session()
    downloaded_map: dict[str, str] = {}

    # 1. Backup core portal pages
    core_paths = [
        "/",
        "/portal",
        "/smartlibrary/school",
        "/smartlibrary/news",
        "/News/overviews",
        "/News/overviews/ban-tin-thu-vien",
        "/News/Index/tat-ca/ban-tin-thu-vien",
        "/Contacts/AddContact",
        "/Smartlibrary/Interactive",
        "/DigitalDocument/Index?currentTreeId=-1&currentViewId=new&display=icon",
        "/SearchOpac/Index?materialtype=b&limit=12&Zdbname=-1&isHiddenFormSearch=true&display=icon&titlePage=S%C3%A1ch%20b%C3%A1o%20gi%E1%BA%A5y&pageindex=1",
    ]
    print(f"[1/5] Fetching {len(core_paths)} core portal pages...")
    core_pages_meta: list[dict] = []
    school_info: dict = {}

    for p in core_paths:
        url = BASE_URL + p
        resp = fetch_with_retry(session, "GET", url, delay=0.25)
        if resp.status_code != 200:
            print(f"  [WARN] {p} -> HTTP {resp.status_code}")
            continue
        raw_file = save_html("core", p.strip("/") or "home", resp.text)
        doc = lxml.html.fromstring(resp.text)

        # Download CSS/JS/images on core pages
        for src in doc.xpath("//img/@src | //link[@rel='stylesheet']/@href | //script/@src"):
            u = normalize_url(src, url)
            if u and is_internal(u) and "/News/DisplayImage" not in u:
                download_asset(session, u, downloaded_map)

        if p == "/smartlibrary/school":
            name_el = doc.xpath("//div[contains(@class,'schoolname-c')]//text()")
            intro_title = doc.xpath("//div[contains(@class,'schoolintro-infor-title')]//text()")
            intro_detail = doc.xpath("//div[contains(@class,'schoolintro-infor-detail')]//text()")
            book_num = doc.xpath("//div[contains(@class,'schoolintro-book-num')]//text()")
            user_num = doc.xpath("//div[contains(@class,'schoolintro-user-num')]//text()")
            school_info = {
                "school_name": " ".join(name_el).strip(),
                "intro_title": " ".join(intro_title).strip(),
                "intro_detail": re.sub(r"\s+", " ", " ".join(intro_detail)).strip(),
                "total_books": " ".join(book_num).strip(),
                "total_readers": " ".join(user_num).strip(),
            }
        elif p == "/Contacts/AddContact":
            contact_txt = re.sub(
                r"\s+", " ",
                " ".join(doc.xpath("//div[contains(@class,'contact') or @id='contact' or //main]//text()"))
            ).strip()
            school_info["contact_page_title"] = (doc.xpath("//title/text()") or [""])[0].strip()
            school_info["contact_excerpt"] = contact_txt[:2000]

        core_pages_meta.append({
            "path": p,
            "url": url,
            "title": (doc.xpath("//title/text()") or [""])[0].strip(),
            "raw_html_file": raw_file,
        })

    # 2. Fetch ALL articles via POST /News/GetOverViews in clean batches
    print("[2/5] Fetching all articles from /News/GetOverViews...")
    all_items_by_id: dict[int, dict] = {}
    for friendly_filter in ("", "ban-tin-thu-vien"):
        page_idx = 1
        page_size = 25
        total_items = None
        while True:
            resp = fetch_with_retry(
                session,
                "POST",
                f"{BASE_URL}/News/GetOverViews",
                delay=0.3,
                json={
                    "friendlyName": friendly_filter,
                    "pageIndex": page_idx,
                    "pageSize": page_size,
                    "language": "",
                },
            )
            if resp.status_code != 200:
                print(f"  [WARN] GetOverViews filter={friendly_filter!r} p={page_idx} -> {resp.status_code}")
                break
            payload = resp.json()
            if total_items is None:
                total_items = int(payload.get("totalItems") or 0)
                print(f"  Filter {friendly_filter!r}: totalItems={total_items}")
            batch = payload.get("lstNewsPaging") or []
            if not batch:
                break
            for item in batch:
                iid = int(item["ITEMID"])
                if iid not in all_items_by_id:
                    all_items_by_id[iid] = item
                    all_items_by_id[iid]["_filters"] = [friendly_filter or "all"]
                else:
                    tag = friendly_filter or "all"
                    if tag not in all_items_by_id[iid]["_filters"]:
                        all_items_by_id[iid]["_filters"].append(tag)
            if page_idx * page_size >= total_items:
                break
            page_idx += 1

    print(f"  Collected unique articles: {len(all_items_by_id)}")

    # 3. Process each article: decode ITEMIMG, extract/download content images & attachments, fetch detail HTML
    print("[3/5] Decoding images, downloading attachments, and fetching detail HTML...")
    md_dir = DATA_DIR / "markdown"
    md_dir.mkdir(parents=True, exist_ok=True)
    thumbs_dir = MEDIA_DIR / "thumbnails"
    content_media_dir = MEDIA_DIR / "content_embedded"
    thumbs_dir.mkdir(parents=True, exist_ok=True)
    content_media_dir.mkdir(parents=True, exist_ok=True)

    clean_articles: list[dict] = []
    sorted_items = sorted(all_items_by_id.values(), key=lambda x: x.get("PUBLISHDATE") or "", reverse=True)

    for idx, item in enumerate(sorted_items, 1):
        iid = item["ITEMID"]
        friendly = item.get("FRIENDLYNAME") or str(iid)
        if idx % 20 == 1 or idx == len(sorted_items):
            print(f"  Article ({idx}/{len(sorted_items)}): ID={iid} | {item.get('TITLE','')[:50]}")

        # Save thumbnail from ITEMIMG if base64 (note: JPEG base64 starts with '/9j/'), else download URL
        raw_img = item.get("ITEMIMG") or ""
        thumb_local = None
        if raw_img:
            is_url_like = (
                len(raw_img) < 1000
                and not raw_img.startswith(("/9j/", "iVBOR", "R0lGOD", "data:image/"))
                and raw_img.startswith(("http://", "https://", "/"))
            )
            if is_url_like:
                u = normalize_url(raw_img, BASE_URL)
                if u and is_internal(u):
                    thumb_local = download_asset(session, u, downloaded_map)
            else:
                thumb_local = decode_and_save_base64_image(raw_img, thumbs_dir / f"item_{iid}")

        # Parse CONTENT HTML for embedded base64 images, external/internal images, and attachments
        content_html = item.get("CONTENT") or ""
        content_text = ""
        content_images: list[str] = []
        attachments: list[str] = []
        if content_html.strip():
            try:
                cdoc = lxml.html.fromstring(f"<div>{content_html}</div>")
                content_text = re.sub(r"\n{3,}", "\n\n", re.sub(r"[ \t]+", " ", cdoc.text_content())).strip()
                for img_idx, src in enumerate(cdoc.xpath("//img/@src"), 1):
                    if not src:
                        continue
                    if src.startswith("data:image/"):
                        saved = decode_and_save_base64_image(
                            src, content_media_dir / f"item_{iid}_img_{img_idx}"
                        )
                        if saved:
                            content_images.append(saved)
                    else:
                        u = normalize_url(src, BASE_URL)
                        if u and is_internal(u):
                            saved = download_asset(session, u, downloaded_map)
                            if saved:
                                content_images.append(saved)
                        elif u:
                            content_images.append(u)
                for href in cdoc.xpath("//a/@href | //iframe/@src | //video/@src"):
                    u = normalize_url(href, BASE_URL)
                    if not u:
                        continue
                    low = urllib.parse.urlparse(u).path.lower()
                    if any(low.endswith(ext) for ext in ATTACHMENT_EXTS + IMAGE_EXTS):
                        if is_internal(u):
                            download_asset(session, u, downloaded_map)
                        attachments.append(u)
                    elif "youtube.com" in u or "youtu.be" in u or "drive.google.com" in u:
                        attachments.append(u)
            except Exception as exc:
                print(f"  [WARN] Parse content failed ID={iid}: {exc}")

        # Handle ATTACHMENT / AUDIO fields if populated
        for fld in ("ATTACHMENT", "AUDIO"):
            val = (item.get(fld) or "").strip()
            if val:
                u = normalize_url(val, BASE_URL)
                if u:
                    if is_internal(u):
                        download_asset(session, u, downloaded_map)
                    attachments.append(u)

        # Fetch rendered detail HTML page
        detail_url = f"{BASE_URL}/News/NewDetail/{urllib.parse.quote(friendly)}"
        raw_html_file = ""
        try:
            dr = fetch_with_retry(session, "GET", detail_url, delay=0.15, retries=2)
            if dr.status_code == 200:
                raw_html_file = save_html("articles", f"{iid}_{friendly}", dr.text)
        except Exception as exc:
            print(f"  [WARN] Detail HTML failed ID={iid}: {exc}")

        # Build clean record (without multi-MB raw base64 ITEMIMG)
        clean_rec = {
            "item_id": iid,
            "title": item.get("TITLE") or "",
            "friendly_name": friendly,
            "url": detail_url,
            "article_type_id": item.get("ARTICLETYPEID"),
            "category_id": item.get("CATEGORYID"),
            "published_at": item.get("PUBLISHDATE"),
            "str_publish_date": item.get("STRPUBLISHDATE"),
            "created_at": item.get("CREATED"),
            "modified_at": item.get("MODIFIED"),
            "created_by": item.get("CREATEDBY"),
            "view_count": item.get("VIEWCOUNT"),
            "top_item": item.get("TOPITEM"),
            "filters": item.get("_filters", []),
            "short_content": item.get("ITEMSHORTCONTENT") or "",
            "content_html": content_html,
            "content_text": content_text,
            "thumbnail_local": thumb_local,
            "content_images": content_images,
            "attachments": sorted(set(attachments)),
            "raw_html_file": raw_html_file,
        }
        clean_articles.append(clean_rec)

        md_lines = [
            f"# {clean_rec['title']}",
            "",
            f"- **Item ID:** {iid}",
            f"- **URL:** {detail_url}",
            f"- **Ngày đăng:** {clean_rec['str_publish_date']} ({clean_rec['published_at']})",
            f"- **Lượt xem:** {clean_rec['view_count']}",
            f"- **Ảnh đại diện (local):** {thumb_local or 'Không có'}",
            "",
            f"> {re.sub(r'<[^>]+>', '', clean_rec['short_content']).strip()}",
            "",
            "---",
            "",
            content_text,
        ]
        if clean_rec["attachments"]:
            md_lines.extend(["", "## Tệp / Liên kết đính kèm", ""] + [f"- {a}" for a in clean_rec["attachments"]])
        (md_dir / f"{iid}_{safe_slug(friendly, max_len=90)}.md").write_text(
            "\n".join(md_lines), encoding="utf-8"
        )

    # 4. Probe DigitalDocument count/list for reference
    print("[4/5] Checking DigitalDocument metadata...")
    digital_docs_summary: dict = {}
    try:
        r_cnt = fetch_with_retry(
            session,
            "POST",
            f"{BASE_URL}/DigitalDocument/PSearchDigitalDocument_Count",
            delay=0.2,
            json={"currentTreeId": -1, "currentViewId": "new", "keyword": ""},
        )
        digital_docs_summary["count_status"] = r_cnt.status_code
        digital_docs_summary["count_body"] = r_cnt.text[:1000]
    except Exception as exc:
        digital_docs_summary["error"] = str(exc)

    # 5. Write JSON & manifest
    print("[5/5] Writing JSON datasets and manifest...")
    (DATA_DIR / "school_info.json").write_text(
        json.dumps(school_info, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (DATA_DIR / "core_pages.json").write_text(
        json.dumps(core_pages_meta, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (DATA_DIR / "articles.json").write_text(
        json.dumps(clean_articles, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (DATA_DIR / "digital_docs_summary.json").write_text(
        json.dumps(digital_docs_summary, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (DATA_DIR / "asset_map.json").write_text(
        json.dumps(downloaded_map, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    thumbs_count = sum(1 for a in clean_articles if a.get("thumbnail_local"))
    manifest = {
        "site": "lienphuong.thuvienthongminh.vn",
        "base_url": BASE_URL,
        "school_name": school_info.get("school_name", ""),
        "core_pages_count": len(core_pages_meta),
        "articles_count": len(clean_articles),
        "thumbnails_saved_count": thumbs_count,
        "downloaded_assets_count": len(downloaded_map),
    }
    (OUT_DIR / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print("DONE LIENPHUONG:", json.dumps(manifest, ensure_ascii=False))


if __name__ == "__main__":
    main()
