"""Backup toàn bộ nội dung và tài nguyên từ thcsduyenthai.thuongtin.edu.vn."""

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

BASE_URL = "https://thcsduyenthai.thuongtin.edu.vn"
ROOT_DIR = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT_DIR / "backup" / "duyenthai"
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
    delay: float = 0.45,
    retries: int = 5,
    **kwargs,
) -> requests.Response:
    last_exc: Exception | None = None
    for attempt in range(retries):
        time.sleep(delay * (1 + attempt * 0.6))
        try:
            resp = session.request(method, url, timeout=30, **kwargs)
            if resp.status_code in (429, 500, 502, 503, 504):
                time.sleep(2.0 * (attempt + 1))
                continue
            return resp
        except Exception as exc:
            last_exc = exc
            time.sleep(1.5 * (attempt + 1))
    if last_exc:
        raise last_exc
    raise RuntimeError(f"Failed to fetch {url} after {retries} retries")


def safe_slug(text: str, max_len: int = 120) -> str:
    cleaned = text.strip().strip("/")
    cleaned = urllib.parse.unquote(cleaned)
    cleaned = re.sub(r'[<>:"/\\|?*\x00-\x1f]+', "_", cleaned)
    cleaned = re.sub(r"_+", "_", cleaned).strip("._")
    if not cleaned:
        cleaned = "index"
    if len(cleaned) > max_len:
        digest = hashlib.md5(text.encode("utf-8")).hexdigest()[:8]
        cleaned = f"{cleaned[:max_len - 9]}_{digest}"
    return cleaned


def decode_vhv_modules(html_text: str) -> tuple[str, str, list[dict]]:
    token_match = re.search(r"securityToken:\s*'([^']+)'", html_text)
    token = token_match.group(1) if token_match else ""
    page_id_match = re.search(r'pageId:\s*"([^"]+)"', html_text)
    page_id = page_id_match.group(1) if page_id_match else ""

    modules: list[dict] = []
    # Match VHV.using ($.extend($.parseJSON(decode64('...')), {...}), {...})
    pattern = re.compile(
        r"VHV\.using\s*\(\s*\$\.extend\s*\(\s*\$\.parseJSON\s*\(\s*decode64\('([^']+)'\)\s*\)\s*,\s*(\{[^)]*?\})\s*\)",
        re.DOTALL,
    )
    for b64_str, meta_raw in pattern.findall(html_text):
        try:
            cfg = json.loads(base64.b64decode(b64_str).decode("utf-8", errors="replace"))
        except Exception:
            continue
        id_m = re.search(r'"id"\s*:\s*"([^"]+)"', meta_raw)
        pos_m = re.search(r'"modulePosition"\s*:\s*"([^"]+)"', meta_raw)
        parent_m = re.search(r'"moduleParentId"\s*:\s*"([^"]+)"', meta_raw)
        mod_m = re.search(r'"module"\s*:\s*"([^"]+)"', meta_raw)
        page_m = re.search(r'"page"\s*:\s*"([^"]+)"', meta_raw)
        modules.append({
            "config": cfg,
            "id": id_m.group(1) if id_m else "",
            "modulePosition": pos_m.group(1) if pos_m else "",
            "moduleParentId": parent_m.group(1) if parent_m else "",
            "module": mod_m.group(1) if mod_m else "Content.Listing",
            "page": page_m.group(1) if page_m else page_id,
        })
    return token, page_id, modules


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
    return host in ("thcsduyenthai.thuongtin.edu.vn", "")


def strip_query_param(url: str, drop_keys: tuple[str, ...] = ("categoryId",)) -> str:
    parsed = urllib.parse.urlparse(url)
    qs = urllib.parse.parse_qs(parsed.query, keep_blank_values=True)
    for key in drop_keys:
        qs.pop(key, None)
    new_query = urllib.parse.urlencode(qs, doseq=True)
    return urllib.parse.urlunparse(parsed._replace(query=new_query, fragment=""))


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
    # Sanitize each path segment for Windows filesystem
    parts = [safe_slug(p, max_len=100) for p in rel_path.split("/") if p]
    if not parts:
        return None
    # Preserve extension on last segment
    orig_name = urllib.parse.unquote(parsed.path.split("/")[-1])
    _, ext = os.path.splitext(orig_name)
    if ext and not parts[-1].lower().endswith(ext.lower()):
        parts[-1] = parts[-1] + ext.lower()

    target = MEDIA_DIR.joinpath(*parts)
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists() and target.stat().st_size > 0:
        rel_str = str(target.relative_to(OUT_DIR)).replace("\\", "/")
        downloaded_map[url] = rel_str
        return rel_str

    try:
        resp = fetch_with_retry(session, "GET", url, delay=0.15, retries=3, stream=True)
        if resp.status_code == 200:
            content = resp.content
            if content:
                target.write_bytes(content)
                rel_str = str(target.relative_to(OUT_DIR)).replace("\\", "/")
                downloaded_map[url] = rel_str
                return rel_str
    except Exception as exc:
        print(f"  [WARN] Asset failed {url}: {exc}")
    return None


def extract_original_upload_url(thumb_url: str) -> str | None:
    # /publish/thumbnail/29681/480x270xdefault/upload/29681/... -> /upload/29681/...
    m = re.search(r"/publish/thumbnail/\d+/[^/]+/(upload/.+)$", thumb_url)
    if m:
        return urllib.parse.urljoin(BASE_URL, "/" + m.group(1))
    return None


def extract_page_assets(
    doc: lxml.html.HtmlElement,
    page_url: str,
    session: requests.Session,
    downloaded_map: dict[str, str],
) -> tuple[list[str], list[str]]:
    images: list[str] = []
    attachments: list[str] = []

    for src in doc.xpath("//img/@src | //img/@data-src"):
        u = normalize_url(src, page_url)
        if not u or not is_internal(u):
            continue
        if "/Common/images/" in u and ("no-image" in u or "bg_trans" in u or "loading" in u):
            continue
        # Try full-res upload version first if thumbnail
        orig_u = extract_original_upload_url(u)
        if orig_u:
            local_orig = download_asset(session, orig_u, downloaded_map)
            if local_orig:
                images.append(orig_u)
        local = download_asset(session, u, downloaded_map)
        if local:
            images.append(u)

    for href in doc.xpath("//a/@href | //source/@src | //iframe/@src | //video/@src"):
        u = normalize_url(href, page_url)
        if not u:
            continue
        lower_path = urllib.parse.urlparse(u).path.lower()
        if any(lower_path.endswith(ext) for ext in ATTACHMENT_EXTS + IMAGE_EXTS) or "/upload/" in lower_path:
            if is_internal(u):
                local = download_asset(session, u, downloaded_map)
                if local:
                    attachments.append(u)
            else:
                attachments.append(u)
        elif "youtube.com" in u or "youtu.be" in u or "drive.google.com" in u:
            attachments.append(u)

    return sorted(set(images)), sorted(set(attachments))


def save_html(sub_folder: str, name_key: str, html_text: str) -> str:
    folder = PAGES_DIR / sub_folder
    folder.mkdir(parents=True, exist_ok=True)
    fname = safe_slug(name_key) + ".html"
    fpath = folder / fname
    fpath.write_text(html_text, encoding="utf-8")
    return str(fpath.relative_to(OUT_DIR)).replace("\\", "/")


def extract_article_record(url: str, html_text: str, raw_file: str, images: list[str], attachments: list[str]) -> dict:
    doc = lxml.html.fromstring(html_text)
    title = " ".join(doc.xpath("//h1//text() | //title/text()")[:1]).strip()
    if not title:
        title_nodes = doc.xpath("//title/text()")
        title = title_nodes[0].strip() if title_nodes else ""

    # Try VHV article detail container
    detail_nodes = doc.xpath(
        "//*[contains(@class,'Article-Detail') or contains(@class,'post-detail') "
        "or contains(@class,'article-detail') or contains(@class,'detail-content')]"
    )
    if not detail_nodes:
        detail_nodes = doc.xpath("//div[@id='page-content'] | //main")

    content_html = ""
    content_text = ""
    if detail_nodes:
        node = detail_nodes[0]
        content_html = lxml.html.tostring(node, encoding="unicode")
        content_text = re.sub(r"\n{3,}", "\n\n", re.sub(r"[ \t]+", " ", node.text_content())).strip()

    # Extract publish time / metadata if present
    meta_date = ""
    for sel in [
        "//*[contains(@class,'post-date') or contains(@class,'publish-date') or contains(@class,'date') or contains(@class,'time')]/text()",
        "//meta[@property='article:published_time']/@content",
    ]:
        vals = [v.strip() for v in doc.xpath(sel) if v.strip()]
        if vals:
            meta_date = vals[0]
            break

    breadcrumbs = [
        re.sub(r"\s+", " ", b).strip()
        for b in doc.xpath("//*[contains(@class,'breadcrumb')]//a/text() | //*[contains(@class,'breadcrumb')]//li/text()")
        if b.strip()
    ]

    page_id_m = re.search(r'pageId:\s*"([^"]+)"', html_text)
    return {
        "url": url,
        "canonical_url": strip_query_param(url),
        "title": title,
        "page_id": page_id_m.group(1) if page_id_m else "",
        "published_at": meta_date,
        "breadcrumbs": breadcrumbs,
        "raw_html_file": raw_file,
        "images": images,
        "attachments": attachments,
        "content_html": content_html,
        "content_text": content_text,
    }


def main() -> None:
    for d in (PAGES_DIR, DATA_DIR, MEDIA_DIR):
        d.mkdir(parents=True, exist_ok=True)

    session = create_session()
    downloaded_map: dict[str, str] = {}

    # 1. Fetch homepage and sitemap to discover all section URLs
    print("[1/5] Fetching homepage, robots.txt, and sitemap...")
    home_resp = fetch_with_retry(session, "GET", BASE_URL + "/", delay=0.3)
    save_html("sections", "home", home_resp.text)

    sitemap_resp = fetch_with_retry(session, "GET", BASE_URL + "/page/sitemap", delay=0.4)
    save_html("sections", "page_sitemap", sitemap_resp.text)

    robots_resp = fetch_with_retry(session, "GET", BASE_URL + "/robots.txt", delay=0.2)
    if robots_resp.status_code == 200:
        (OUT_DIR / "robots.txt").write_text(robots_resp.text, encoding="utf-8")

    seed_urls: set[str] = {BASE_URL + "/"}
    for html_src in (home_resp.text, sitemap_resp.text):
        doc = lxml.html.fromstring(html_src)
        for href in doc.xpath("//a/@href"):
            u = normalize_url(href, BASE_URL)
            if u and is_internal(u):
                clean_u = u.split("#")[0]
                if "/page/login" in clean_u or "/page/register" in clean_u:
                    continue
                seed_urls.add(clean_u)

    section_urls = sorted(u for u in seed_urls if not u.split("?")[0].endswith(".html"))
    detail_urls: dict[str, set[str]] = {}  # canonical_url -> set of source sections

    for u in seed_urls:
        if u.split("?")[0].endswith(".html"):
            detail_urls.setdefault(strip_query_param(u), set()).add("seed")

    # 2. Crawl every section page + paginate all VHV modules
    print(f"[2/5] Crawling {len(section_urls)} section pages and paginating VHV modules...")
    section_records: list[dict] = []
    seen_module_keys: set[tuple] = set()

    for idx, sec_url in enumerate(section_urls, 1):
        print(f"  Section ({idx}/{len(section_urls)}): {sec_url}")
        resp = fetch_with_retry(session, "GET", sec_url, delay=0.45)
        if resp.status_code != 200:
            print(f"    -> HTTP {resp.status_code}")
            continue
        sec_path = urllib.parse.urlparse(sec_url).path.strip("/") or "home"
        if urllib.parse.urlparse(sec_url).query:
            sec_path += "_" + urllib.parse.urlparse(sec_url).query
        raw_file = save_html("sections", sec_path, resp.text)
        doc = lxml.html.fromstring(resp.text)
        imgs, atts = extract_page_assets(doc, sec_url, session, downloaded_map)

        # Collect detail links from initial render
        for href in doc.xpath("//a/@href"):
            u = normalize_url(href, sec_url)
            if not u or not is_internal(u):
                continue
            cu = strip_query_param(u)
            if cu.split("?")[0].endswith(".html") or "/chi-tiet" in cu or "itemId=" in cu:
                detail_urls.setdefault(cu, set()).add(sec_url)

        token, page_id, modules = decode_vhv_modules(resp.text)
        mod_summaries = []
        for mod in modules:
            cfg = mod["config"]
            total_items = int(cfg.get("totalItems") or 0)
            service = cfg.get("service", "")
            mod_id = mod["id"]
            cat_id = cfg.get("categoryId") or cfg.get("parentId") or ""
            mod_summaries.append({
                "id": mod_id,
                "service": service,
                "type": cfg.get("type"),
                "categoryId": cat_id,
                "totalItems": total_items,
            })

            if not mod_id or not service or total_items == 0:
                continue

            # Deduplicate global sidebar module calls (e.g., module 17 / 18 repeated on every page)
            mkey = (service, cfg.get("type"), str(cat_id), cfg.get("layout"), total_items)
            if mkey in seen_module_keys:
                continue
            seen_module_keys.add(mkey)

            items_per_page = 50
            total_pages = (total_items + items_per_page - 1) // items_per_page
            for pno in range(1, total_pages + 1):
                redraw_url = (
                    f"{BASE_URL}/?module={urllib.parse.quote(mod['module'])}"
                    f"&moduleId={mod_id}&cmd=redraw&submitFormId={mod_id}"
                    f"&page={urllib.parse.quote(mod['page'])}&site=29681"
                )
                post_data = {
                    "itemsPerPage": str(items_per_page),
                    "pageNo": str(pno),
                    "service": service,
                    "modulePosition": mod["modulePosition"],
                    "moduleParentId": mod["moduleParentId"],
                    "securityToken": token,
                }
                for k, v in cfg.items():
                    if k in ("itemsPerPage", "pageNo", "totalItems", "hasPagination", "index", "path"):
                        continue
                    if isinstance(v, (str, int, float)):
                        post_data[k] = str(v)
                rp = fetch_with_retry(session, "POST", redraw_url, delay=0.4, data=post_data)
                if rp.status_code == 200 and "Từ chối" not in rp.text[:300]:
                    save_html("modules", f"{sec_path}_m{mod_id}_p{pno}", rp.text)
                    mdoc = lxml.html.fromstring(rp.text)
                    extract_page_assets(mdoc, sec_url, session, downloaded_map)
                    for href in mdoc.xpath("//a/@href"):
                        u = normalize_url(href, sec_url)
                        if not u or not is_internal(u):
                            continue
                        cu = strip_query_param(u)
                        if cu.split("?")[0].endswith(".html") or "itemId=" in cu:
                            detail_urls.setdefault(cu, set()).add(f"{sec_url}#m{mod_id}")

        section_records.append({
            "url": sec_url,
            "title": (doc.xpath("//title/text()") or [""])[0].strip(),
            "page_id": page_id,
            "raw_html_file": raw_file,
            "modules": mod_summaries,
            "images": imgs,
            "attachments": atts,
            "body_text": re.sub(
                r"\s+", " ",
                " ".join(doc.xpath("//div[@id='page-content']//text()"))
            ).strip()[:5000],
        })

    # 3. Fetch all discovered detail pages (.html articles, videos, photo albums, legal docs, persons)
    sorted_details = sorted(detail_urls.keys())
    print(f"[3/5] Fetching {len(sorted_details)} detail pages...")
    detail_records: list[dict] = []
    md_dir = DATA_DIR / "markdown"
    md_dir.mkdir(parents=True, exist_ok=True)

    for idx, d_url in enumerate(sorted_details, 1):
        if idx % 10 == 1 or idx == len(sorted_details):
            print(f"  Detail ({idx}/{len(sorted_details)}): {d_url}")
        resp = fetch_with_retry(session, "GET", d_url, delay=0.4)
        if resp.status_code != 200:
            print(f"    -> HTTP {resp.status_code}")
            continue
        rel_slug = urllib.parse.urlparse(d_url).path.strip("/")
        if urllib.parse.urlparse(d_url).query:
            rel_slug += "_" + urllib.parse.urlparse(d_url).query
        raw_file = save_html("details", rel_slug, resp.text)
        doc = lxml.html.fromstring(resp.text)
        imgs, atts = extract_page_assets(doc, d_url, session, downloaded_map)
        rec = extract_article_record(d_url, resp.text, raw_file, imgs, atts)
        rec["found_in_sections"] = sorted(detail_urls[d_url])
        detail_records.append(rec)

        md_path = md_dir / f"{safe_slug(rel_slug)}.md"
        md_lines = [
            f"# {rec['title']}",
            "",
            f"- **URL:** {rec['canonical_url']}",
            f"- **Page ID:** {rec['page_id']}",
            f"- **Ngày đăng (raw):** {rec['published_at']}",
            f"- **Chuyên mục nguồn:** {', '.join(rec['found_in_sections'])}",
            f"- **Số ảnh:** {len(rec['images'])} | **Số tệp/link đính kèm:** {len(rec['attachments'])}",
            "",
            "---",
            "",
            rec["content_text"],
        ]
        if rec["attachments"]:
            md_lines.extend(["", "## Tệp / Liên kết đính kèm", ""] + [f"- {a}" for a in rec["attachments"]])
        md_path.write_text("\n".join(md_lines), encoding="utf-8")

    # 4. Also download main CSS & JS bundle for faithful visual reference
    print("[4/5] Downloading CSS/JS assets from homepage...")
    home_doc = lxml.html.fromstring(home_resp.text)
    for asset_href in home_doc.xpath("//link[@rel='stylesheet']/@href | //script/@src"):
        u = normalize_url(asset_href, BASE_URL)
        if u and is_internal(u):
            download_asset(session, u, downloaded_map)

    # 5. Write JSON datasets and manifest
    print("[5/5] Writing structured JSON & manifest...")
    (DATA_DIR / "sections.json").write_text(
        json.dumps(section_records, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (DATA_DIR / "details.json").write_text(
        json.dumps(detail_records, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (DATA_DIR / "asset_map.json").write_text(
        json.dumps(downloaded_map, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    by_page_id: dict[str, int] = {}
    for rec in detail_records:
        pid = rec.get("page_id") or "unknown"
        by_page_id[pid] = by_page_id.get(pid, 0) + 1

    manifest = {
        "site": "thcsduyenthai.thuongtin.edu.vn",
        "base_url": BASE_URL,
        "sections_count": len(section_records),
        "details_count": len(detail_records),
        "details_by_page_id": by_page_id,
        "downloaded_assets_count": len(downloaded_map),
    }
    (OUT_DIR / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print("DONE DUYENTHAI:", json.dumps(manifest, ensure_ascii=False))


if __name__ == "__main__":
    main()
