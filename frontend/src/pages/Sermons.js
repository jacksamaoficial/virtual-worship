import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/skeleton';
import { 
  FileText, 
  BookOpen, 
  ArrowLeft,
  User,
  ChevronRight
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const categoryOptions = [
  { value: 'all', label: 'Todas las categorías' },
  { value: 'fe', label: 'Fe' },
  { value: 'familia', label: 'Familia' },
  { value: 'jovenes', label: 'Jóvenes' },
  { value: 'evangelismo', label: 'Evangelismo' },
  { value: 'discipulado', label: 'Discipulado' },
];

const bibleBooks = [
  'Génesis', 'Éxodo', 'Levítico', 'Números', 'Deuteronomio',
  'Mateo', 'Marcos', 'Lucas', 'Juan', 'Hechos',
  'Romanos', '1 Corintios', '2 Corintios', 'Gálatas', 'Efesios',
  'Filipenses', 'Colosenses', 'Apocalipsis'
];

export const Sermons = () => {
  const [sermons, setSermons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [bookFilter, setBookFilter] = useState('all');

  useEffect(() => {
    const fetchSermons = async () => {
      setLoading(true);
      try {
        let params = new URLSearchParams();
        if (categoryFilter !== 'all') params.append('category', categoryFilter);
        if (bookFilter !== 'all') params.append('bible_book', bookFilter);
        
        const response = await axios.get(`${API_URL}/api/sermons?${params.toString()}`);
        setSermons(response.data);
      } catch (error) {
        console.error('Error fetching sermons:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchSermons();
  }, [categoryFilter, bookFilter]);

  return (
    <div className="min-h-screen bg-slate-50 py-8" data-testid="sermons-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-2 mb-4">
            <FileText className="w-8 h-8 text-amber-600" />
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            Central de Sermones
          </h1>
          <p className="text-slate-600 max-w-2xl mx-auto">
            Bosquejos y predicaciones ordenadas por temas y libros de la Biblia.
            Inspiración para tu próximo mensaje.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[200px]" data-testid="sermon-category-select">
              <SelectValue placeholder="Categoría" />
            </SelectTrigger>
            <SelectContent>
              {categoryOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={bookFilter} onValueChange={setBookFilter}>
            <SelectTrigger className="w-[200px]" data-testid="sermon-book-select">
              <SelectValue placeholder="Libro de la Biblia" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los libros</SelectItem>
              {bibleBooks.map((book) => (
                <SelectItem key={book} value={book}>
                  {book}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Sermons List */}
        {loading ? (
          <div className="max-w-3xl mx-auto space-y-4">
            {[...Array(5)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-6 w-3/4 mb-3" />
                  <Skeleton className="h-4 w-1/2 mb-2" />
                  <Skeleton className="h-4 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : sermons.length === 0 ? (
          <div className="text-center py-16">
            <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-700 mb-2">No hay sermones</h3>
            <p className="text-slate-500">No se encontraron sermones con estos filtros.</p>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-4">
            {sermons.map((sermon) => (
              <Link key={sermon.sermon_id} to={`/sermones/${sermon.sermon_id}`}>
                <Card className="card-hover border-0 shadow-md mb-4" data-testid={`sermon-${sermon.sermon_id}`}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xs px-2 py-1 rounded-full bg-amber-100 text-amber-700 font-medium">
                            {sermon.category}
                          </span>
                          {sermon.bible_book && (
                            <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700">
                              {sermon.bible_book}
                            </span>
                          )}
                        </div>
                        <h3 className="font-heading font-semibold text-lg text-slate-900 mb-1">
                          {sermon.title}
                        </h3>
                        <div className="flex items-center gap-2 text-sm text-slate-500 mb-3">
                          <User className="w-4 h-4" />
                          <span>{sermon.preacher}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-blue-600">
                          <BookOpen className="w-4 h-4" />
                          <span>{sermon.scripture_reference}</span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const SermonDetail = () => {
  const { sermonId } = useParams();
  const [sermon, setSermon] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSermon = async () => {
      try {
        const response = await axios.get(`${API_URL}/api/sermons/${sermonId}`);
        setSermon(response.data);
      } catch (error) {
        console.error('Error fetching sermon:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchSermon();
  }, [sermonId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white py-8">
        <div className="max-w-3xl mx-auto px-4">
          <Skeleton className="h-8 w-32 mb-6" />
          <Skeleton className="h-10 w-full mb-4" />
          <Skeleton className="h-6 w-48 mb-8" />
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </div>
    );
  }

  if (!sermon) {
    return (
      <div className="min-h-screen bg-white py-16 text-center">
        <h2 className="text-2xl font-bold text-slate-900 mb-4">Sermón no encontrado</h2>
        <Link to="/sermones">
          <Button variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Volver a Sermones
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white py-8" data-testid="sermon-detail">
      <article className="max-w-3xl mx-auto px-4">
        <Link to="/sermones" className="inline-flex items-center text-blue-600 hover:text-blue-700 mb-6">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Volver a Sermones
        </Link>

        <div className="flex items-center gap-2 mb-4">
          <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-700 font-medium text-sm">
            {sermon.category}
          </span>
          {sermon.bible_book && (
            <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-sm">
              {sermon.bible_book}
            </span>
          )}
        </div>

        <h1 className="font-heading text-3xl sm:text-4xl font-bold text-slate-900 mb-4">
          {sermon.title}
        </h1>

        <div className="flex items-center gap-4 text-slate-600 mb-8">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5" />
            <span className="font-medium">{sermon.preacher}</span>
          </div>
        </div>

        <Card className="verse-gradient border-0 mb-8">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-blue-600 font-semibold">
              <BookOpen className="w-5 h-5" />
              <span>{sermon.scripture_reference}</span>
            </div>
          </CardContent>
        </Card>

        <div className="mb-8">
          <h2 className="font-heading text-xl font-bold text-slate-900 mb-4">Bosquejo</h2>
          <div className="bg-slate-50 rounded-xl p-6">
            <pre className="whitespace-pre-wrap font-body text-slate-700 leading-relaxed">
              {sermon.outline}
            </pre>
          </div>
        </div>

        {sermon.full_text && (
          <div>
            <h2 className="font-heading text-xl font-bold text-slate-900 mb-4">Sermón Completo</h2>
            <div className="prose prose-lg max-w-none">
              <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">{sermon.full_text}</p>
            </div>
          </div>
        )}
      </article>
    </div>
  );
};
