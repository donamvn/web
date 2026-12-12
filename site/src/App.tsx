import React, { useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { PdfPreviewModal } from './components/PdfPreviewModal';
import { AboutCampusesPage } from './pages/AboutCampusesPage';
import { ArticleDetailPage } from './pages/ArticleDetailPage';
import { ContactPage } from './pages/ContactPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { HomePage } from './pages/HomePage';
import { LibraryPage } from './pages/LibraryPage';
import { MediaPage } from './pages/MediaPage';
import { NewsArchivePage } from './pages/NewsArchivePage';
import type { CampusId, DocItem, SiteData } from './types';

function getHashPath(): string {
  const h = window.location.hash.replace(/^#/, '');
  return h || '/';
}

export function App() {
  const [data, setData] = useState<SiteData | null>(null);
  const [error, setError] = useState<string>('');
  const [route, setRoute] = useState<string>(getHashPath);
  const [activeCampus, setActiveCampus] = useState<CampusId>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [previewDoc, setPreviewDoc] = useState<DocItem | null>(null);

  useEffect(() => {
    fetch('./data/site-data.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json: SiteData) => setData(json))
      .catch((err) => setError(String(err)));
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(getHashPath());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = (hash: string) => {
    window.location.hash = hash;
    setRoute(hash.replace(/^#/, '') || '/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openArticle = (id: string) => {
    navigate(`#/bai-viet/${id}`);
  };

  const handleSearchSubmit = (q: string) => {
    setSearchQuery(q);
    navigate('#/tin-tuc');
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center">
        <div className="bg-white border border-red-200 rounded-2xl p-6 max-w-md space-y-2">
          <div className="font-bold text-red-800">Không tải được dữ liệu cổng thông tin</div>
          <div className="text-xs text-slate-500">{error}</div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 border-4 border-red-800 border-t-transparent rounded-full animate-spin mx-auto" />
          <div className="text-sm font-semibold text-slate-600">
            Đang tải dữ liệu Trường THCS Hồng Vân 2...
          </div>
        </div>
      </div>
    );
  }

  const renderPage = () => {
    if (route.startsWith('/bai-viet/')) {
      const id = route.replace('/bai-viet/', '').trim();
      return (
        <ArticleDetailPage
          articleId={id}
          data={data}
          onBack={() => navigate('#/tin-tuc')}
          onOpenArticle={openArticle}
        />
      );
    }
    if (route.startsWith('/phan-hieu/')) {
      const cid = route.replace('/phan-hieu/', '').trim();
      return (
        <AboutCampusesPage
          data={data}
          selectedCampusId={cid}
          onNavigate={navigate}
          onOpenArticle={openArticle}
        />
      );
    }
    if (route.startsWith('/gioi-thieu')) {
      return (
        <AboutCampusesPage
          data={data}
          onNavigate={navigate}
          onOpenArticle={openArticle}
        />
      );
    }
    if (route.startsWith('/tin-tuc')) {
      return (
        <NewsArchivePage
          data={data}
          activeCampus={activeCampus}
          onSelectCampus={setActiveCampus}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenArticle={openArticle}
        />
      );
    }
    if (route.startsWith('/video')) {
      return <MediaPage data={data} />;
    }
    if (route.startsWith('/thu-vien')) {
      return <LibraryPage data={data} onOpenArticle={openArticle} />;
    }
    if (route.startsWith('/van-ban')) {
      return <DocumentsPage data={data} onPreviewDoc={setPreviewDoc} />;
    }
    if (route.startsWith('/lien-he')) {
      return <ContactPage data={data} />;
    }
    return (
      <HomePage
        data={data}
        activeCampus={activeCampus}
        onSelectCampus={setActiveCampus}
        onNavigate={navigate}
        onOpenArticle={openArticle}
        onPreviewDoc={setPreviewDoc}
      />
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header
        school={data.school}
        activeCampus={activeCampus}
        onSelectCampus={setActiveCampus}
        currentRoute={route}
        onNavigate={navigate}
        searchQuery={searchQuery}
        onSearchSubmit={handleSearchSubmit}
      />
      <main className="flex-1">{renderPage()}</main>
      <Footer school={data.school} campuses={data.campuses} onNavigate={navigate} />
      <PdfPreviewModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}

export default App;
