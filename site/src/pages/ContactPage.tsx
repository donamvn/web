import React from 'react';
import { Mail, MapPin, Phone, Star } from 'lucide-react';
import type { SiteData } from '../types';

interface ContactPageProps {
  data: SiteData;
}

export const ContactPage: React.FC<ContactPageProps> = ({ data }) => {
  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Thông tin Liên hệ — 3 Phân hiệu {data.school.name}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Phụ huynh và học sinh vui lòng liên hệ trực tiếp văn phòng tại từng phân hiệu hoặc trụ sở chính Hà Hồi.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
          {data.campuses.map((c) => (
            <div
              key={c.id}
              className={`rounded-2xl p-5 border space-y-3 ${
                c.isMain ? 'bg-red-50/60 border-red-200' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {c.isMain && <Star className="w-4 h-4 text-red-700 fill-amber-400" />}
                <span className="text-xs font-bold uppercase tracking-wider text-red-800">
                  {c.roleBadge}
                </span>
              </div>
              <h2 className="text-lg font-extrabold text-slate-900">{c.name}</h2>
              <div className="space-y-2 text-sm text-slate-700">
                <p className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-red-700 shrink-0 mt-1" />
                  <span>{c.address}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-red-700 shrink-0" />
                  <span>{c.phone}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-red-700 shrink-0" />
                  <span>{c.email}</span>
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
