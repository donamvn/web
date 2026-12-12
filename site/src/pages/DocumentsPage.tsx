import React, { useMemo, useState } from 'react';
import { Download, Eye, FileText } from 'lucide-react';
import { CAMPUS_META, formatDateVi } from '../constants';
import type { DocItem, SiteData } from '../types';

interface DocumentsPageProps {
  data: SiteData;
  onPreviewDoc: (doc: DocItem) => void;
}

export const DocumentsPage: React.FC<DocumentsPageProps> = ({ data, onPreviewDoc }) => {
  const [filterType, setFilterType] = useState<'all' | 'ke-hoach' | 'cong-van'>('all');

  const docs = useMemo(() => {
    return data.documents.filter((d) => filterType === 'all' || d.docType === filterType);
  }, [data.documents, filterType]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Văn bản – Kế hoạch Giáo dục &amp; Học liệu ({docs.length})
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tổng hợp Kế hoạch giáo dục các môn học năm học 2025–2026 và Văn bản chỉ đạo từ Sở/Phòng GD&amp;ĐT.
          </p>
        </div>

        <div className="flex gap-2">
          {[
            ['all', 'Tất cả'],
            ['ke-hoach', 'Kế hoạch giáo dục (PDF)'],
            ['cong-van', 'Văn bản – Công văn'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilterType(id as 'all' | 'ke-hoach' | 'cong-van')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                filterType === id
                  ? 'bg-red-800 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-xs">
        {docs.map((doc) => (
          <div key={doc.id} className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50">
            <div className="flex items-start gap-3.5 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-700 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${CAMPUS_META[doc.campus].badgeClass}`}>
                    {CAMPUS_META[doc.campus].short}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {doc.docType === 'ke-hoach' ? 'Kế hoạch giáo dục' : 'Văn bản chỉ đạo'}
                  </span>
                  <span className="text-xs text-slate-400">• {formatDateVi(doc.publishedAt)}</span>
                </div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">{doc.title}</h3>
                <div className="text-xs text-slate-500 mt-1">
                  Cơ quan ban hành: {doc.issuer} • Định dạng {doc.fileExt.toUpperCase()} ({doc.fileSizeKb} KB)
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onPreviewDoc(doc)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                Xem tài liệu
              </button>
              {doc.fileUrl && (
                <a
                  href={doc.fileUrl}
                  download
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 hover:border-red-800 hover:text-red-800 text-slate-700 text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Tải về
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
