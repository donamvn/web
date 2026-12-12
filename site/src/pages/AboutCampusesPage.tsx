import React from 'react';
import { BookOpen, Building2, Mail, MapPin, Phone, Star, Users } from 'lucide-react';
import { ArticleCard } from '../components/ArticleCard';
import type { SiteData } from '../types';

interface AboutCampusesPageProps {
  data: SiteData;
  selectedCampusId?: string;
  onNavigate: (hash: string) => void;
  onOpenArticle: (id: string) => void;
}

export const AboutCampusesPage: React.FC<AboutCampusesPageProps> = ({
  data,
  selectedCampusId,
  onNavigate,
  onOpenArticle,
}) => {
  const campusesToShow = selectedCampusId
    ? data.campuses.filter((c) => c.id === selectedCampusId)
    : data.campuses;

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-10">
      <div className="bg-gradient-to-r from-red-900 to-rose-800 text-white rounded-3xl p-6 sm:p-10">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-amber-200 text-xs font-bold mb-3">
          <Building2 className="w-3.5 h-3.5" />
          Cơ cấu Tổ chức Hợp nhất
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold">
          {data.school.name} — 3 Phân hiệu Gắn kết
        </h1>
        <p className="text-sm sm:text-base text-rose-100 mt-2 max-w-3xl leading-relaxed">
          Sau khi sáp nhập, nhà trường vận hành thống nhất dưới sự chỉ đạo của Ban Giám hiệu chung, lấy{' '}
          <strong>Phân hiệu Hà Hồi làm phân hiệu chính</strong>, kết nối đồng bộ cùng{' '}
          <strong>Phân hiệu Duyên Thái</strong> và <strong>Phân hiệu Liên Phương</strong>.
        </p>

        {selectedCampusId && (
          <button
            type="button"
            onClick={() => onNavigate('#/gioi-thieu')}
            className="mt-4 text-xs font-bold text-amber-300 underline cursor-pointer"
          >
            ← Xem tổng thể cả 3 phân hiệu
          </button>
        )}
      </div>

      {/* Campus Detailed Profiles */}
      <div className="space-y-8">
        {campusesToShow.map((c) => {
          const campusArticles = data.articles.filter((a) => a.campus === c.id).slice(0, 3);
          return (
            <section
              key={c.id}
              className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span
                      className={`inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-bold ${
                        c.isMain
                          ? 'bg-red-800 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {c.isMain && <Star className="w-3 h-3 fill-amber-300 text-amber-300" />}
                      {c.roleBadge}
                    </span>
                  </div>
                  <h2 className="text-2xl font-extrabold text-slate-900">{c.name}</h2>
                </div>

                <div className="text-xs text-slate-600 space-y-1.5 bg-slate-50 border border-slate-200 rounded-2xl p-3.5 min-w-[260px]">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                    <span>{c.address}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-red-700 shrink-0" />
                    <span>{c.phone}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-red-700 shrink-0" />
                    <span>{c.email}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                    Giới thiệu &amp; Lịch sử tiền thân
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {c.historyText || c.summary}
                  </p>
                  {c.id === 'lien-phuong' && (
                    <a
                      href={data.school.opacUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold"
                    >
                      <BookOpen className="w-4 h-4" />
                      Mở Thư viện Thông minh OPAC ({data.school.libraryBooksCount} đầu sách)
                    </a>
                  )}
                </div>

                <div className="lg:col-span-7 space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                    Hoạt động gần đây tại {c.name}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    {campusArticles.map((art) => (
                      <ArticleCard key={art.id} article={art} onOpen={onOpenArticle} />
                    ))}
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Staff Roster */}
      <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8">
        <h2 className="text-xl font-extrabold text-slate-900 mb-5 flex items-center gap-2">
          <Users className="w-5 h-5 text-red-800" />
          Danh sách Ban Giám hiệu &amp; Tổ chuyên môn
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.staff.map((st) => (
            <div key={st.name} className="flex items-center gap-4 p-4 rounded-2xl border border-slate-200 bg-slate-50">
              {st.photo ? (
                <img src={st.photo} alt={st.name} className="w-16 h-16 rounded-full object-cover shrink-0" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-red-800 text-amber-200 flex items-center justify-center font-extrabold text-lg shrink-0">
                  {st.name.split(' ').slice(-1)[0]?.charAt(0)}
                </div>
              )}
              <div>
                <div className="font-bold text-slate-900">{st.name}</div>
                <div className="text-xs font-semibold text-red-800">{st.role}</div>
                <div className="text-xs text-slate-500 mt-0.5">{st.note}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
