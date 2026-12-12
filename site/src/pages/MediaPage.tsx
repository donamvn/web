import React, { useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, Video, X, Youtube } from 'lucide-react';
import { LiteYouTube } from '../components/LiteYouTube';
import { CAMPUS_META, formatDateVi } from '../constants';
import type { SiteData } from '../types';

interface MediaPageProps {
  data: SiteData;
}

export const MediaPage: React.FC<MediaPageProps> = ({ data }) => {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const album = data.albums[0];

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-12">
      {/* YouTube Videos */}
      <section className="space-y-6">
        <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300 mb-1.5">
              <Youtube className="w-4 h-4 text-red-400" />
              Video &amp; Podcast Hoạt động (YouTube Embed)
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              Kho Video Truyền thông ({data.videos.length} video)
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              Toàn bộ video được tải qua cơ chế Lite YouTube Embed — chỉ nạp trình phát khi bấm xem, giúp website chạy trên GitHub Pages siêu nhanh và 0 tốn băng thông lưu trữ video.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 px-4 py-2 rounded-2xl text-xs font-semibold text-amber-200">
            <Video className="w-4 h-4" />
            17 Video thực tế từ dữ liệu backup
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.videos.map((v) => (
            <div
              key={v.id}
              className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs flex flex-col space-y-3"
            >
              <LiteYouTube youtubeId={v.youtubeId} title={v.title} thumbnail={v.thumbnail} />
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span className={`px-2 py-0.5 rounded-full border font-semibold ${CAMPUS_META[v.campus].badgeClass}`}>
                  {CAMPUS_META[v.campus].short}
                </span>
                <span>{formatDateVi(v.publishedAt)}</span>
              </div>
              <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2">{v.title}</h3>
            </div>
          ))}
        </div>
      </section>

      {/* Photo Album */}
      {album && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-red-800">
                <Camera className="w-4 h-4" />
                Thư viện ảnh sự kiện
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900 mt-1">
                {album.title}
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Hiển thị {album.images.length} ảnh tiêu biểu (nén chuẩn WebP) trên tổng {album.count} ảnh gốc • Ngày {formatDateVi(album.publishedAt)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {album.images.map((imgSrc, idx) => (
              <button
                key={imgSrc}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-200 border border-slate-200 hover:opacity-90 transition cursor-pointer"
              >
                <img src={imgSrc} alt={`${album.title} ${idx + 1}`} loading="lazy" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Lightbox Modal */}
      {album && lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            aria-label="Đóng ảnh"
          >
            <X className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIdx((i) => (i === null ? 0 : (i - 1 + album.images.length) % album.images.length));
            }}
            className="p-2 rounded-full bg-white/15 text-white hover:bg-white/25 mr-3 cursor-pointer"
            aria-label="Ảnh trước"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <img
            src={album.images[lightboxIdx]}
            alt={album.title}
            className="max-h-[85vh] max-w-[82vw] rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIdx((i) => (i === null ? 0 : (i + 1) % album.images.length));
            }}
            className="p-2 rounded-full bg-white/15 text-white hover:bg-white/25 ml-3 cursor-pointer"
            aria-label="Ảnh sau"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      )}
    </div>
  );
};
