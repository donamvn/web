import React, { useState } from 'react';
import {
  BookOpen,
  Building2,
  FileText,
  GraduationCap,
  Home,
  Mail,
  Menu,
  Newspaper,
  Phone,
  Search,
  Star,
  Video,
  X,
} from 'lucide-react';
import type { CampusId, SchoolMeta } from '../types';

interface HeaderProps {
  school: SchoolMeta;
  activeCampus: CampusId;
  onSelectCampus: (campus: CampusId) => void;
  currentRoute: string;
  onNavigate: (hash: string) => void;
  searchQuery: string;
  onSearchSubmit: (query: string) => void;
}

const NAV_ITEMS = [
  { hash: '#/', label: 'Trang chủ', icon: Home },
  { hash: '#/gioi-thieu', label: 'Giới thiệu & 3 Phân hiệu', icon: Building2 },
  { hash: '#/tin-tuc', label: 'Tin tức - Hoạt động', icon: Newspaper },
  { hash: '#/video', label: 'Video & Ảnh', icon: Video },
  { hash: '#/thu-vien', label: 'Thư viện sách', icon: BookOpen },
  { hash: '#/van-ban', label: 'Văn bản - Học liệu', icon: FileText },
  { hash: '#/lien-he', label: 'Liên hệ', icon: Mail },
];

export const Header: React.FC<HeaderProps> = ({
  school,
  activeCampus,
  onSelectCampus,
  currentRoute,
  onNavigate,
  searchQuery,
  onSearchSubmit,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchQuery);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(localSearch.trim());
    setMobileOpen(false);
  };

  const isNavActive = (hash: string) => {
    if (hash === '#/') return currentRoute === '/' || currentRoute === '';
    return currentRoute.startsWith(hash.slice(1));
  };

  return (
    <header className="sticky top-0 z-40 shadow-sm">
      {/* Top Info Bar */}
      <div className="bg-red-950 text-amber-50 text-xs">
        <div className="max-w-7xl mx-auto px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
              Trụ sở chính: Phân hiệu Hà Hồi • Liên kết Duyên Thái &amp; Liên Phương
            </span>
            <span className="hidden md:inline-flex items-center gap-1 text-amber-200/90">
              <Phone className="w-3.5 h-3.5" />
              0243.376.9672
            </span>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={school.opacUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/30 text-amber-100 px-2.5 py-0.5 rounded-full transition"
            >
              <BookOpen className="w-3 h-3" />
              Tra cứu Thư viện OPAC ({school.libraryBooksCount.toLocaleString('vi-VN')} sách)
            </a>
          </div>
        </div>
      </div>

      {/* Main Brand & Search Bar */}
      <div className="bg-gradient-to-r from-red-900 via-red-800 to-rose-900 text-white">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('#/')}
            className="flex items-center gap-3.5 text-left group cursor-pointer"
          >
            <div className="w-12 h-12 rounded-xl bg-amber-400 text-red-950 flex items-center justify-center shadow-md shrink-0 group-hover:scale-105 transition">
              <GraduationCap className="w-7 h-7" />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-amber-200 font-semibold">
                UBND Thành phố Hà Nội • Hệ thống Giáo dục Cơ sở
              </div>
              <div className="text-lg sm:text-xl font-extrabold tracking-tight text-white leading-tight">
                {school.name}
              </div>
              <div className="text-xs text-rose-100/90 hidden sm:block">
                {school.tagline}
              </div>
            </div>
          </button>

          <form onSubmit={handleSubmit} className="hidden lg:flex items-center w-80">
            <div className="relative w-full">
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Tìm tin tức, văn bản, sách..."
                className="w-full rounded-full bg-white/15 border border-white/25 pl-4 pr-10 py-1.5 text-sm text-white placeholder:text-rose-100/70 focus:outline-none focus:bg-white focus:text-slate-900 focus:placeholder:text-slate-400 transition"
              />
              <button
                type="submit"
                aria-label="Tìm kiếm"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-amber-200 hover:text-white cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
          </form>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
            aria-label="Mở menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden lg:block bg-black/15 border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 overflow-x-auto">
            {NAV_ITEMS.map(({ hash, label, icon: Icon }) => {
              const active = isNavActive(hash);
              return (
                <button
                  key={hash}
                  type="button"
                  onClick={() => onNavigate(hash)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition cursor-pointer ${
                    active
                      ? 'border-amber-300 text-amber-200 bg-white/10'
                      : 'border-transparent text-white/90 hover:text-amber-200 hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Sticky 3-Campus Switcher */}
      <div className="bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <span className="inline-block w-2 h-2 rounded-full bg-red-700" />
            Lọc nội dung theo Phân hiệu:
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all' as CampusId, label: 'Tất cả 3 Phân hiệu', activeCls: 'bg-slate-900 text-white border-slate-900' },
              { id: 'ha-hoi' as CampusId, label: '★ Hà Hồi (Phân hiệu chính)', activeCls: 'bg-red-800 text-white border-red-800' },
              { id: 'duyen-thai' as CampusId, label: 'Duyên Thái', activeCls: 'bg-blue-700 text-white border-blue-700' },
              { id: 'lien-phuong' as CampusId, label: 'Liên Phương', activeCls: 'bg-emerald-700 text-white border-emerald-700' },
            ].map((item) => {
              const isActive = activeCampus === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectCampus(item.id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                    isActive
                      ? item.activeCls
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 shadow-lg px-4 py-3 space-y-3">
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Tìm tin tức, văn bản, sách..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-lg bg-red-800 text-white text-sm font-semibold"
            >
              Tìm
            </button>
          </form>
          <div className="grid grid-cols-1 gap-1">
            {NAV_ITEMS.map(({ hash, label, icon: Icon }) => (
              <button
                key={hash}
                type="button"
                onClick={() => {
                  onNavigate(hash);
                  setMobileOpen(false);
                }}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-left ${
                  isNavActive(hash) ? 'bg-red-50 text-red-800' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
