import type { CampusId, CategoryId } from './types';

export const CAMPUS_META: Record<
  Exclude<CampusId, 'all'>,
  { label: string; short: string; badgeClass: string; dotClass: string; ringClass: string }
> = {
  'toan-truong': {
    label: 'Toàn trường',
    short: 'Toàn trường',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-200',
    dotClass: 'bg-amber-500',
    ringClass: 'border-amber-300',
  },
  'ha-hoi': {
    label: 'Phân hiệu Hà Hồi (Chính)',
    short: 'Hà Hồi (Chính)',
    badgeClass: 'bg-red-50 text-red-800 border-red-200',
    dotClass: 'bg-red-700',
    ringClass: 'border-red-300',
  },
  'duyen-thai': {
    label: 'Phân hiệu Duyên Thái',
    short: 'Duyên Thái',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    dotClass: 'bg-blue-700',
    ringClass: 'border-blue-300',
  },
  'lien-phuong': {
    label: 'Phân hiệu Liên Phương',
    short: 'Liên Phương',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-600',
    ringClass: 'border-emerald-300',
  },
};

export const CATEGORY_LABELS: Record<CategoryId, string> = {
  all: 'Tất cả chuyên mục',
  'tin-tuc': 'Tin tức - Sự kiện',
  'thong-bao': 'Thông báo & Tuyển sinh',
  'chuyen-mon': 'Hoạt động chuyên môn',
  'doan-doi': 'Đoàn – Đội & Ngoại khóa',
  'thu-vien': 'Thư viện & Văn hóa đọc',
};

export function formatDateVi(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return isoDate;
  return `${m[3]}/${m[2]}/${m[1]}`;
}
