import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/skeleton';
import {
  User,
  Image,
  MessageCircle,
  Heart,
  Settings,
  LogOut,
  History
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export const Dashboard = () => {
  const { user, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate();
  const [verseImages, setVerseImages] = useState([]);
  const [qaHistory, setQaHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      
      try {
        const [imagesRes, qaRes] = await Promise.all([
          axios.get(`${API_URL}/api/verse-images/my`, { withCredentials: true }).catch(() => ({ data: [] })),
          axios.get(`${API_URL}/api/bible-qa/history?limit=5`, { withCredentials: true }).catch(() => ({ data: [] }))
        ]);
        setVerseImages(imagesRes.data);
        setQaHistory(qaRes.data);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 py-8">
        <div className="max-w-6xl mx-auto px-4">
          <Skeleton className="h-32 w-full mb-8 rounded-2xl" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Skeleton className="h-64 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8" data-testid="dashboard-page">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Profile Header */}
        <Card className="border-0 shadow-lg mb-8 overflow-hidden" data-testid="profile-card">
          <div className="h-24 bg-gradient-to-r from-blue-600 to-indigo-600"></div>
          <CardContent className="relative pt-0 pb-6 px-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 -mt-12">
              {user.picture ? (
                <img 
                  src={user.picture} 
                  alt={user.name}
                  className="w-24 h-24 rounded-full border-4 border-white shadow-lg"
                />
              ) : (
                <div className="w-24 h-24 rounded-full border-4 border-white shadow-lg bg-blue-600 flex items-center justify-center">
                  <span className="text-white text-3xl font-bold">
                    {user.name?.charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
              <div className="flex-1 text-center sm:text-left">
                <h1 className="font-heading text-2xl font-bold text-slate-900">{user.name}</h1>
                <p className="text-slate-500">{user.email}</p>
              </div>
              <Button
                variant="outline"
                onClick={handleLogout}
                className="text-red-600 border-red-200 hover:bg-red-50"
                data-testid="dashboard-logout-btn"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Cerrar Sesión
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Verse Images */}
          <Card className="border-0 shadow-md" data-testid="my-images-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Image className="w-5 h-5 text-blue-600" />
                Mis Imágenes
              </CardTitle>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => navigate('/crear-imagen')}
              >
                Crear Nueva
              </Button>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : verseImages.length === 0 ? (
                <div className="text-center py-8">
                  <Image className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500 text-sm">No has creado imágenes aún</p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-3"
                    onClick={() => navigate('/crear-imagen')}
                  >
                    Crear Primera Imagen
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {verseImages.slice(0, 5).map((img) => (
                    <div 
                      key={img.image_id}
                      className="flex items-center gap-3 p-3 rounded-lg bg-slate-50"
                    >
                      <div 
                        className="w-12 h-12 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: img.background_color }}
                      >
                        <span className="text-white text-xs">VW</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-900 text-sm truncate">
                          {img.verse_reference}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {img.verse_text.slice(0, 50)}...
                        </p>
                      </div>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        img.format_type === 'story' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {img.format_type}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Q&A History */}
          <Card className="border-0 shadow-md" data-testid="qa-history-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-indigo-600" />
                Mis Preguntas
              </CardTitle>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => navigate('/preguntas')}
              >
                Ver Todas
              </Button>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : qaHistory.length === 0 ? (
                <div className="text-center py-8">
                  <MessageCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500 text-sm">No has hecho preguntas aún</p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-3"
                    onClick={() => navigate('/preguntas')}
                  >
                    Hacer Primera Pregunta
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {qaHistory.map((qa) => (
                    <div 
                      key={qa.question_id}
                      className="p-3 rounded-lg bg-slate-50"
                    >
                      <p className="font-medium text-slate-900 text-sm line-clamp-1 mb-1">
                        {qa.question}
                      </p>
                      <p className="text-xs text-slate-500 line-clamp-2">
                        {qa.answer.slice(0, 100)}...
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8">
          <Button 
            variant="outline" 
            className="h-auto py-4 flex flex-col gap-2"
            onClick={() => navigate('/crear-imagen')}
          >
            <Image className="w-6 h-6 text-blue-600" />
            <span className="text-sm">Crear Imagen</span>
          </Button>
          <Button 
            variant="outline" 
            className="h-auto py-4 flex flex-col gap-2"
            onClick={() => navigate('/preguntas')}
          >
            <MessageCircle className="w-6 h-6 text-indigo-600" />
            <span className="text-sm">Preguntas IA</span>
          </Button>
          <Button 
            variant="outline" 
            className="h-auto py-4 flex flex-col gap-2"
            onClick={() => navigate('/devocional')}
          >
            <Heart className="w-6 h-6 text-red-500" />
            <span className="text-sm">Devocional</span>
          </Button>
          <Button 
            variant="outline" 
            className="h-auto py-4 flex flex-col gap-2"
            onClick={() => navigate('/recursos')}
          >
            <History className="w-6 h-6 text-green-600" />
            <span className="text-sm">Recursos</span>
          </Button>
        </div>
      </div>
    </div>
  );
};
