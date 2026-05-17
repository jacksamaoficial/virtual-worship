import React from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { Layout } from './components/layout/Layout';
import { AuthCallback } from './components/AuthCallback';
import { Home } from './pages/Home';
import { Blog, ArticleDetail } from './pages/Blog';
import { Resources } from './pages/Resources';
import { Sermons, SermonDetail } from './pages/Sermons';
import { MusicPage, MusicDetail } from './pages/Music';
import { Podcasts } from './pages/Podcasts';
import { Devotional } from './pages/Devotional';
import { BibleQA } from './pages/BibleQA';
import { ImageGenerator } from './pages/ImageGenerator';
import { Dashboard } from './pages/Dashboard';
import { Bible } from './pages/Bible';
import '@/App.css';

function AppRouter() {
  const location = useLocation();
  
  // Check URL fragment for session_id - handle BEFORE rendering routes
  if (location.hash?.includes('session_id=')) {
    return <AuthCallback />;
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:articleId" element={<ArticleDetail />} />
        <Route path="/recursos" element={<Resources />} />
        <Route path="/sermones" element={<Sermons />} />
        <Route path="/sermones/:sermonId" element={<SermonDetail />} />
        <Route path="/musica" element={<MusicPage />} />
        <Route path="/musica/:musicId" element={<MusicDetail />} />
        <Route path="/podcasts" element={<Podcasts />} />
        <Route path="/devocional" element={<Devotional />} />
        <Route path="/preguntas" element={<BibleQA />} />
        <Route path="/crear-imagen" element={<ImageGenerator />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/biblia" element={<Bible />} />
        <Route path="/biblia/:slug" element={<Bible />} />
        <Route path="/biblia/:slug/:chapter" element={<Bible />} />
      </Routes>
    </Layout>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
