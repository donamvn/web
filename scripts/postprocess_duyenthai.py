"""Hậu xử lý backup Duyên Thái: tải nốt PDF trong viewer iframe và chuẩn hóa dữ liệu."""

from __future__ import annotations

import json
import re
import urllib.parse
from pathlib import Path

import lxml.html

from backup_duyenthai import (
    BASE_URL,
    DATA_DIR,
    OUT_DIR,
    PAGES_DIR,
    create_session,
    download_asset,
    is_internal,
    normalize_url,
    safe_slug,
)


def extract_pdf_viewer_urls(html_text: str, page_url: str) -> list[str]:
    found: list[str] = []
    # 1. viewer.html?file=...
    for m in re.findall(r"viewer\.html\?file=([^\"'&\s<>]+)", html_text):
        decoded = urllib.parse.unquote(m).replace("\\/", "/")
        u = normalize_url(decoded, page_url)
        if u:
            found.append(u)
    # 2. Direct /upload/...(pdf|docx?|xlsx?|pptx?|zip|rar|mp4)
    for m in re.findall(
        r"(?:https?:\\?/\\?/thcsduyenthai\.thuongtin\.edu\.vn)?\\?/upload\\?/[^\"'\s<>\\]+\.(?:pdf|docx?|xlsx?|pptx?|zip|rar|mp4|mp3)",
        html_text,
        re.I,
    ):
        decoded = urllib.parse.unquote(m).replace("\\/", "/")
        u = normalize_url(decoded, page_url)
        if u:
            found.append(u)
    return sorted(set(found))


def clean_node_text(node: lxml.html.HtmlElement) -> str:
    # Remove embedded <style> and <script> before extracting text
    cloned = lxml.html.fromstring(lxml.html.tostring(node, encoding="unicode"))
    for junk in cloned.xpath(".//script | .//style"):
        junk.drop_tree()
    txt = cloned.text_content()
    return re.sub(r"\n{3,}", "\n\n", re.sub(r"[ \t]+", " ", txt)).strip()


def main() -> None:
    session = create_session()
    asset_map_path = DATA_DIR / "asset_map.json"
    downloaded_map: dict[str, str] = json.loads(asset_map_path.read_text(encoding="utf-8"))

    details = json.loads((DATA_DIR / "details.json").read_text(encoding="utf-8"))
    new_downloads = 0

    for rec in details:
        raw_rel = rec.get("raw_html_file")
        if not raw_rel:
            continue
        html_path = OUT_DIR / raw_rel
        if not html_path.exists():
            continue
        html_text = html_path.read_text(encoding="utf-8")
        doc = lxml.html.fromstring(html_text)

        # Download any PDF/Doc refs in viewer.html?file=... or JS
        extra_urls = extract_pdf_viewer_urls(html_text, rec["canonical_url"])
        atts = set(rec.get("attachments") or [])
        for u in extra_urls:
            if is_internal(u):
                was_present = u in downloaded_map
                local = download_asset(session, u, downloaded_map)
                if local:
                    atts.add(u)
                    if not was_present:
                        new_downloads += 1
            else:
                atts.add(u)
        rec["attachments"] = sorted(atts)

        # Extract accurate detail body depending on VHV template
        detail_selectors = [
            "//div[contains(@class,'Article-Detail')]",
            "//div[contains(@class,'article-person-detail-default')]",
            "//div[contains(@class,'legal-document-detailLayout-default')]",
            "//div[contains(@class,'Article-PDF-detail') or contains(@class,'pdf-detail')]",
            "//div[contains(@class,'Article-Video-detail') or contains(@class,'video-detail')]",
            "//div[contains(@class,'Article-PhotoAlbum-detail') or contains(@class,'album-detail')]",
            "//div[@id='page-header']",
        ]
        chosen = None
        for xp in detail_selectors:
            nodes = doc.xpath(xp)
            if nodes:
                chosen = nodes[0]
                break
        if chosen is not None:
            rec["content_html"] = lxml.html.tostring(chosen, encoding="unicode")
            rec["content_text"] = clean_node_text(chosen)

        # Also update Markdown
        rel_slug = urllib.parse.urlparse(rec["canonical_url"]).path.strip("/")
        if urllib.parse.urlparse(rec["canonical_url"]).query:
            rel_slug += "_" + urllib.parse.urlparse(rec["canonical_url"]).query
        md_path = DATA_DIR / "markdown" / f"{safe_slug(rel_slug)}.md"
        local_atts = [f"{a} -> {downloaded_map.get(a, '')}" for a in rec["attachments"]]
        md_lines = [
            f"# {rec['title']}",
            "",
            f"- **URL:** {rec['canonical_url']}",
            f"- **Page ID:** {rec['page_id']}",
            f"- **Ngày đăng (raw):** {rec['published_at']}",
            f"- **Chuyên mục nguồn:** {', '.join(rec.get('found_in_sections') or [])}",
            f"- **Số ảnh:** {len(rec.get('images') or [])} | **Số tệp/link đính kèm:** {len(rec['attachments'])}",
            "",
            "---",
            "",
            rec["content_text"],
        ]
        if local_atts:
            md_lines.extend(["", "## Tệp / Liên kết đính kèm", ""] + [f"- {line}" for line in local_atts])
        md_path.write_text("\n".join(md_lines), encoding="utf-8")

    # Extract school_info.json from gioi-thieu_gioi-thieu-chung.html and home.html
    intro_file = PAGES_DIR / "sections" / "gioi-thieu_gioi-thieu-chung.html"
    home_file = PAGES_DIR / "sections" / "home.html"
    school_info: dict = {"site": "thcsduyenthai.thuongtin.edu.vn"}
    if intro_file.exists():
        idoc = lxml.html.fromstring(intro_file.read_text(encoding="utf-8"))
        intro_nodes = idoc.xpath("//*[contains(@class,'Article-Introduction') or contains(@class,'intro')]")
        if intro_nodes:
            school_info["intro_text"] = clean_node_text(intro_nodes[0])
            school_info["intro_html"] = lxml.html.tostring(intro_nodes[0], encoding="unicode")
    if home_file.exists():
        hdoc = lxml.html.fromstring(home_file.read_text(encoding="utf-8"))
        footer = hdoc.xpath("//div[contains(@class,'region-bottom')]")
        if footer:
            school_info["footer_text"] = clean_node_text(footer[0])

    # Also check sections for any embedded PDFs/files (e.g., bang-diem, thoi-khoa-bieu)
    for sec_html in (PAGES_DIR / "sections").glob("*.html"):
        txt = sec_html.read_text(encoding="utf-8")
        for u in extract_pdf_viewer_urls(txt, BASE_URL):
            if is_internal(u) and u not in downloaded_map:
                if download_asset(session, u, downloaded_map):
                    new_downloads += 1

    (DATA_DIR / "school_info.json").write_text(
        json.dumps(school_info, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (DATA_DIR / "details.json").write_text(
        json.dumps(details, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    asset_map_path.write_text(
        json.dumps(downloaded_map, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    manifest_path = OUT_DIR / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    manifest["downloaded_assets_count"] = len(downloaded_map)
    manifest["postprocess_new_files"] = new_downloads
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print("POSTPROCESS DUYENTHAI DONE. New files:", new_downloads, "Total assets:", len(downloaded_map))


if __name__ == "__main__":
    main()
