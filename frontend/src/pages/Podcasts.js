import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Card, CardContent } from '../components/ui/card';
import { Skeleton } from '../components/ui/skeleton';
import { Mic, Play, ExternalLink } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export const Podcasts = () => {
  const [podcasts, setPodcasts] = useState([]);
  const [featuredPodcast, setFeaturedPodcast] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [podRes, featRes] = await Promise.all([
          axios.get(`${API_URL}/api/podcasts`),
          axios.get(`${API_URL}/api/podcasts/featured`)
        ]);
        setPodcasts(podRes.data);
        setFeaturedPodcast(featRes.data);
      } catch (error) {
        console.error('Error fetching podcasts:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50" data-testid="podcasts-page">
      {/* Featured Podcast Banner */}
      {featuredPodcast && (
        <section className="featured-podcast-banner py-16" data-testid="featured-podcast-banner">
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
                <h1 className="font-heading text-3xl sm:text-4xl font-bold text-white mb-4">
                  {featuredPodcast.title}
                </h1>
                <p className="text-white/90 text-lg mb-6 max-w-xl">
                  {featuredPodcast.description}
                </p>
                <div className="flex flex-col sm:flex-row items-center gap-4 justify-center md:justify-start">
                  <a 
                    href={featuredPodcast.spotify_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-[#1DB954] hover:bg-[#1ed760] text-white font-bold px-6 py-3 rounded-full transition-colors"
                    data-testid="featured-spotify-link"
                  >
                    <Play className="w-5 h-5" />
                    Escuchar en Spotify
                  </a>
                  {featuredPodcast.apple_url && (
                    <a 
                      href={featuredPodcast.apple_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white font-medium px-6 py-3 rounded-full transition-colors"
                    >
                      <ExternalLink className="w-5 h-5" />
                      Apple Podcasts
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Spotify Embed */}
      <section className="py-12 bg-slate-900">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="font-heading text-2xl font-bold text-white text-center mb-8">
            Escucha Ahora
          </h2>
          <div className="spotify-embed">
            <iframe 
              src="https://open.spotify.com/embed/show/1nPPZy6d5jZMyQFwhp2Lum?utm_source=generator&theme=0" 
              width="100%" 
              height="352" 
              frameBorder="0" 
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" 
              loading="lazy"
              title="Audio Biblia Dramatizada Spotify Player"
              data-testid="spotify-embed"
            ></iframe>
          </div>
        </div>
      </section>

      {/* Other Podcasts */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-slate-900 text-center mb-10">
            Más Podcasts
          </h2>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="overflow-hidden">
                  <div className="flex gap-4 p-4">
                    <Skeleton className="w-24 h-24 rounded-xl" />
                    <div className="flex-1">
                      <Skeleton className="h-5 w-3/4 mb-2" />
                      <Skeleton className="h-4 w-1/2 mb-2" />
                      <Skeleton className="h-4 w-full" />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : podcasts.length === 0 ? (
            <div className="text-center py-16">
              <Mic className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-700 mb-2">No hay podcasts</h3>
              <p className="text-slate-500">Pronto tendremos más contenido.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {podcasts.filter(p => !p.is_featured).map((podcast) => (
                <Card key={podcast.podcast_id} className="card-hover overflow-hidden border-0 shadow-md" data-testid={`podcast-${podcast.podcast_id}`}>
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      {podcast.image_url ? (
                        <img 
                          src={podcast.image_url} 
                          alt={podcast.title}
                          className="w-24 h-24 rounded-xl object-cover"
                        />
                      ) : (
                        <div className="w-24 h-24 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                          <Mic className="w-10 h-10 text-white" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-heading font-semibold text-slate-900 line-clamp-1 mb-1">
                          {podcast.title}
                        </h3>
                        <p className="text-slate-500 text-sm mb-2">{podcast.host}</p>
                        <p className="text-slate-600 text-sm line-clamp-2">{podcast.description}</p>
                        {podcast.spotify_url && (
                          <a 
                            href={podcast.spotify_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#1DB954] text-sm font-medium mt-2 hover:underline"
                          >
                            <Play className="w-4 h-4" />
                            Escuchar
                          </a>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
