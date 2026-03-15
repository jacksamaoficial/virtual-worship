import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import {
  BookOpen,
  Music,
  Mic,
  MessageCircle,
  FileText,
  Heart,
  Image,
  FolderOpen,
  ArrowRight,
  Play,
  Sparkles
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const quickLinks = [
  { name: 'Blog', description: 'Artículos y teología', href: '/blog', icon: BookOpen, color: 'bg-purple-500' },
  { name: 'Recursos', description: 'Material para ministerios', href: '/recursos', icon: FolderOpen, color: 'bg-green-500' },
  { name: 'Sermones', description: 'Bosquejos y predicaciones', href: '/sermones', icon: FileText, color: 'bg-amber-500' },
  { name: 'Música', description: 'Cifrados y partituras', href: '/musica', icon: Music, color: 'bg-pink-500' },
  { name: 'Podcasts', description: 'Audio y video', href: '/podcasts', icon: Mic, color: 'bg-blue-500' },
  { name: 'Preguntas', description: 'Respuestas bíblicas con IA', href: '/preguntas', icon: MessageCircle, color: 'bg-indigo-500' },
];

export const Home = () => {
  const [devotional, setDevotional] = useState(null);
  const [featuredPodcast, setFeaturedPodcast] = useState(null);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [devRes, podRes, artRes] = await Promise.all([
          axios.get(`${API_URL}/api/devotionals/today`).catch(() => ({ data: null })),
          axios.get(`${API_URL}/api/podcasts/featured`).catch(() => ({ data: null })),
          axios.get(`${API_URL}/api/articles?limit=3`).catch(() => ({ data: [] }))
        ]);
        setDevotional(devRes.data);
        setFeaturedPodcast(podRes.data);
        setArticles(artRes.data);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="min-h-screen" data-testid="home-page">
      {/* Hero Section */}
      <section className="relative min-h-[600px] flex items-center justify-center overflow-hidden">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1613093335399-829e30811789?w=1920&q=80)'
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900/60 via-slate-900/70 to-slate-900/90"></div>
        </div>
        
        <div className="relative z-10 max-w-4xl mx-auto px-4 text-center">
          <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white mb-6 animate-fade-in tracking-tight">
            Virtual Worship
          </h1>
          <p className="text-lg sm:text-xl text-slate-200 mb-8 max-w-2xl mx-auto leading-relaxed animate-slide-up">
            Tu plataforma integral de recursos cristianos. Artículos, sermones, música, 
            devocionales y más para equipar a la iglesia hispana.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <Link to="/preguntas">
              <Button className="btn-accent flex items-center gap-2" data-testid="hero-cta-questions">
                <Sparkles className="w-5 h-5" />
                Pregunta a la IA
              </Button>
            </Link>
            <Link to="/recursos">
              <Button variant="outline" className="bg-white/10 border-white/30 text-white hover:bg-white/20 rounded-full px-6 py-2.5" data-testid="hero-cta-resources">
                Explorar Recursos
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Access Grid */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-slate-900 text-center mb-10">
            Explora Nuestros Recursos
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {quickLinks.map((link) => (
              <Link key={link.href} to={link.href}>
                <Card className="card-hover h-full border-0 shadow-md hover:shadow-xl transition-all" data-testid={`quick-link-${link.href.replace('/', '')}`}>
                  <CardContent className="p-4 text-center">
                    <div className={`w-12 h-12 ${link.color} rounded-xl flex items-center justify-center mx-auto mb-3`}>
                      <link.icon className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="font-heading font-semibold text-slate-900 text-sm">{link.name}</h3>
                    <p className="text-xs text-slate-500 mt-1">{link.description}</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Podcast Banner - Audio Biblia Dramatizada */}
      {featuredPodcast && (
        <section className="py-16 featured-podcast-banner" data-testid="featured-podcast-section">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="w-full md:w-1/3">
                <img 
                  src={featuredPodcast.image_url || 'https://images.unsplash.com/photo-1644560286635-d8e1268af76f?w=400'}
                  alt={featuredPodcast.title}
                  className="w-full max-w-[280px] mx-auto rounded-2xl shadow-2xl"
                />
              </div>
              <div className="flex-1 text-center md:text-left">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/20 text-white text-sm font-medium mb-4">
                  <Mic className="w-4 h-4" /> Podcast Destacado
                </span>
                <h2 className="font-heading text-3xl sm:text-4xl font-bold text-white mb-4">
                  {featuredPodcast.title}
                </h2>
                <p className="text-white/90 text-lg mb-6 max-w-xl">
                  {featuredPodcast.description}
                </p>
                <a 
                  href={featuredPodcast.spotify_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-[#1DB954] hover:bg-[#1ed760] text-white font-bold px-6 py-3 rounded-full transition-colors"
                  data-testid="spotify-podcast-link"
                >
                  <Play className="w-5 h-5" />
                  Escuchar en Spotify
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Daily Devotional */}
      {devotional && (
        <section className="py-16 bg-white" data-testid="devotional-section">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-8">
              <span className="inline-flex items-center gap-1 text-amber-600 font-medium text-sm">
                <Heart className="w-4 h-4" /> Devocional del Día
              </span>
            </div>
            <Card className="verse-gradient border-0 shadow-inner overflow-hidden">
              <CardContent className="p-8 sm:p-12 text-center">
                <p className="font-verse text-2xl sm:text-3xl text-slate-800 italic leading-relaxed mb-6">
                  "{devotional.verse}"
                </p>
                <p className="text-blue-600 font-semibold mb-6">— {devotional.verse_reference}</p>
                <h3 className="font-heading text-xl font-bold text-slate-900 mb-4">{devotional.title}</h3>
                <p className="text-slate-600 leading-relaxed max-w-2xl mx-auto">{devotional.content}</p>
              </CardContent>
            </Card>
            <div className="text-center mt-6">
              <Link to="/devocional">
                <Button variant="outline" className="rounded-full" data-testid="view-devotionals-btn">
                  Ver Todos los Devocionales
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Latest Articles */}
      {articles.length > 0 && (
        <section className="py-16 bg-slate-50" data-testid="articles-section">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-10">
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-slate-900">
                Últimos Artículos
              </h2>
              <Link to="/blog">
                <Button variant="ghost" className="text-blue-600 hover:text-blue-700">
                  Ver Todos <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {articles.map((article) => (
                <Link key={article.article_id} to={`/blog/${article.article_id}`}>
                  <Card className="card-hover h-full overflow-hidden border-0 shadow-md" data-testid={`article-card-${article.article_id}`}>
                    {article.image_url && (
                      <div className="aspect-video overflow-hidden">
                        <img 
                          src={article.image_url} 
                          alt={article.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                    )}
                    <CardContent className="p-5">
                      <span className={`inline-block px-2 py-1 rounded text-xs font-medium badge-${article.category} mb-2`}>
                        {article.category}
                      </span>
                      <h3 className="font-heading font-semibold text-slate-900 line-clamp-2 mb-2">
                        {article.title}
                      </h3>
                      <p className="text-slate-600 text-sm line-clamp-2">{article.excerpt}</p>
                      <div className="flex items-center gap-2 mt-4 text-xs text-slate-500">
                        <span>{article.author}</span>
                        <span>•</span>
                        <span>{article.reading_time} min lectura</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* AI Q&A Teaser */}
      <section className="py-16 bg-gradient-to-br from-blue-600 to-indigo-700" data-testid="ai-teaser-section">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <MessageCircle className="w-8 h-8 text-white" />
          </div>
          <h2 className="font-heading text-3xl sm:text-4xl font-bold text-white mb-4">
            ¿Tienes preguntas difíciles?
          </h2>
          <p className="text-blue-100 text-lg mb-8 max-w-2xl mx-auto">
            Nuestro asistente bíblico con inteligencia artificial está listo para ayudarte 
            a encontrar respuestas fundamentadas en las Escrituras.
          </p>
          <Link to="/preguntas">
            <Button className="btn-accent text-lg px-8 py-3" data-testid="ai-teaser-cta">
              <Sparkles className="w-5 h-5 mr-2" />
              Hacer una Pregunta
            </Button>
          </Link>
        </div>
      </section>

      {/* Verse Image Creator Teaser */}
      <section className="py-16 bg-white" data-testid="image-creator-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center gap-10">
            <div className="flex-1">
              <span className="inline-flex items-center gap-1 text-blue-600 font-medium text-sm mb-4">
                <Image className="w-4 h-4" /> Nueva Herramienta
              </span>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold text-slate-900 mb-4">
                Crea Imágenes con Versículos
              </h2>
              <p className="text-slate-600 text-lg mb-6 leading-relaxed">
                Diseña hermosas imágenes con tus versículos favoritos para compartir 
                en Instagram, WhatsApp y otras redes sociales. Disponible en formato 
                Story y Post cuadrado.
              </p>
              <Link to="/crear-imagen">
                <Button className="btn-primary" data-testid="image-creator-cta">
                  Crear Mi Imagen
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
            <div className="w-full md:w-1/2 flex items-center justify-center gap-4">
              <div className="w-32 h-56 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-xl flex items-center justify-center p-4">
                <p className="font-verse text-white text-center text-sm italic">
                  "El Señor es mi pastor..."
                </p>
              </div>
              <div className="w-40 h-40 bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl shadow-xl flex items-center justify-center p-4">
                <p className="font-verse text-white text-center text-sm italic">
                  "Todo lo puedo en Cristo..."
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
