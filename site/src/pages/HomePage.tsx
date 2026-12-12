import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  ExternalLink,
  FileText,
  Newspaper,
  Star,
  Users,
  Video,
} from 'lucide-react';
import { ArticleCard } from '../components/ArticleCard';
import { LiteYouTube } from '../components/LiteYouTube';
import { CAMPUS_META, formatDateVi } from '../constants';
import type { CampusId, CategoryId, DocItem, SiteData } from '../types';

interface HomePageProps {
  data: SiteData;
  activeCampus: CampusId;
  onSelectCampus: (campus: CampusId) => void;
  onNavigate: (hash: string) => void;
  onOpenArticle: (id: string) => void;
  onPreviewDoc: (doc: DocItem) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  data,
  activeCampus,
  onSelectCampus,
  onNavigate,
  onOpenArticle,
  onPreviewDoc,
}) => {
  const [catFilter, setCatFilter] = useState<CategoryId>('all');

  const campusFilteredArticles = useMemo(() => {
    return data.articles.filter((a) => {
      if (activeCampus !== 'all' && a.campus !== activeCampus && a.campus !== 'toan-truong') {
        return false;
      }
      if (catFilter !== 'all' && a.category !== catFilter) return false;
      return true;
    });
  }, [data.articles, activeCampus, catFilter]);

  const featuredArticle = campusFilteredArticles.find((a) => a.thumbnail) || campusFilteredArticles[0];
  const latestArticles = campusFilteredArticles.filter((a) => a.id !== featuredArticle?.id).slice(0, 6);

  const featuredVideos = useMemo(() => {
    const list =
      activeCampus === 'all' || activeCampus === 'duyen-thai' || activeCampus === 'toan-truong'
        ? data.videos
        : data.videos;
    return list.slice(0, 5);
  }, [data.videos, activeCampus]);

  const [selectedVideoIdx, setSelectedVideoIdx] = useState(0);
  const currentVideo = featuredVideos[selectedVideoIdx] || featuredVideos[0];

  const libraryHighlights = useMemo(
    () => data.articles.filter((a) => a.category === 'thu-vien').slice(0, 4),
    [data.articles]
  );

  const planDocs = useMemo(
    () => data.documents.filter((d) => d.docType === 'ke-hoach').slice(0, 6),
    [data.documents]
  );

  return (
    <div className="space-y-14">
      {/* Hero Banner + 3 Campuses Overview */}
      <section className="bg-gradient-to-br from-red-950 via-red-900 to-rose-900 text-white">
        <div className="max-w-7xl mx-auto px-4 py-10 sm:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/35 text-amber-200 text-xs font-semibold">
                <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                Mô hình Trường THCS Hợp nhất 3 Phân hiệu • Trụ sở chính tại Hà Hồi
              </div>

              <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight tracking-tight">
                {data.school.name}
                <span className="block text-amber-300 text-lg sm:text-2xl font-bold mt-1.5">
                  Đoàn kết • Sáng tạo • Nâng tầm chất lượng 3 Phân hiệu
                </span>
              </h1>

              <p className="text-sm sm:text-base text-rose-100/90 leading-relaxed max-w-2xl">
                Cổng thông tin điện tử chính thức quy tụ toàn bộ hoạt động giáo dục, tin tức, thư viện văn hóa đọc, văn bản chỉ đạo và video phóng sự từ{' '}
                <strong>Phân hiệu chính Hà Hồi</strong>, <strong>Phân hiệu Duyên Thái</strong> và <strong>Phân hiệu Liên Phương</strong> về một mái nhà chung.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('#/tin-tuc')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-red-950 font-bold text-sm shadow-md transition cursor-pointer"
                >
                  Khám phá {data.stats.totalArticles} tin bài lưu trữ
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('#/video')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-semibold text-sm transition cursor-pointer"
                >
                  <Video className="w-4 h-4 text-amber-300" />
                  Xem {data.stats.totalVideos} Video hoạt động
                </button>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
              {[
                { label: 'Phân hiệu trực thuộc', value: '03', sub: 'Hà Hồi (Chính) • Duyên Thái • Liên Phương', icon: Building2 },
                { label: 'Tin tức & Bài viết', value: `${data.stats.totalArticles}+`, sub: 'Lưu trữ đầy đủ từ năm 2010–2026', icon: Newspaper },
                { label: 'Video & Podcast', value: `${data.stats.totalVideos}`, sub: 'Phát mượt từ kênh YouTube trường', icon: Video },
                { label: 'Văn bản & Đầu sách', value: `${data.stats.totalDocuments} / ${data.stats.totalBooks.toLocaleString('vi-VN')}`, sub: 'Kế hoạch PDF & Sách thư viện OPAC', icon: BookOpen },
              ].map(({ label, value, sub, icon: Icon }) => (
                <div
                  key={label}
                  className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-4 flex flex-col justify-between"
                >
                  <Icon className="w-5 h-5 text-amber-300 mb-2" />
                  <div className="text-2xl sm:text-3xl font-extrabold text-white">{value}</div>
                  <div className="text-xs font-bold text-amber-200 mt-0.5">{label}</div>
                  <div className="text-[11px] text-rose-100/80 mt-1">{sub}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 3 Campus Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-10">
            {data.campuses.map((c) => {
              const count = data.articles.filter((a) => a.campus === c.id).length;
              const isSelected = activeCampus === c.id;
              return (
                <div
                  key={c.id}
                  className={`rounded-2xl p-5 border transition flex flex-col justify-between ${
                    isSelected
                      ? 'bg-white text-slate-900 border-amber-300 shadow-xl'
                      : 'bg-white/10 backdrop-blur border-white/20 text-white hover:bg-white/15'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          c.isMain
                            ? 'bg-amber-400 text-red-950'
                            : isSelected
                              ? 'bg-slate-100 text-slate-800'
                              : 'bg-white/15 text-amber-100'
                        }`}
                      >
                        {c.isMain && <Star className="w-3 h-3 fill-current" />}
                        {c.roleBadge}
                      </span>
                      <span className={`text-xs font-semibold ${isSelected ? 'text-slate-500' : 'text-amber-200'}`}>
                        {count} tin bài
                      </span>
                    </div>
                    <h2 className="text-lg font-extrabold mb-1.5">{c.name}</h2>
                    <p className={`text-xs leading-relaxed ${isSelected ? 'text-slate-600' : 'text-rose-100/90'}`}>
                      {c.summary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-current/15">
                    <button
                      type="button"
                      onClick={() => onSelectCampus(isSelected ? 'all' : c.id)}
                      className={`text-xs font-bold cursor-pointer ${
                        isSelected ? 'text-red-800' : 'text-amber-300 hover:text-amber-200'
                      }`}
                    >
                      {isSelected ? 'Đang lọc phân hiệu này (Bỏ lọc)' : 'Lọc tin phân hiệu này →'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(`#/phan-hieu/${c.id}`)}
                      className={`text-xs underline cursor-pointer ${
                        isSelected ? 'text-slate-600' : 'text-white/80 hover:text-white'
                      }`}
                    >
                      Hồ sơ cơ sở
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Tin tức & Hoạt động Hợp nhất */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-red-800">
              Dòng thời gian hợp nhất
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 mt-0.5">
              Tin tức &amp; Hoạt động nổi bật
              {activeCampus !== 'all' && (
                <span className="text-red-800"> — {CAMPUS_META[activeCampus].label}</span>
              )}
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'Tất cả'],
                ['tin-tuc', 'Tin tức'],
                ['thong-bao', 'Thông báo'],
                ['chuyen-mon', 'Chuyên môn'],
                ['doan-doi', 'Đoàn – Đội'],
                ['thu-vien', 'Thư viện'],
              ] as [CategoryId, string][]
            ).map(([cid, label]) => (
              <button
                key={cid}
                type="button"
                onClick={() => setCatFilter(cid)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  catFilter === cid
                    ? 'bg-red-800 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Featured + Grid */}
        {featuredArticle && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
            <div
              onClick={() => onOpenArticle(featuredArticle.id)}
              className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition cursor-pointer grid grid-cols-1 md:grid-cols-2"
            >
              <div className="aspect-[16/10] md:aspect-auto bg-slate-100 overflow-hidden">
                {featuredArticle.thumbnail ? (
                  <img
                    src={featuredArticle.thumbnail}
                    alt={featuredArticle.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-red-900 to-rose-700 flex items-center justify-center text-amber-200">
                    <Newspaper className="w-12 h-12" />
                  </div>
                )}
              </div>
              <div className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        CAMPUS_META[featuredArticle.campus].badgeClass
                      }`}
                    >
                      {CAMPUS_META[featuredArticle.campus].label}
                    </span>
                    <span className="text-xs text-slate-500">
                      {formatDateVi(featuredArticle.publishedAt)}
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900 leading-snug mb-2.5 hover:text-red-800">
                    {featuredArticle.title}
                  </h3>
                  <p className="text-sm text-slate-600 line-clamp-4 leading-relaxed">
                    {featuredArticle.summary}
                  </p>
                </div>
                <div className="mt-4 text-xs font-bold text-red-800 inline-flex items-center gap-1">
                  Đọc chi tiết bài viết <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
                  <h3 className="font-extrabold text-slate-900 text-base">
                    Thông báo &amp; Tin mới nhất
                  </h3>
                  <button
                    type="button"
                    onClick={() => onNavigate('#/tin-tuc')}
                    className="text-xs font-bold text-red-800 hover:underline cursor-pointer"
                  >
                    Xem tất cả →
                  </button>
                </div>
                <div className="divide-y divide-slate-100">
                  {latestArticles.slice(0, 4).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onOpenArticle(item.id)}
                      className="w-full py-2.5 text-left group cursor-pointer block"
                    >
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mb-1">
                        <span className={`w-2 h-2 rounded-full ${CAMPUS_META[item.campus].dotClass}`} />
                        <span className="font-semibold text-slate-700">{CAMPUS_META[item.campus].short}</span>
                        <span>•</span>
                        <span>{formatDateVi(item.publishedAt)}</span>
                      </div>
                      <div className="text-sm font-semibold text-slate-800 group-hover:text-red-800 line-clamp-2">
                        {item.title}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {latestArticles.map((art) => (
            <ArticleCard key={art.id} article={art} onOpen={onOpenArticle} />
          ))}
        </div>

        <div className="text-center mt-7">
          <button
            type="button"
            onClick={() => onNavigate('#/tin-tuc')}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-red-800 hover:text-red-800 text-slate-800 font-bold text-sm transition cursor-pointer"
          >
            Tra cứu toàn bộ {data.stats.totalArticles} bài viết (2010–2026)
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Video YouTube Embed Section */}
      {currentVideo && (
        <section className="bg-slate-900 text-white py-12">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Giải pháp lưu trữ video tối ưu cho GitHub Pages
                </div>
                <h2 className="text-2xl font-extrabold mt-1">
                  Góc Truyền thông &amp; Video Hoạt động (Nhúng YouTube)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('#/video')}
                className="text-sm font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                Xem tất cả {data.stats.totalVideos} video &amp; album ảnh →
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-3">
                <LiteYouTube
                  key={currentVideo.youtubeId}
                  youtubeId={currentVideo.youtubeId}
                  title={currentVideo.title}
                  thumbnail={currentVideo.thumbnail}
                />
                <h3 className="text-lg font-bold text-white">{currentVideo.title}</h3>
                <div className="text-xs text-slate-400">
                  Ngày đăng: {formatDateVi(currentVideo.publishedAt)} • Nguồn: YouTube Embed (không tốn dung lượng GitHub Pages)
                </div>
              </div>

              <div className="lg:col-span-5 bg-slate-800/70 border border-slate-700 rounded-2xl p-4 space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
                  Danh sách phát tiêu biểu
                </div>
                {featuredVideos.map((v, idx) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVideoIdx(idx)}
                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition cursor-pointer ${
                      idx === selectedVideoIdx
                        ? 'bg-red-800/60 border border-red-500/60'
                        : 'hover:bg-slate-700/60 border border-transparent'
                    }`}
                  >
                    <img
                      src={v.thumbnail}
                      alt={v.title}
                      className="w-24 aspect-video object-cover rounded-lg shrink-0 bg-slate-900"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white line-clamp-2">{v.title}</div>
                      <div className="text-[11px] text-slate-400 mt-1">{formatDateVi(v.publishedAt)}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Thư viện Văn hóa đọc + Văn bản PDF */}
      <section className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Library */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Thế mạnh kế thừa từ Phân hiệu Liên Phương
              </div>
              <h2 className="text-xl font-extrabold text-slate-900">
                Thư viện Thông minh &amp; Văn hóa đọc
              </h2>
            </div>
            <a
              href={data.school.opacUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
            >
              Tra cứu {data.school.libraryBooksCount.toLocaleString('vi-VN')} sách OPAC
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {libraryHighlights.map((art) => (
              <ArticleCard key={art.id} article={art} onOpen={onOpenArticle} />
            ))}
          </div>
        </div>

        {/* Plans & Legal Docs */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-blue-700">
                Tài liệu công khai
              </div>
              <h2 className="text-xl font-extrabold text-slate-900">
                Kế hoạch Giáo dục &amp; Văn bản
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('#/van-ban')}
              className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
            >
              Xem {data.stats.totalDocuments} tệp →
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {planDocs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => onPreviewDoc(doc)}
                className="w-full p-3.5 flex items-start gap-3 text-left hover:bg-slate-50 transition cursor-pointer"
              >
                <div className="w-9 h-9 rounded-lg bg-red-50 text-red-700 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-900 line-clamp-2">{doc.title}</div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    {formatDateVi(doc.publishedAt)} • {doc.fileExt.toUpperCase()} ({doc.fileSizeKb} KB) • Bấm xem PDF
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Ban Giám hiệu & Tổ chuyên môn */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-red-800">
                Đội ngũ quản lý &amp; Chuyên môn
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                Ban Giám hiệu &amp; Tổ trưởng chuyên môn
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('#/gioi-thieu')}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-red-800 hover:underline cursor-pointer"
            >
              <Users className="w-4 h-4" />
              Xem cơ cấu 3 phân hiệu →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {data.staff.map((st) => (
              <div
                key={st.name}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-center flex flex-col items-center"
              >
                {st.photo ? (
                  <img
                    src={st.photo}
                    alt={st.name}
                    className="w-20 h-20 rounded-full object-cover border-2 border-white shadow-sm mb-3"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-red-800 to-rose-700 text-amber-200 flex items-center justify-center font-extrabold text-xl mb-3 shadow-sm">
                    {st.name.split(' ').slice(-1)[0]?.charAt(0) || 'G'}
                  </div>
                )}
                <div className="font-bold text-slate-900 text-sm">{st.name}</div>
                <div className="text-xs text-red-800 font-semibold mt-1">{st.role}</div>
                <div className="text-[11px] text-slate-500 mt-1">{st.note}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
