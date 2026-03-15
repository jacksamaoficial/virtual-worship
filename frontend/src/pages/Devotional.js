import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/skeleton';
import { Heart, BookOpen, ArrowLeft, ArrowRight, Calendar } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export const Devotional = () => {
  const [devotionals, setDevotionals] = useState([]);
  const [todayDevotional, setTodayDevotional] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [todayRes, listRes] = await Promise.all([
          axios.get(`${API_URL}/api/devotionals/today`),
          axios.get(`${API_URL}/api/devotionals?limit=30`)
        ]);
        setTodayDevotional(todayRes.data);
        setDevotionals(listRes.data);
      } catch (error) {
        console.error('Error fetching devotionals:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const displayedDevotional = currentIndex === 0 ? todayDevotional : devotionals[currentIndex];

  const goNext = () => {
    if (currentIndex < devotionals.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const goPrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 py-16">
        <div className="max-w-4xl mx-auto px-4">
          <Skeleton className="h-10 w-64 mx-auto mb-8" />
          <Skeleton className="h-96 w-full rounded-3xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8" data-testid="devotional-page">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Heart className="w-8 h-8 text-red-500" />
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            Devocionales
          </h1>
          <p className="text-slate-600 max-w-2xl mx-auto">
            Un tiempo de quietud y reflexión con la Palabra de Dios cada día.
          </p>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between mb-6">
          <Button
            variant="outline"
            onClick={goPrev}
            disabled={currentIndex === 0}
            className="rounded-full"
            data-testid="prev-devotional"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Anterior
          </Button>
          <div className="flex items-center gap-2 text-slate-600">
            <Calendar className="w-4 h-4" />
            <span className="text-sm font-medium">
              {currentIndex === 0 ? 'Hoy' : displayedDevotional?.date}
            </span>
          </div>
          <Button
            variant="outline"
            onClick={goNext}
            disabled={currentIndex >= devotionals.length - 1}
            className="rounded-full"
            data-testid="next-devotional"
          >
            Siguiente
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>

        {/* Devotional Card */}
        {displayedDevotional ? (
          <Card className="verse-gradient border-0 shadow-xl overflow-hidden" data-testid="devotional-card">
            <CardContent className="p-8 sm:p-12 text-center">
              {/* Verse */}
              <div className="mb-8">
                <p className="font-verse text-2xl sm:text-3xl lg:text-4xl text-slate-800 italic leading-relaxed mb-4">
                  "{displayedDevotional.verse}"
                </p>
                <div className="flex items-center justify-center gap-2 text-blue-600 font-semibold">
                  <BookOpen className="w-5 h-5" />
                  <span>{displayedDevotional.verse_reference}</span>
                </div>
              </div>

              {/* Divider */}
              <div className="w-16 h-1 bg-amber-500 mx-auto mb-8 rounded-full"></div>

              {/* Reflection */}
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-slate-900 mb-4">
                {displayedDevotional.title}
              </h2>
              <p className="text-slate-600 leading-relaxed text-lg max-w-2xl mx-auto">
                {displayedDevotional.content}
              </p>

              {/* Author */}
              <p className="text-slate-500 text-sm mt-8">
                — {displayedDevotional.author}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="text-center py-16">
            <Heart className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-700 mb-2">No hay devocional</h3>
            <p className="text-slate-500">Vuelve pronto para más contenido.</p>
          </div>
        )}

        {/* Quick Links to Other Devotionals */}
        {devotionals.length > 1 && (
          <div className="mt-12">
            <h3 className="font-heading text-lg font-semibold text-slate-900 mb-4 text-center">
              Devocionales Anteriores
            </h3>
            <div className="flex flex-wrap justify-center gap-2">
              {devotionals.slice(0, 7).map((dev, index) => (
                <Button
                  key={dev.devotional_id}
                  variant={currentIndex === index ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setCurrentIndex(index)}
                  className={`rounded-full ${currentIndex === index ? 'bg-blue-600' : ''}`}
                  data-testid={`devotional-link-${index}`}
                >
                  {index === 0 ? 'Hoy' : dev.date?.slice(-5)}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
