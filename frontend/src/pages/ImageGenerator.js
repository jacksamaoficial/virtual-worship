import React, { useState, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  Image,
  Download,
  Share2,
  Instagram,
  Smartphone,
  Square
} from 'lucide-react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const backgroundOptions = [
  { value: '#2563EB', label: 'Azul', class: 'bg-blue-600' },
  { value: '#7C3AED', label: 'Púrpura', class: 'bg-purple-600' },
  { value: '#059669', label: 'Verde', class: 'bg-emerald-600' },
  { value: '#DC2626', label: 'Rojo', class: 'bg-red-600' },
  { value: '#F59E0B', label: 'Ámbar', class: 'bg-amber-500' },
  { value: '#1F2937', label: 'Oscuro', class: 'bg-gray-800' },
  { value: 'gradient-blue', label: 'Gradiente Azul', class: 'bg-gradient-to-br from-blue-500 to-indigo-600' },
  { value: 'gradient-sunset', label: 'Gradiente Atardecer', class: 'bg-gradient-to-br from-orange-400 to-pink-500' },
  { value: 'gradient-nature', label: 'Gradiente Naturaleza', class: 'bg-gradient-to-br from-green-400 to-teal-500' },
];

const fontOptions = [
  { value: 'serif', label: 'Playfair (Serif)', class: 'font-verse' },
  { value: 'sans', label: 'Manrope (Sans)', class: 'font-heading' },
  { value: 'body', label: 'Inter (Clean)', class: 'font-body' },
];

export const ImageGenerator = () => {
  const { user } = useAuth();
  const canvasRef = useRef(null);
  const [verseText, setVerseText] = useState('');
  const [verseReference, setVerseReference] = useState('');
  const [backgroundColor, setBackgroundColor] = useState('#2563EB');
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [fontStyle, setFontStyle] = useState('serif');
  const [formatType, setFormatType] = useState('post'); // 'post' or 'story'
  const [saving, setSaving] = useState(false);

  const getBackgroundStyle = () => {
    const option = backgroundOptions.find(o => o.value === backgroundColor);
    if (backgroundColor.startsWith('gradient-')) {
      return option?.class || '';
    }
    return '';
  };

  const getBackgroundColor = () => {
    if (backgroundColor.startsWith('gradient-')) {
      return 'transparent';
    }
    return backgroundColor;
  };

  const getFontClass = () => {
    const option = fontOptions.find(o => o.value === fontStyle);
    return option?.class || 'font-verse';
  };

  const downloadImage = () => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    // Set dimensions based on format
    const width = formatType === 'story' ? 1080 : 1080;
    const height = formatType === 'story' ? 1920 : 1080;
    
    canvas.width = width;
    canvas.height = height;

    // Draw background
    if (backgroundColor.startsWith('gradient-')) {
      const gradient = ctx.createLinearGradient(0, 0, width, height);
      if (backgroundColor === 'gradient-blue') {
        gradient.addColorStop(0, '#3B82F6');
        gradient.addColorStop(1, '#4F46E5');
      } else if (backgroundColor === 'gradient-sunset') {
        gradient.addColorStop(0, '#FB923C');
        gradient.addColorStop(1, '#EC4899');
      } else if (backgroundColor === 'gradient-nature') {
        gradient.addColorStop(0, '#4ADE80');
        gradient.addColorStop(1, '#14B8A6');
      }
      ctx.fillStyle = gradient;
    } else {
      ctx.fillStyle = backgroundColor;
    }
    ctx.fillRect(0, 0, width, height);

    // Add text
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Verse text
    const fontSize = formatType === 'story' ? 60 : 48;
    ctx.font = `italic ${fontSize}px ${fontStyle === 'serif' ? 'Georgia, serif' : fontStyle === 'sans' ? 'Arial, sans-serif' : 'Helvetica, sans-serif'}`;
    
    // Word wrap
    const maxWidth = width * 0.8;
    const words = verseText.split(' ');
    let lines = [];
    let currentLine = '';

    words.forEach(word => {
      const testLine = currentLine + word + ' ';
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && currentLine !== '') {
        lines.push(currentLine.trim());
        currentLine = word + ' ';
      } else {
        currentLine = testLine;
      }
    });
    lines.push(currentLine.trim());

    // Draw verse text
    const lineHeight = fontSize * 1.4;
    const totalTextHeight = lines.length * lineHeight;
    let startY = (height - totalTextHeight) / 2 - 40;

    lines.forEach((line, index) => {
      ctx.fillText(`"${index === 0 ? '' : ''}${line}${index === lines.length - 1 ? '"' : ''}`, width / 2, startY + (index * lineHeight));
    });

    // Draw reference
    ctx.font = `bold ${fontSize * 0.6}px ${fontStyle === 'serif' ? 'Georgia, serif' : 'Arial, sans-serif'}`;
    ctx.fillText(`— ${verseReference}`, width / 2, startY + totalTextHeight + 40);

    // Draw branding
    ctx.font = `16px Arial, sans-serif`;
    ctx.fillStyle = textColor + '80';
    ctx.fillText('@virtualworship', width / 2, height - 50);

    // Download
    const link = document.createElement('a');
    link.download = `versiculo-${formatType}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();

    toast.success('Imagen descargada correctamente');
  };

  const saveImage = async () => {
    if (!verseText || !verseReference) {
      toast.error('Por favor ingresa el versículo y la referencia');
      return;
    }

    setSaving(true);
    try {
      await axios.post(`${API_URL}/api/verse-images`, {
        verse_text: verseText,
        verse_reference: verseReference,
        background_color: backgroundColor,
        text_color: textColor,
        font_style: fontStyle,
        format_type: formatType
      }, { withCredentials: true });
      toast.success('Configuración guardada');
    } catch (error) {
      console.error('Error saving image:', error);
    } finally {
      setSaving(false);
    }
  };

  const shareToInstagram = () => {
    window.open('https://www.instagram.com/virtualworship/', '_blank');
    toast.info('Descarga la imagen y compártela en Instagram');
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8" data-testid="image-generator-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Image className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            Crear Imagen con Versículo
          </h1>
          <p className="text-slate-600 max-w-2xl mx-auto">
            Diseña hermosas imágenes con tus versículos favoritos para compartir en redes sociales.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Controls */}
          <Card className="border-0 shadow-lg" data-testid="image-controls">
            <CardContent className="p-6 space-y-6">
              {/* Format Selection */}
              <div>
                <Label className="text-sm font-medium text-slate-700 mb-3 block">Formato</Label>
                <div className="flex gap-4">
                  <Button
                    variant={formatType === 'post' ? 'default' : 'outline'}
                    onClick={() => setFormatType('post')}
                    className={`flex-1 ${formatType === 'post' ? 'bg-blue-600' : ''}`}
                    data-testid="format-post"
                  >
                    <Square className="w-4 h-4 mr-2" />
                    Post (1:1)
                  </Button>
                  <Button
                    variant={formatType === 'story' ? 'default' : 'outline'}
                    onClick={() => setFormatType('story')}
                    className={`flex-1 ${formatType === 'story' ? 'bg-blue-600' : ''}`}
                    data-testid="format-story"
                  >
                    <Smartphone className="w-4 h-4 mr-2" />
                    Story (9:16)
                  </Button>
                </div>
              </div>

              {/* Verse Text */}
              <div>
                <Label htmlFor="verseText" className="text-sm font-medium text-slate-700 mb-2 block">
                  Texto del Versículo
                </Label>
                <Textarea
                  id="verseText"
                  placeholder="El Señor es mi pastor, nada me faltará..."
                  value={verseText}
                  onChange={(e) => setVerseText(e.target.value)}
                  className="min-h-[100px]"
                  data-testid="verse-text-input"
                />
              </div>

              {/* Verse Reference */}
              <div>
                <Label htmlFor="verseReference" className="text-sm font-medium text-slate-700 mb-2 block">
                  Referencia Bíblica
                </Label>
                <Input
                  id="verseReference"
                  placeholder="Salmos 23:1"
                  value={verseReference}
                  onChange={(e) => setVerseReference(e.target.value)}
                  data-testid="verse-reference-input"
                />
              </div>

              {/* Background Color */}
              <div>
                <Label className="text-sm font-medium text-slate-700 mb-3 block">Color de Fondo</Label>
                <div className="grid grid-cols-3 gap-2">
                  {backgroundOptions.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setBackgroundColor(option.value)}
                      className={`h-12 rounded-lg ${option.class} border-2 transition-all ${
                        backgroundColor === option.value 
                          ? 'border-slate-900 ring-2 ring-offset-2 ring-blue-500' 
                          : 'border-transparent'
                      }`}
                      title={option.label}
                      data-testid={`bg-${option.value}`}
                    />
                  ))}
                </div>
              </div>

              {/* Font Style */}
              <div>
                <Label className="text-sm font-medium text-slate-700 mb-2 block">Estilo de Fuente</Label>
                <Select value={fontStyle} onValueChange={setFontStyle}>
                  <SelectTrigger data-testid="font-select">
                    <SelectValue placeholder="Seleccionar fuente" />
                  </SelectTrigger>
                  <SelectContent>
                    {fontOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <Button
                  onClick={downloadImage}
                  disabled={!verseText || !verseReference}
                  className="btn-primary flex-1"
                  data-testid="download-btn"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Descargar Imagen
                </Button>
                <Button
                  variant="outline"
                  onClick={shareToInstagram}
                  className="flex-1"
                  data-testid="share-instagram-btn"
                >
                  <Instagram className="w-4 h-4 mr-2" />
                  @virtualworship
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Preview */}
          <div className="flex items-center justify-center" data-testid="image-preview">
            <div 
              className={`verse-canvas-container rounded-2xl overflow-hidden shadow-2xl ${
                formatType === 'story' ? 'w-[300px]' : 'w-full max-w-[400px]'
              }`}
              style={{ 
                aspectRatio: formatType === 'story' ? '9/16' : '1/1',
              }}
            >
              <div 
                className={`w-full h-full flex flex-col items-center justify-center p-8 ${getBackgroundStyle()}`}
                style={{ 
                  backgroundColor: getBackgroundColor(),
                  color: textColor
                }}
              >
                {verseText ? (
                  <>
                    <p className={`${getFontClass()} text-lg sm:text-xl lg:text-2xl italic text-center leading-relaxed mb-4`}>
                      "{verseText}"
                    </p>
                    {verseReference && (
                      <p className="font-semibold text-sm sm:text-base">— {verseReference}</p>
                    )}
                    <p className="absolute bottom-4 text-xs opacity-60">@virtualworship</p>
                  </>
                ) : (
                  <div className="text-center opacity-50">
                    <Image className="w-12 h-12 mx-auto mb-3" />
                    <p className="text-sm">Tu versículo aparecerá aquí</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
