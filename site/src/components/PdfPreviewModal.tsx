import React from 'react';
import { Download, FileText, X } from 'lucide-react';
import type { DocItem } from '../types';

interface PdfPreviewModalProps {
  doc: DocItem | null;
  onClose: () => void;
}

export const PdfPreviewModal: React.FC<PdfPreviewModalProps> = ({ doc, onClose }) => {
  if (!doc) return null;
  const isPdf = doc.fileExt.toLowerCase() === 'pdf' && Boolean(doc.fileUrl);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900 text-sm sm:text-base truncate">{doc.title}</h3>
            <div className="text-xs text-slate-500">
              {doc.issuer} • Định dạng {doc.fileExt.toUpperCase()} ({doc.fileSizeKb} KB)
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {doc.fileUrl && (
              <a
                href={doc.fileUrl}
                download
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-800 hover:bg-red-700 text-white text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                Tải về
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600 cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-slate-100 flex items-center justify-center">
          {isPdf ? (
            <iframe src={doc.fileUrl} title={doc.title} className="w-full h-full border-0" />
          ) : (
            <div className="text-center p-8 max-w-md space-y-3">
              <FileText className="w-12 h-12 text-slate-400 mx-auto" />
              <div className="font-semibold text-slate-800">
                Tệp định dạng .{doc.fileExt.toUpperCase()} không hỗ trợ xem trực tiếp trong trình duyệt
              </div>
              {doc.fileUrl ? (
                <a
                  href={doc.fileUrl}
                  download
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-800 text-white text-sm font-semibold"
                >
                  <Download className="w-4 h-4" />
                  Tải tệp xuống máy
                </a>
              ) : (
                <p className="text-sm text-slate-500">Văn bản này không có tệp đính kèm trong bản lưu trữ gốc.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
