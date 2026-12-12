export type CampusId = 'all' | 'toan-truong' | 'ha-hoi' | 'duyen-thai' | 'lien-phuong';

export type CategoryId =
  | 'all'
  | 'tin-tuc'
  | 'thong-bao'
  | 'chuyen-mon'
  | 'doan-doi'
  | 'thu-vien';

export interface SchoolMeta {
  name: string;
  shortName: string;
  tagline: string;
  location: string;
  opacUrl: string;
  libraryBooksCount: number;
}

export interface CampusInfo {
  id: Exclude<CampusId, 'all' | 'toan-truong'>;
  name: string;
  shortLabel: string;
  roleBadge: string;
  isMain: boolean;
  address: string;
  phone: string;
  email: string;
  legacyUrl: string;
  summary: string;
  historyText: string;
}

export interface StaffMember {
  name: string;
  role: string;
  campus: CampusId;
  photo: string;
  note: string;
}

export interface ArticleMeta {
  id: string;
  title: string;
  summary: string;
  campus: Exclude<CampusId, 'all'>;
  category: Exclude<CategoryId, 'all'>;
  publishedAt: string;
  thumbnail: string;
  sourceSite: string;
  legacyUrl: string;
  isSample?: boolean;
}

export interface ArticleDetail extends ArticleMeta {
  contentHtml: string;
}

export interface VideoItem {
  id: string;
  title: string;
  youtubeId: string;
  campus: Exclude<CampusId, 'all'>;
  publishedAt: string;
  thumbnail: string;
  summary: string;
}

export interface DocItem {
  id: string;
  title: string;
  docType: 'ke-hoach' | 'cong-van';
  campus: Exclude<CampusId, 'all'>;
  issuer: string;
  publishedAt: string;
  fileUrl: string;
  fileExt: string;
  fileSizeKb: number;
}

export interface AlbumItem {
  id: string;
  title: string;
  campus: Exclude<CampusId, 'all'>;
  publishedAt: string;
  cover: string;
  images: string[];
  count: number;
}

export interface SiteData {
  school: SchoolMeta;
  campuses: CampusInfo[];
  staff: StaffMember[];
  stats: {
    totalCampuses: number;
    totalArticles: number;
    totalVideos: number;
    totalDocuments: number;
    totalLibraryPosts: number;
    totalBooks: number;
  };
  articles: ArticleMeta[];
  videos: VideoItem[];
  documents: DocItem[];
  albums: AlbumItem[];
}
