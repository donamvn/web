import React from 'react';
import { Calendar, Newspaper } from 'lucide-react';
import { CAMPUS_META, CATEGORY_LABELS, formatDateVi } from '../constants';
import type { ArticleMeta } from '../types';

interface ArticleCardProps {
  article: ArticleMeta;
  onOpen: (id: string) => void;
}

export const ArticleCard: React.FC<ArticleCardProps> = ({ article, onOpen }) => {
  const campusInfo = CAMPUS_META[article.campus] ?? CAMPUS_META['toan-truong'];

  return (
    <article
      onClick={() => onOpen(article.id)}
      className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer flex flex-col"
    >
      <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
        {article.thumbnail ? (
          <img
            src={article.thumbnail}
            alt={article.title}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-red-900/90 via-rose-800 to-amber-700/80 flex flex-col items-center justify-center text-white p-4 text-center">
            <Newspaper className="w-8 h-8 text-amber-200 mb-1.5" />
            <span className="text-xs font-semibold text-amber-100">Trường THCS Hồng Vân 2</span>
          </div>
        )}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shadow-xs ${campusInfo.badgeClass}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${campusInfo.dotClass}`} />
            {campusInfo.short}
          </span>
          {article.isSample && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-300 text-amber-950 shadow-xs">
              Bài mẫu khởi tạo
            </span>
          )}
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 mb-2">
          <span className="font-semibold text-red-800 bg-red-50 px-2 py-0.5 rounded">
            {CATEGORY_LABELS[article.category]}
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            {formatDateVi(article.publishedAt)}
          </span>
        </div>

        <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-snug line-clamp-2 mb-2 hover:text-red-800">
          {article.title}
        </h3>

        <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 flex-1 leading-relaxed">
          {article.summary}
        </p>
      </div>
    </article>
  );
};
