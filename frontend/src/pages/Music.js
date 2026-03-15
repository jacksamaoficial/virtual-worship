import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/skeleton';
import { 
  Music, 
  ArrowLeft,
  PlayCircle,
  ChevronUp,
  ChevronDown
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
  { value: 'cifrado', label: 'Cifrados' },
  { value: 'partitura', label: 'Partituras' },
  { value: 'tutorial', label: 'Tutoriales' },
  { value: 'pista', label: 'Pistas' },
];

const keySignatures = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const MusicPage = () => {
  const [music, setMusic] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');

  useEffect(() => {
    const fetchMusic = async () => {
      setLoading(true);
      try {
        const params = categoryFilter !== 'all' ? `?category=${categoryFilter}` : '';
        const response = await axios.get(`${API_URL}/api/music${params}`);
        setMusic(response.data);
      } catch (error) {
        console.error('Error fetching music:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchMusic();
  }, [categoryFilter]);

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'cifrado': return '🎸';
      case 'partitura': return '🎼';
      case 'tutorial': return '📹';
      case 'pista': return '🎧';
      default: return '🎵';
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 py-8" data-testid="music-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Music className="w-8 h-8 text-pink-500" />
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold text-white mb-3">
            Música y Alabanza
          </h1>
          <p className="text-slate-400 max-w-2xl mx-auto">
            Cifrados, partituras, tutoriales y pistas para tu ministerio de alabanza.
          </p>
        </div>

        {/* Filter */}
        <div className="flex justify-center mb-10">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[200px] bg-slate-800 border-slate-700 text-white" data-testid="music-category-select">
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
        </div>

        {/* Music Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="bg-slate-800 border-slate-700">
                <CardContent className="p-5">
                  <Skeleton className="h-6 w-3/4 mb-3 bg-slate-700" />
                  <Skeleton className="h-4 w-1/2 mb-2 bg-slate-700" />
                  <Skeleton className="h-4 w-full bg-slate-700" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : music.length === 0 ? (
          <div className="text-center py-16">
            <Music className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-400 mb-2">No hay recursos musicales</h3>
            <p className="text-slate-500">No se encontraron recursos con estos filtros.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {music.map((item) => (
              <Link key={item.music_id} to={`/musica/${item.music_id}`}>
                <Card className="card-hover bg-slate-800 border-slate-700 hover:border-pink-500/50" data-testid={`music-${item.music_id}`}>
                  <CardContent className="p-5">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">{getCategoryIcon(item.category)}</span>
                      <div className="flex-1">
                        <h3 className="font-heading font-semibold text-white mb-1">
                          {item.title}
                        </h3>
                        <p className="text-slate-400 text-sm mb-3">{item.artist}</p>
                        <div className="flex items-center gap-2">
                          <span className="text-xs px-2 py-1 rounded-full bg-pink-500/20 text-pink-400">
                            {item.category}
                          </span>
                          {item.key_signature && (
                            <span className="text-xs px-2 py-1 rounded-full bg-blue-500/20 text-blue-400">
                              Tono: {item.key_signature}
                            </span>
                          )}
                          {item.tempo && (
                            <span className="text-xs px-2 py-1 rounded-full bg-green-500/20 text-green-400">
                              {item.tempo} BPM
                            </span>
                          )}
                        </div>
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

export const MusicDetail = () => {
  const { musicId } = useParams();
  const [music, setMusic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [transpose, setTranspose] = useState(0);

  useEffect(() => {
    const fetchMusic = async () => {
      try {
        const response = await axios.get(`${API_URL}/api/music/${musicId}`);
        setMusic(response.data);
      } catch (error) {
        console.error('Error fetching music:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchMusic();
  }, [musicId]);

  const transposeChord = (chord, semitones) => {
    const chords = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const root = chord.match(/^[A-G]#?/)?.[0];
    if (!root) return chord;
    const rootIndex = chords.indexOf(root);
    if (rootIndex === -1) return chord;
    const newIndex = (rootIndex + semitones + 12) % 12;
    return chord.replace(root, chords[newIndex]);
  };

  const transposeContent = (content, semitones) => {
    if (!content || semitones === 0) return content;
    return content.replace(/\b([A-G]#?m?(?:aj)?(?:7|9|11|13)?(?:sus[24])?(?:add[0-9]+)?(?:\/[A-G]#?)?)\b/g, (match) => {
      return transposeChord(match, semitones);
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 py-8">
        <div className="max-w-3xl mx-auto px-4">
          <Skeleton className="h-8 w-32 mb-6 bg-slate-700" />
          <Skeleton className="h-10 w-full mb-4 bg-slate-700" />
          <Skeleton className="h-64 w-full bg-slate-700" />
        </div>
      </div>
    );
  }

  if (!music) {
    return (
      <div className="min-h-screen bg-slate-900 py-16 text-center">
        <h2 className="text-2xl font-bold text-white mb-4">Recurso no encontrado</h2>
        <Link to="/musica">
          <Button variant="outline" className="border-slate-600 text-white hover:bg-slate-800">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Volver a Música
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 py-8" data-testid="music-detail">
      <div className="max-w-3xl mx-auto px-4">
        <Link to="/musica" className="inline-flex items-center text-pink-400 hover:text-pink-300 mb-6">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Volver a Música
        </Link>

        <div className="flex items-center gap-2 mb-4">
          <span className="px-3 py-1 rounded-full bg-pink-500/20 text-pink-400 font-medium text-sm">
            {music.category}
          </span>
          {music.key_signature && (
            <span className="px-3 py-1 rounded-full bg-blue-500/20 text-blue-400 text-sm">
              Tono: {keySignatures[(keySignatures.indexOf(music.key_signature) + transpose + 12) % 12]}
            </span>
          )}
        </div>

        <h1 className="font-heading text-3xl sm:text-4xl font-bold text-white mb-2">
          {music.title}
        </h1>
        <p className="text-slate-400 text-lg mb-6">{music.artist}</p>

        {/* Transpose Controls */}
        {music.content && music.category === 'cifrado' && (
          <div className="flex items-center gap-4 mb-6 p-4 bg-slate-800 rounded-xl">
            <span className="text-slate-400 text-sm">Transportar:</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setTranspose(transpose - 1)}
              className="border-slate-600 text-white hover:bg-slate-700"
              data-testid="transpose-down"
            >
              <ChevronDown className="w-4 h-4" />
            </Button>
            <span className="text-white font-mono w-8 text-center">{transpose > 0 ? `+${transpose}` : transpose}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setTranspose(transpose + 1)}
              className="border-slate-600 text-white hover:bg-slate-700"
              data-testid="transpose-up"
            >
              <ChevronUp className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setTranspose(0)}
              className="text-slate-400 hover:text-white"
            >
              Reset
            </Button>
          </div>
        )}

        {/* Chord Sheet */}
        {music.content && (
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-6">
              <pre className="chord-sheet text-slate-300 text-sm overflow-x-auto">
                {transposeContent(music.content, transpose)}
              </pre>
            </CardContent>
          </Card>
        )}

        {/* Audio/Video Link */}
        {music.file_url && (
          <div className="mt-6">
            <Button 
              onClick={() => window.open(music.file_url, '_blank')}
              className="bg-pink-600 hover:bg-pink-700 text-white"
            >
              <PlayCircle className="w-5 h-5 mr-2" />
              {music.category === 'pista' ? 'Escuchar Pista' : 'Ver Tutorial'}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
