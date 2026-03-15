import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/skeleton';
import { 
  FolderOpen, 
  FileText, 
  Download, 
  Users, 
  Baby, 
  GraduationCap,
  Filter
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
  { value: 'curriculo', label: 'Currículos' },
  { value: 'leccion', label: 'Lecciones' },
  { value: 'manualidad', label: 'Manualidades' },
  { value: 'juego', label: 'Juegos' },
  { value: 'dinamica', label: 'Dinámicas' },
];

const ageOptions = [
  { value: 'all', label: 'Todas las edades' },
  { value: 'ninos', label: 'Niños', icon: Baby },
  { value: 'jovenes', label: 'Jóvenes', icon: GraduationCap },
  { value: 'adultos', label: 'Adultos', icon: Users },
  { value: 'todos', label: 'Todas las edades', icon: Users },
];

const fileTypeIcons = {
  pdf: '📄',
  mp3: '🎵',
  mp4: '🎬',
  doc: '📝',
};

export const Resources = () => {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [ageFilter, setAgeFilter] = useState('all');

  useEffect(() => {
    const fetchResources = async () => {
      setLoading(true);
      try {
        let params = new URLSearchParams();
        if (categoryFilter !== 'all') params.append('category', categoryFilter);
        if (ageFilter !== 'all') params.append('age_group', ageFilter);
        
        const response = await axios.get(`${API_URL}/api/resources?${params.toString()}`);
        setResources(response.data);
      } catch (error) {
        console.error('Error fetching resources:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchResources();
  }, [categoryFilter, ageFilter]);

  return (
    <div className="min-h-screen bg-slate-50 py-8" data-testid="resources-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-2 mb-4">
            <FolderOpen className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            Recursos para Ministerios
          </h1>
          <p className="text-slate-600 max-w-2xl mx-auto">
            Material estructurado para escuela dominical, ministerio de niños, jóvenes y adultos.
            Currículos, lecciones, dinámicas y más.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-500" />
            <span className="text-sm text-slate-600">Filtrar por:</span>
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[200px]" data-testid="category-select">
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
          <Select value={ageFilter} onValueChange={setAgeFilter}>
            <SelectTrigger className="w-[200px]" data-testid="age-select">
              <SelectValue placeholder="Grupo de edad" />
            </SelectTrigger>
            <SelectContent>
              {ageOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Resources Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="aspect-video w-full" />
                <CardContent className="p-5">
                  <Skeleton className="h-4 w-20 mb-3" />
                  <Skeleton className="h-6 w-full mb-2" />
                  <Skeleton className="h-4 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : resources.length === 0 ? (
          <div className="text-center py-16">
            <FolderOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-700 mb-2">No hay recursos</h3>
            <p className="text-slate-500">No se encontraron recursos con estos filtros.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {resources.map((resource) => (
              <Card key={resource.resource_id} className="card-hover overflow-hidden border-0 shadow-md" data-testid={`resource-${resource.resource_id}`}>
                {resource.thumbnail_url && (
                  <div className="aspect-video overflow-hidden bg-slate-100">
                    <img 
                      src={resource.thumbnail_url} 
                      alt={resource.title}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                )}
                <CardContent className="p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-lg">{fileTypeIcons[resource.file_type] || '📁'}</span>
                    <span className="text-xs font-medium text-slate-500 uppercase">{resource.file_type}</span>
                    <span className="ml-auto text-xs px-2 py-1 rounded-full bg-green-100 text-green-700">
                      {resource.age_group}
                    </span>
                  </div>
                  <h3 className="font-heading font-semibold text-slate-900 line-clamp-2 mb-2">
                    {resource.title}
                  </h3>
                  <p className="text-slate-600 text-sm line-clamp-2 mb-4">{resource.description}</p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full"
                    onClick={() => resource.file_url && window.open(resource.file_url, '_blank')}
                    data-testid={`download-${resource.resource_id}`}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Descargar
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
