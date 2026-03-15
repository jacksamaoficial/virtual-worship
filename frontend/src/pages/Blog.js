import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/skeleton';
import { BookOpen, Clock, ArrowLeft, User } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const categories = [
  { id: 'all', name: 'Todos', color: 'bg-slate-500' },
  { id: 'teologia', name: 'Teología', color: 'bg-purple-500' },
  { id: 'familia', name: 'Familia', color: 'bg-pink-500' },
  { id: 'jovenes', name: 'Jóvenes', color: 'bg-blue-500' },
  { id: 'ninos', name: 'Niños', color: 'bg-green-500' },
  { id: 'liderazgo', name: 'Liderazgo', color: 'bg-amber-500' },
  { id: 'apologetica', name: 'Apologética', color: 'bg-red-500' },
];

export const Blog = () => {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    const fetchArticles = async () => {
      setLoading(true);
      try {
        const params = selectedCategory !== 'all' ? `?category=${selectedCategory}` : '';
        const response = await axios.get(`${API_URL}/api/articles${params}`);
        setArticles(response.data);
      } catch (error) {
        console.error('Error fetching articles:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchArticles();
  }, [selectedCategory]);

  return (
    <div className="min-h-screen bg-slate-50 py-8" data-testid="blog-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-2 mb-4">
            <BookOpen className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            Blog y Artículos
          </h1>
          <p className="text-slate-600 max-w-2xl mx-auto">
            Artículos sobre teología, vida cristiana, familia y más, escritos por pastores y líderes.
          </p>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          {categories.map((cat) => (
            <Button
              key={cat.id}
              variant={selectedCategory === cat.id ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory(cat.id)}
              className={`rounded-full ${selectedCategory === cat.id ? 'bg-blue-600' : ''}`}
              data-testid={`category-filter-${cat.id}`}
            >
              {cat.name}
            </Button>
          ))}
        </div>

        {/* Articles Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="aspect-video w-full" />
                <CardContent className="p-5">
                  <Skeleton className="h-4 w-20 mb-3" />
                  <Skeleton className="h-6 w-full mb-2" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4 mt-2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : articles.length === 0 ? (
          <div className="text-center py-16">
            <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-700 mb-2">No hay artículos</h3>
            <p className="text-slate-500">Aún no hay artículos en esta categoría.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.map((article) => (
              <Link key={article.article_id} to={`/blog/${article.article_id}`}>
                <Card className="card-hover h-full overflow-hidden border-0 shadow-md" data-testid={`article-${article.article_id}`}>
                  {article.image_url && (
                    <div className="aspect-video overflow-hidden">
                      <img 
                        src={article.image_url} 
                        alt={article.title}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                  )}
                  <CardContent className="p-5">
                    <span className={`inline-block px-2 py-1 rounded text-xs font-medium badge-${article.category} mb-3`}>
                      {article.category}
                    </span>
                    <h3 className="font-heading font-semibold text-slate-900 text-lg line-clamp-2 mb-2">
                      {article.title}
                    </h3>
                    <p className="text-slate-600 text-sm line-clamp-3 mb-4">{article.excerpt}</p>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <div className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        <span>{article.author}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{article.reading_time} min</span>
                      </div>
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

export const ArticleDetail = () => {
  const { articleId } = useParams();
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchArticle = async () => {
      try {
        const response = await axios.get(`${API_URL}/api/articles/${articleId}`);
        setArticle(response.data);
      } catch (error) {
        console.error('Error fetching article:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchArticle();
  }, [articleId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white py-8">
        <div className="max-w-3xl mx-auto px-4">
          <Skeleton className="h-8 w-32 mb-6" />
          <Skeleton className="h-12 w-full mb-4" />
          <Skeleton className="h-6 w-48 mb-8" />
          <Skeleton className="aspect-video w-full mb-8" />
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="min-h-screen bg-white py-16 text-center">
        <h2 className="text-2xl font-bold text-slate-900 mb-4">Artículo no encontrado</h2>
        <Link to="/blog">
          <Button variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Volver al Blog
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white py-8" data-testid="article-detail">
      <article className="max-w-3xl mx-auto px-4">
        <Link to="/blog" className="inline-flex items-center text-blue-600 hover:text-blue-700 mb-6">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Volver al Blog
        </Link>

        <span className={`inline-block px-3 py-1 rounded text-sm font-medium badge-${article.category} mb-4`}>
          {article.category}
        </span>

        <h1 className="font-heading text-3xl sm:text-4xl font-bold text-slate-900 mb-4">
          {article.title}
        </h1>

        <div className="flex items-center gap-4 text-slate-600 mb-8">
          <div className="flex items-center gap-2">
            {article.author_avatar ? (
              <img src={article.author_avatar} alt={article.author} className="w-10 h-10 rounded-full" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                <User className="w-5 h-5 text-blue-600" />
              </div>
            )}
            <span className="font-medium">{article.author}</span>
          </div>
          <span>•</span>
          <div className="flex items-center gap-1">
            <Clock className="w-4 h-4" />
            <span>{article.reading_time} min lectura</span>
          </div>
        </div>

        {article.image_url && (
          <img 
            src={article.image_url} 
            alt={article.title}
            className="w-full rounded-2xl mb-8"
          />
        )}

        <div className="prose prose-lg max-w-none">
          <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">{article.content}</p>
        </div>
      </article>
    </div>
  );
};
