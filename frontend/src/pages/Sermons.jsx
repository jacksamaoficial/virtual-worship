import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import { Skeleton } from '../components/ui/skeleton';
import {
  BookOpen,
  ArrowLeft,
  Search,
  ChevronRight,
  FileText,
  User,
  Church,
} from 'lucide-react';

const API_URL = import.meta.env.VITE_BACKEND_URL;

const PREACHER_NAME   = 'P. Javier Montoya';
const PREACHER_CHURCH = 'Iglesia Cristiana Ministerio Verdad y Vida';

const CATEGORY_LABELS = {
  'adoracion':      'Adoración',
  'ano-nuevo':      'Año Nuevo',
  'familia':        'Familia',
  'fe-esperanza':   'Fe y Esperanza',
  'liderazgo':      'Liderazgo',
  'navidad':        'Navidad',
  'oracion':        'Oración',
  'salvacion':      'Salvación',
  'vida-cristiana': 'Vida Cristiana',
};

// Gradientes por categoría para el header de la card
const CATEGORY_GRADIENTS = {
  'oracion':        'from-blue-600 to-indigo-700',
  'fe-esperanza':   'from-violet-600 to-purple-700',
  'vida-cristiana': 'from-emerald-500 to-teal-700',
  'salvacion':      'from-rose-500 to-red-700',
  'adoracion':      'from-amber-500 to-orange-600',
  'familia':        'from-pink-500 to-rose-600',
  'navidad':        'from-red-600 to-green-700',
  'ano-nuevo':      'from-cyan-500 to-blue-700',
  'liderazgo':      'from-slate-600 to-slate-800',
};

// ─────────────────────────────────────────────
// SERMONS ARCHIVE (list)
// ─────────────────────────────────────────────

export const Sermons = () => {
  const [sermons, setSermons]           = useState([]);
  const [loading, setLoading]           = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [bookFilter, setBookFilter]     = useState('all');
  const [search, setSearch]             = useState('');

  useEffect(() => {
    const fetchSermons = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (categoryFilter !== 'all') params.append('category', categoryFilter);
        if (bookFilter !== 'all')     params.append('bible_book', bookFilter);
        const { data } = await axios.get(`${API_URL}/api/sermons?${params}&limit=200`);
        setSermons(data);
      } catch (err) {
        console.error('Error fetching sermons:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSermons();
  }, [categoryFilter, bookFilter]);

  const filtered = sermons.filter((s) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.title?.toLowerCase().includes(q) ||
      s.scripture_reference?.toLowerCase().includes(q) ||
      s.objective?.toLowerCase().includes(q)
    );
  });

  const allBooks = [...new Set(sermons.map(s => s.bible_book).filter(Boolean))].sort();

  return (
    <div className="min-h-screen bg-slate-50 pb-16" data-testid="sermons-page">
      {/* Page header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-50 mb-4">
            <FileText className="w-7 h-7 text-blue-600" />
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            Central de Sermones
          </h1>
          <p className="text-slate-500 max-w-xl mx-auto text-base">
            Bosquejos semanales para grupos familiares. Inspiración y reflexión para cada semana del año.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Filters row */}
        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por título, texto bíblico…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 cursor-pointer"
          >
            <option value="all">Todas las categorías</option>
            {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <select
            value={bookFilter}
            onChange={(e) => setBookFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 cursor-pointer"
          >
            <option value="all">Todos los libros</option>
            {allBooks.map((book) => (
              <option key={book} value={book}>{book}</option>
            ))}
          </select>
        </div>

        {/* Results count */}
        {!loading && (
          <p className="text-sm text-slate-500 mb-6">
            {filtered.length} {filtered.length === 1 ? 'sermón' : 'sermones'}
            {search           ? ` para "${search}"` : ''}
            {categoryFilter !== 'all' ? ` · ${CATEGORY_LABELS[categoryFilter]}` : ''}
            {bookFilter !== 'all'     ? ` · ${bookFilter}` : ''}
          </p>
        )}

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(9)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl overflow-hidden border border-slate-100">
                <Skeleton className="h-36 w-full" />
                <div className="p-5">
                  <Skeleton className="h-5 w-3/4 mb-3" />
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <FileText className="w-14 h-14 text-slate-200 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-600 mb-1">Sin resultados</h3>
            <p className="text-slate-400 text-sm">Prueba con otro término de búsqueda.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((sermon) => (
              <SermonCard key={sermon.sermon_id} sermon={sermon} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const SermonCard = ({ sermon }) => {
  const gradient     = CATEGORY_GRADIENTS[sermon.category] || 'from-blue-600 to-indigo-700';
  const categoryLabel = CATEGORY_LABELS[sermon.category];
  // Extracto: objetivo o primeras líneas del full_text
  const rawExcerpt = sermon.objective || (sermon.full_text || '').replace(/\*\*[^*]+\*\*\n?/g, '').trim();
  const excerpt    = rawExcerpt.length > 160 ? rawExcerpt.slice(0, 160).trimEnd() + '…' : rawExcerpt;

  return (
    <Link
      to={`/sermones/${sermon.sermon_id}`}
      data-testid={`sermon-${sermon.sermon_id}`}
      className="group flex flex-col bg-white rounded-3xl shadow-sm hover:shadow-2xl transition-all duration-300 overflow-hidden border border-slate-100 hover:border-transparent hover:-translate-y-1"
    >
      {/* ── Colored header ── */}
      <div className={`relative bg-gradient-to-br ${gradient} px-7 pt-8 pb-10 overflow-hidden`}>
        {/* Decorative circles */}
        <div className="absolute -top-8 -right-8 w-36 h-36 rounded-full bg-white/10 pointer-events-none" />
        <div className="absolute -bottom-10 -left-6 w-28 h-28 rounded-full bg-black/10 pointer-events-none" />

        {/* Title */}
        <h3 className="relative font-heading font-extrabold text-white text-xl sm:text-2xl leading-tight mb-5 group-hover:text-white/95 transition-colors line-clamp-3">
          {sermon.title}
        </h3>

        {/* Badges row: category + book */}
        <div className="relative flex flex-wrap gap-2">
          {categoryLabel && (
            <span className="text-xs font-bold text-white px-3 py-1.5 rounded-full"
              style={{ backgroundColor: 'rgba(255,140,0,0.85)' }}>
              {categoryLabel}
            </span>
          )}
          {sermon.bible_book && (
            <span className="text-xs font-bold text-white px-3 py-1.5 rounded-full"
              style={{ backgroundColor: 'rgba(0,180,180,0.75)' }}>
              {sermon.bible_book}
            </span>
          )}
        </div>
      </div>

      {/* ── Card body ── */}
      <div className="flex flex-col flex-1 px-7 py-6">
        {/* Excerpt */}
        {excerpt && (
          <p className="text-base text-slate-600 leading-relaxed flex-1 mb-5">
            {excerpt}
          </p>
        )}

        {/* Scripture + CTA */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <div className="flex items-center gap-1.5 text-sm text-blue-500">
            <BookOpen className="w-4 h-4 flex-shrink-0" />
            <span className="truncate font-medium">{sermon.scripture_reference}</span>
          </div>
          <span className="text-sm font-bold text-slate-700 group-hover:text-blue-700 flex items-center gap-1 transition-colors ml-3 flex-shrink-0">
            Leer <ChevronRight className="w-4 h-4" />
          </span>
        </div>
      </div>
    </Link>
  );
};


// ─────────────────────────────────────────────
// SERMON DETAIL (article view)
// ─────────────────────────────────────────────

export const SermonDetail = () => {
  const { sermonId } = useParams();
  const [sermon, setSermon] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSermon = async () => {
      try {
        const { data } = await axios.get(`${API_URL}/api/sermons/${sermonId}`);
        setSermon(data);
      } catch (err) {
        console.error('Error fetching sermon:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSermon();
  }, [sermonId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-3xl mx-auto px-4 py-8">
          <Skeleton className="h-5 w-32 mb-8" />
          <Skeleton className="h-48 w-full rounded-2xl mb-8" />
          <Skeleton className="h-5 w-full mb-2" />
          <Skeleton className="h-5 w-3/4 mb-8" />
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
    );
  }

  if (!sermon) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <FileText className="w-14 h-14 text-slate-200 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">Sermón no encontrado</h2>
          <Link to="/sermones" className="text-blue-600 hover:text-blue-700 text-sm font-medium">
            ← Volver a Sermones
          </Link>
        </div>
      </div>
    );
  }

  const gradient   = CATEGORY_GRADIENTS[sermon.category] || 'from-blue-700 to-indigo-600';
  const sections   = parseSections(sermon.full_text);

  return (
    <div className="min-h-screen bg-slate-50 pb-16" data-testid="sermon-detail">
      <div className="max-w-3xl mx-auto px-4 pt-8">
        {/* Back link */}
        <Link
          to="/sermones"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-blue-600 transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a Sermones
        </Link>

        {/* ── HERO ── */}
        <div className={`rounded-t-2xl overflow-hidden bg-gradient-to-br ${gradient} px-8 py-12 text-center text-white mb-0`}>
          {sermon.sermon_number && (
            <span className="inline-block text-xs font-mono font-semibold text-white/70 bg-white/10 px-3 py-1 rounded-full mb-4">
              {sermon.sermon_number}
            </span>
          )}
          {CATEGORY_LABELS[sermon.category] && (
            <span className="inline-block text-xs font-semibold text-white/90 bg-white/20 px-3 py-1 rounded-full mb-4 ml-2 uppercase tracking-wide">
              {CATEGORY_LABELS[sermon.category]}
            </span>
          )}
          <h1 className="font-heading text-2xl sm:text-3xl md:text-4xl font-bold leading-tight mb-5">
            {sermon.title}
          </h1>
          <div className="flex items-center justify-center gap-2 text-white/80 mb-2">
            <BookOpen className="w-4 h-4" />
            <span className="text-sm font-medium">{sermon.scripture_reference}</span>
          </div>
        </div>

        {/* Author + church — attached to hero bottom */}
        <div className="bg-white border-x border-b border-slate-200 px-8 py-5 rounded-b-2xl mb-6 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
              <User className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-800">{PREACHER_NAME}</p>
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <Church className="w-3 h-3" />
                {PREACHER_CHURCH}
              </p>
            </div>
          </div>
          {sermon.objective && (
            <p className="text-sm text-slate-600 italic leading-relaxed sm:ml-4 sm:pl-4 sm:border-l sm:border-slate-200">
              {sermon.objective}
            </p>
          )}
        </div>

        {/* Outline */}
        {sermon.outline && (
          <div className="bg-blue-50 border border-blue-100 rounded-xl px-6 py-5 mb-8">
            <h2 className="text-xs font-semibold text-blue-500 uppercase tracking-wide mb-3">Bosquejo</h2>
            <ul className="space-y-2">
              {sermon.outline.split('\n').filter(Boolean).map((line, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                  <span className="text-blue-400 mt-0.5 font-bold">›</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Sermon body */}
        <article className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
          {sections.length > 0 ? (
            sections.map((section, i) => (
              <SermonSection
                key={i}
                section={section}
                isLast={i === sections.length - 1}
              />
            ))
          ) : sermon.full_text ? (
            <div className="px-8 py-8">
              {sermon.full_text.split('\n\n').map((para, i) => (
                <p key={i} className="text-slate-700 leading-relaxed text-base mb-4 last:mb-0">
                  {para}
                </p>
              ))}
            </div>
          ) : null}
        </article>

        {/* Nav footer */}
        <div className="mt-8 text-center">
          <Link
            to="/sermones"
            className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Ver todos los sermones
          </Link>
        </div>
      </div>
    </div>
  );
};

// Parsea secciones **TÍTULO**\nCuerpo del texto
const parseSections = (fullText) => {
  if (!fullText) return [];
  const sections = [];
  const regex = /\*\*([^*]+)\*\*\n([\s\S]*?)(?=\n\n\*\*|$)/g;
  let match;
  while ((match = regex.exec(fullText)) !== null) {
    sections.push({ heading: match[1].trim(), body: match[2].trim() });
  }
  if (sections.length === 0 && fullText.trim()) {
    sections.push({ heading: '', body: fullText.trim() });
  }
  return sections;
};

const SECTION_STYLES = {
  'INTRODUCCIÓN': 'bg-slate-50',
  'CONCLUSIÓN':   'bg-amber-50',
};

const SermonSection = ({ section, isLast }) => {
  const bgStyle    = SECTION_STYLES[section.heading] || 'bg-white';
  const isConclusion = section.heading === 'CONCLUSIÓN';
  const paragraphs = section.body.split('\n\n').filter(Boolean);

  return (
    <div className={`px-8 py-8 ${bgStyle} ${!isLast ? 'border-b border-slate-100' : ''}`}>
      {section.heading && (
        <h2
          className={`font-heading font-bold text-base mb-5 ${
            isConclusion ? 'text-amber-700' : 'text-blue-700'
          }`}
        >
          {section.heading}
        </h2>
      )}
      <div className="space-y-4">
        {paragraphs.map((para, i) => (
          <p key={i} className="text-slate-700 leading-relaxed text-base">
            {para}
          </p>
        ))}
      </div>
    </div>
  );
};
