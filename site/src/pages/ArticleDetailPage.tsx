import React, { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, ExternalLink, Tag } from 'lucide-react';
import { ArticleCard } from '../components/ArticleCard';
import { CAMPUS_META, CATEGORY_LABELS, formatDateVi } from '../constants';
import type { ArticleDetail, SiteData } from '../types';

interface ArticleDetailPageProps {
  articleId: string;
  data: SiteData;
  onBack: () => void;
  onOpenArticle: (id: string) => void;
}

export const ArticleDetailPage: React.FC<ArticleDetailPageProps> = ({
  articleId,
  data,
  onBack,
  onOpenArticle,
}) => {
  const [detail, setDetail] = useState<ArticleDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const meta = data.articles.find((a) => a.id === articleId);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`./data/posts/${articleId}.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: ArticleDetail | null) => {
        if (active) {
          setDetail(json);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      active = false;
    };
  }, [articleId]);

  if (!meta && !loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="text-xl font-bold text-slate-800">Không tìm thấy bài viết</div>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-red-800 text-white text-sm font-bold cursor-pointer"
        >
          Quay lại danh sách
        </button>
      </div>
    );
  }

  const campusKey = (detail?.campus || meta?.campus || 'toan-truong') as keyof typeof CAMPUS_META;
  const campusBadge = CAMPUS_META[campusKey];
  const related = data.articles
    .filter((a) => a.id !== articleId && a.campus === campusKey)
    .slice(0, 3);

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-bold text-slate-700 hover:text-red-800 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Quay lại danh sách tin tức
      </button>

      <article className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 mb-4">
          <span className={`px-3 py-0.5 rounded-full text-xs font-bold border ${campusBadge.badgeClass}`}>
            {campusBadge.label}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
            <Tag className="w-3 h-3" />
            {CATEGORY_LABELS[(detail?.category || meta?.category || 'tin-tuc')]}
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <Calendar className="w-3.5 h-3.5" />
            {formatDateVi(detail?.publishedAt || meta?.publishedAt || '')}
          </span>
          {meta?.isSample && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-200 text-amber-950">
              Bài mẫu khởi tạo cho giai đoạn sáp nhập
            </span>
          )}
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug mb-6">
          {detail?.title || meta?.title}
        </h1>

        {meta?.thumbnail && (
          <div className="mb-6 rounded-2xl overflow-hidden bg-slate-100 max-h-[460px]">
            <img src={meta.thumbnail} alt={meta.title} className="w-full h-full object-cover" />
          </div>
        )}

        {loading ? (
          <div className="py-10 text-center text-slate-500 text-sm">Đang tải nội dung bài viết...</div>
        ) : (
          <div
            className="article-prose"
            dangerouslySetInnerHTML={{ __html: detail?.contentHtml || `<p>${meta?.summary || ''}</p>` }}
          />
        )}

        {meta?.legacyUrl && (
          <div className="mt-8 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>Nguồn lưu trữ: {meta.sourceSite}</span>
            <a
              href={meta.legacyUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-red-800 hover:underline"
            >
              Mở liên kết gốc cũ <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </article>

      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-slate-900">
            Bài viết khác của {campusBadge.label}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {related.map((art) => (
              <ArticleCard key={art.id} article={art} onOpen={onOpenArticle} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
