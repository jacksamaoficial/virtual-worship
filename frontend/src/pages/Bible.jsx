import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Skeleton } from '../components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  Book,
} from 'lucide-react';

const API_URL = import.meta.env.VITE_BACKEND_URL;

// Split chapter content into verse-like paragraphs for display
function renderContent(content) {
  if (!content) return null;
  // Split on verse numbers: lines starting with a digit followed by spaces
  const lines = content.split('\n').filter(l => l.trim());
  return lines.map((line, i) => {
    const verseMatch = line.match(/^(\d+)\s{2,}(.+)/);
    if (verseMatch) {
      return (
        <p key={i} className="mb-2 leading-relaxed">
          <sup className="text-blue-500 font-semibold mr-1 text-xs">{verseMatch[1]}</sup>
          {verseMatch[2]}
        </p>
      );
    }
    // Section heading (short lines without verse number, not pure whitespace)
    if (line.trim().length < 60 && !/^\d/.test(line.trim())) {
      return (
        <h3 key={i} className="font-semibold text-slate-700 mt-4 mb-1 text-sm">
          {line.trim()}
        </h3>
      );
    }
    return (
      <p key={i} className="mb-2 leading-relaxed">
        {line.trim()}
      </p>
    );
  });
}

// ── Book list sidebar ──────────────────────────────────────────────────────

function BookList({ books, currentSlug, onSelect }) {
  const at = books.filter(b => b.testament === 'AT');
  const nt = books.filter(b => b.testament === 'NT');

  const Section = ({ title, items }) => (
    <div className="mb-4">
      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider px-3 mb-1">
        {title}
      </p>
      {items.map(b => (
        <button
          key={b.slug}
          onClick={() => onSelect(b.slug)}
          className={`w-full text-left px-3 py-1.5 text-sm rounded-md transition-colors ${
            b.slug === currentSlug
              ? 'bg-blue-600 text-white font-medium'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {b.name}
        </button>
      ))}
    </div>
  );

  return (
    <div className="overflow-y-auto h-full pr-1">
      <Section title="Antiguo Testamento" items={at} />
      <Section title="Nuevo Testamento" items={nt} />
    </div>
  );
}

// ── Search panel ───────────────────────────────────────────────────────────

function SearchPanel({ onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const search = async () => {
    if (query.trim().length < 3) return;
    setLoading(true);
    try {
      const { data } = await axios.get(`${API_URL}/api/bible/search`, {
        params: { q: query.trim(), limit: 15 },
      });
      setResults(data.results);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center pt-20 px-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-5">
        <div className="flex items-center gap-2 mb-4">
          <Input
            autoFocus
            placeholder="Buscar en la Biblia…"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && search()}
            className="flex-1"
          />
          <Button onClick={search} disabled={loading}>
            <Search className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        {loading && (
          <div className="space-y-2">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        )}

        {results && !loading && results.length === 0 && (
          <p className="text-slate-500 text-sm text-center py-4">Sin resultados para "{query}"</p>
        )}

        {results && !loading && results.length > 0 && (
          <ul className="space-y-2 max-h-80 overflow-y-auto">
            {results.map((r, i) => (
              <li key={i}>
                <button
                  className="w-full text-left p-3 rounded-lg hover:bg-slate-50 border border-slate-100 transition-colors"
                  onClick={() => {
                    navigate(`/biblia/${r.slug}/${r.chapter_num}`);
                    onClose();
                  }}
                >
                  <span className="text-xs font-semibold text-blue-600">
                    {r.book_name} {r.chapter_num}
                  </span>
                  <p className="text-sm text-slate-600 mt-0.5 line-clamp-2">…{r.snippet}…</p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// ── Main Bible page ────────────────────────────────────────────────────────

export const Bible = () => {
  const { slug, chapter } = useParams();
  const navigate = useNavigate();

  const [books, setBooks] = useState([]);
  const [booksLoading, setBooksLoading] = useState(true);
  const [chapterData, setChapterData] = useState(null);
  const [chapterLoading, setChapterLoading] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Derived
  const currentSlug = slug || 'genesis';
  const currentChapter = parseInt(chapter) || 1;

  // Load book list once
  useEffect(() => {
    axios.get(`${API_URL}/api/bible/books`).then(({ data }) => {
      setBooks(data);
      setBooksLoading(false);
      if (!slug) navigate('/biblia/genesis/1', { replace: true });
    }).catch(() => setBooksLoading(false));
  }, [slug, navigate]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load chapter
  const loadChapter = useCallback(async (bookSlug, chNum) => {
    setChapterLoading(true);
    setChapterData(null);
    try {
      const { data } = await axios.get(
        `${API_URL}/api/bible/books/${bookSlug}/chapters/${chNum}`
      );
      setChapterData(data);
    } catch {
      setChapterData(null);
    } finally {
      setChapterLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentSlug) loadChapter(currentSlug, currentChapter);
  }, [currentSlug, currentChapter, loadChapter]);

  const goTo = (bookSlug, chNum) => navigate(`/biblia/${bookSlug}/${chNum}`);

  const currentBook = books.find(b => b.slug === currentSlug);
  const totalChapters = chapterData?.total_chapters || currentBook?.total_chapters || 1;

  const prevChapter = () => {
    if (currentChapter > 1) {
      goTo(currentSlug, currentChapter - 1);
    } else {
      const idx = books.findIndex(b => b.slug === currentSlug);
      if (idx > 0) {
        const prev = books[idx - 1];
        goTo(prev.slug, prev.total_chapters);
      }
    }
  };

  const nextChapter = () => {
    if (currentChapter < totalChapters) {
      goTo(currentSlug, currentChapter + 1);
    } else {
      const idx = books.findIndex(b => b.slug === currentSlug);
      if (idx < books.length - 1) {
        goTo(books[idx + 1].slug, 1);
      }
    }
  };

  const chapterOptions = Array.from({ length: totalChapters }, (_, i) => i + 1);

  return (
    <div className="min-h-screen bg-slate-50">
      {showSearch && <SearchPanel onClose={() => setShowSearch(false)} />}

      {/* Header bar */}
      <div className="sticky top-16 z-30 bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-2">
        {/* Mobile sidebar toggle */}
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={() => setSidebarOpen(o => !o)}
        >
          <Book className="w-5 h-5" />
        </Button>

        {/* Book + chapter selectors */}
        {booksLoading ? (
          <Skeleton className="h-9 w-40" />
        ) : (
          <Select
            value={currentSlug}
            onValueChange={s => goTo(s, 1)}
          >
            <SelectTrigger className="w-44 h-9 text-sm">
              <SelectValue placeholder="Libro" />
            </SelectTrigger>
            <SelectContent className="max-h-80">
              {books.map(b => (
                <SelectItem key={b.slug} value={b.slug}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Select
          value={String(currentChapter)}
          onValueChange={v => goTo(currentSlug, parseInt(v))}
        >
          <SelectTrigger className="w-24 h-9 text-sm">
            <SelectValue placeholder="Cap." />
          </SelectTrigger>
          <SelectContent className="max-h-60">
            {chapterOptions.map(n => (
              <SelectItem key={n} value={String(n)}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-1 ml-auto">
          <Button variant="ghost" size="icon" onClick={prevChapter} disabled={chapterLoading}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={nextChapter} disabled={chapterLoading}>
            <ChevronRight className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setShowSearch(true)}>
            <Search className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto flex">
        {/* Sidebar desktop */}
        <aside className="hidden lg:block w-56 shrink-0 sticky top-32 self-start h-[calc(100vh-8rem)] py-4 pl-4">
          {booksLoading
            ? <div className="space-y-2">{[...Array(8)].map((_, i) => <Skeleton key={i} className="h-7 w-full" />)}</div>
            : <BookList books={books} currentSlug={currentSlug} onSelect={s => goTo(s, 1)} />
          }
        </aside>

        {/* Sidebar mobile overlay */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setSidebarOpen(false)}>
            <div className="absolute inset-0 bg-black/30" />
            <aside
              className="absolute left-0 top-0 h-full w-64 bg-white shadow-xl p-4 pt-20 overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <BookList books={books} currentSlug={currentSlug} onSelect={s => { goTo(s, 1); setSidebarOpen(false); }} />
            </aside>
          </div>
        )}

        {/* Chapter content */}
        <main className="flex-1 max-w-2xl mx-auto px-4 py-8">
          {chapterLoading && (
            <div className="space-y-3">
              <Skeleton className="h-8 w-48 mb-6" />
              {[...Array(12)].map((_, i) => <Skeleton key={i} className="h-4 w-full" />)}
            </div>
          )}

          {!chapterLoading && chapterData && (
            <>
              <div className="flex items-center gap-2 mb-6">
                <BookOpen className="w-5 h-5 text-blue-600" />
                <h1 className="text-2xl font-bold text-slate-900">
                  {chapterData.name} {chapterData.chapter_num}
                </h1>
                <span className="text-xs text-slate-400 ml-auto">NVI</span>
              </div>

              <div className="text-slate-700 text-base leading-7 font-serif">
                {renderContent(chapterData.content)}
              </div>

              {/* Bottom navigation */}
              <div className="flex justify-between mt-10 pt-6 border-t border-slate-200">
                <Button variant="outline" onClick={prevChapter} className="gap-1">
                  <ChevronLeft className="w-4 h-4" /> Anterior
                </Button>
                <Button variant="outline" onClick={nextChapter} className="gap-1">
                  Siguiente <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </>
          )}

          {!chapterLoading && !chapterData && (
            <div className="text-center py-20">
              <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">
                {books.length === 0
                  ? 'La Biblia aún no ha sido importada. Ejecuta el importador en el servidor.'
                  : 'Selecciona un libro para comenzar a leer.'}
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
