import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { ArticleCard } from '../components/ArticleCard';
import { CATEGORY_LABELS } from '../constants';
import type { CampusId, CategoryId, SiteData } from '../types';

interface NewsArchivePageProps {
  data: SiteData;
  activeCampus: CampusId;
  onSelectCampus: (campus: CampusId) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenArticle: (id: string) => void;
}

const PAGE_SIZE = 12;

export const NewsArchivePage: React.FC<NewsArchivePageProps> = ({
  data,
  activeCampus,
  onSelectCampus,
  searchQuery,
  onSearchChange,
  onOpenArticle,
}) => {
  const [category, setCategory] = useState<CategoryId>('all');
  const [year, setYear] = useState<string>('all');
  const [page, setPage] = useState(1);

  const years = useMemo(() => {
    const set = new Set(data.articles.map((a) => a.publishedAt.slice(0, 4)).filter(Boolean));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [data.articles]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.articles.filter((a) => {
      if (activeCampus !== 'all' && a.campus !== activeCampus && a.campus !== 'toan-truong') return false;
      if (category !== 'all' && a.category !== category) return false;
      if (year !== 'all' && !a.publishedAt.startsWith(year)) return false;
      if (q && !a.title.toLowerCase().includes(q) && !a.summary.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data.articles, activeCampus, category, year, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Kho Tin tức &amp; Hoạt động Hợp nhất
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Tìm thấy <strong>{filtered.length}</strong> bài viết từ dữ liệu thực tế của các phân hiệu (2010–2026).
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setPage(1);
              }}
              placeholder="Lọc theo tiêu đề, từ khóa..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-red-800"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
          <select
            value={activeCampus}
            onChange={(e) => {
              onSelectCampus(e.target.value as CampusId);
              setPage(1);
            }}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold bg-slate-50"
          >
            <option value="all">Tất cả 3 phân hiệu</option>
            <option value="ha-hoi">Phân hiệu Hà Hồi (Chính)</option>
            <option value="duyen-thai">Phân hiệu Duyên Thái</option>
            <option value="lien-phuong">Phân hiệu Liên Phương</option>
          </select>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value as CategoryId);
              setPage(1);
            }}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold bg-slate-50"
          >
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => {
              setYear(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold bg-slate-50"
          >
            <option value="all">Tất cả các năm</option>
            {years.map((y) => (
              <option key={y} value={y}>
                Năm {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {pageItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
          Không tìm thấy bài viết nào phù hợp bộ lọc hiện tại.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {pageItems.map((art) => (
            <ArticleCard key={art.id} article={art} onOpen={onOpenArticle} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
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
