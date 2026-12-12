import React from 'react';
import { BookOpen, ExternalLink, Mail, MapPin, Phone, Star, Youtube } from 'lucide-react';
import type { CampusInfo, SchoolMeta } from '../types';

interface FooterProps {
  school: SchoolMeta;
  campuses: CampusInfo[];
  onNavigate: (hash: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ school, campuses, onNavigate }) => {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-16 border-t-4 border-red-800">
      <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div className="text-white font-extrabold text-lg mb-2">{school.name}</div>
          <p className="text-sm text-slate-400 leading-relaxed mb-4">
            Cổng thông tin điện tử thống nhất 3 phân hiệu sau sáp nhập: Phân hiệu chính Hà Hồi, Phân hiệu Duyên Thái và Phân hiệu Liên Phương.
          </p>
          <div className="inline-flex items-center gap-2 text-xs bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-lg text-amber-300">
            <Youtube className="w-4 h-4 text-red-400" />
            Video tối ưu nhúng từ YouTube • Hosting tĩnh GitHub Pages
          </div>
        </div>

        {campuses.map((c) => (
          <div key={c.id} className="space-y-2">
            <div className="flex items-center gap-1.5 text-white font-bold text-sm">
              {c.isMain && <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />}
              {c.name}
            </div>
            <div className="text-xs text-amber-300/90 font-medium">{c.roleBadge}</div>
            <p className="text-xs text-slate-400 flex items-start gap-1.5">
              <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-500" />
              <span>{c.address}</span>
            </p>
            <p className="text-xs text-slate-400 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 shrink-0 text-slate-500" />
              <span>{c.phone}</span>
            </p>
            <p className="text-xs text-slate-400 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 shrink-0 text-slate-500" />
              <span>{c.email}</span>
            </p>
          </div>
        ))}
      </div>

      <div className="border-t border-slate-800 bg-slate-950/60">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
          <div>© 2026 {school.name}. Bản dựng giao diện hợp nhất 3 phân hiệu.</div>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => onNavigate('#/tin-tuc')} className="hover:text-white cursor-pointer">
              Kho tin tức lưu trữ
            </button>
            <button type="button" onClick={() => onNavigate('#/van-ban')} className="hover:text-white cursor-pointer">
              Kế hoạch &amp; Văn bản
            </button>
            <a
              href={school.opacUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-emerald-300 hover:text-emerald-200"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Thư viện OPAC
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
