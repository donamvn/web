import React, { useMemo, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { ArticleCard } from '../components/ArticleCard';
import type { SiteData } from '../types';

interface LibraryPageProps {
  data: SiteData;
  onOpenArticle: (id: string) => void;
}

const PAGE_SIZE = 12;

export const LibraryPage: React.FC<LibraryPageProps> = ({ data, onOpenArticle }) => {
  const [page, setPage] = useState(1);

  const libraryArticles = useMemo(
    () => data.articles.filter((a) => a.category === 'thu-vien'),
    [data.articles]
  );

  const totalPages = Math.max(1, Math.ceil(libraryArticles.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = libraryArticles.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
      <div className="bg-gradient-to-r from-emerald-900 to-teal-800 text-white rounded-3xl p-6 sm:p-10 flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-200">
            <BookOpen className="w-4 h-4" />
            Thư viện Thông minh &amp; Văn hóa đọc
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            Bản tin Thư viện &amp; Giới thiệu Sách ({libraryArticles.length} bài viết)
          </h1>
          <p className="text-sm text-emerald-100 leading-relaxed">
            Kế thừa toàn bộ chuyên mục Bản tin thư viện, Giới thiệu sách mới và Góc sáng tạo từ Phân hiệu Liên Phương (2010–2026) cùng Tuần lễ học tập suốt đời từ Phân hiệu Duyên Thái.
          </p>
        </div>

        <a
          href={data.school.opacUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm shadow-lg transition"
        >
          <BookOpen className="w-5 h-5" />
          Tra cứu {data.school.libraryBooksCount.toLocaleString('vi-VN')} sách trên OPAC
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {pageItems.map((art) => (
          <ArticleCard key={art.id} article={art} onOpen={onOpenArticle} />
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="p-2 rounded-xl border border-slate-300 bg-white disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold text-slate-700 px-3">
            Trang {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="p-2 rounded-xl border border-slate-300 bg-white disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
