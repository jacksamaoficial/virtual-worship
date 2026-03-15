# Virtual Worship - PRD (Product Requirements Document)

## Problema Original
Crear una web llamada "Virtual Worship" que combine las características de 10 sitios web cristianos populares en una sola plataforma integral:
1. Coalición por el Evangelio (TGC Español) - Artículos serios, predicaciones y teología
2. Lifeway Recursos - Material estructural para Ministerios
3. ParaLíderes - Contenido para jóvenes y redes sociales
4. Proyecto Biblia - Estudios bíblicos y videos
5. Trueway Kids - Escuela dominical y ministerio de niños
6. Secuencias - Música y alabanza (cifrados, partituras)
7. Ministerio Ligonier - Estudios bíblicos profundos
8. GotQuestions en Español - Respuestas a preguntas bíblicas
9. Central de Sermones - Predicaciones y bosquejos
10. CVCLAVOZ - Contenido para redes sociales

### Características Adicionales Solicitadas
- Banner especial para Podcast Audio Biblia Dramatizada (Spotify)
- Link a Instagram @virtualworship
- Generador de imágenes con versículos (formato Stories y Post 1:1)
- IA para preguntas y respuestas bíblicas

---

## Arquitectura

### Stack Tecnológico
- **Frontend**: React 19 + TailwindCSS + Shadcn/UI
- **Backend**: FastAPI + Motor (MongoDB async)
- **Base de Datos**: MongoDB
- **IA**: GPT-5.2 via emergentintegrations
- **Autenticación**: JWT + Google OAuth (Emergent-managed)

### Estructura de Carpetas
```
/app/
├── backend/
│   ├── server.py          # FastAPI con todos los endpoints
│   ├── .env               # Variables de entorno
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/    # Componentes reutilizables
│   │   ├── contexts/      # AuthContext
│   │   ├── pages/         # Páginas de la app
│   │   └── App.js         # Router principal
│   └── .env
└── memory/
    └── PRD.md
```

---

## User Personas

1. **Pastores y Líderes de Iglesia**
   - Necesitan sermones, bosquejos, artículos teológicos
   - Buscan recursos para preparar enseñanzas

2. **Maestros de Escuela Dominical**
   - Necesitan currículos y lecciones por edades
   - Buscan material descargable (PDF, manualidades)

3. **Músicos de Alabanza**
   - Necesitan cifrados y partituras
   - Buscan tutoriales y pistas de canciones

4. **Jóvenes y Adolescentes**
   - Contenido fresco y para redes sociales
   - Respuestas a preguntas de fe

5. **Familias Cristianas**
   - Devocionales diarios
   - Recursos para niños

---

## Requisitos Core (Implementados)

### ✅ Implementado en MVP
1. **Homepage**
   - Hero con imagen de adoración
   - Quick links a todas las secciones
   - Banner destacado del Podcast Audio Biblia Dramatizada
   - Devocional del día
   - Artículos recientes
   - Teaser de IA Q&A

2. **Blog/Artículos**
   - Filtros por categoría (teología, familia, jóvenes, niños, liderazgo, apologética)
   - Vista de lista y detalle
   - Autor y tiempo de lectura

3. **Recursos para Ministerios**
   - Filtros por categoría y grupo de edad
   - Tipos: currículos, lecciones, manualidades, juegos, dinámicas
   - Descarga de archivos

4. **Sermones y Bosquejos**
   - Filtros por categoría y libro de la Biblia
   - Vista de lista y detalle con bosquejo

5. **Música y Alabanza**
   - Tema oscuro para músicos
   - Cifrados con transposición de tonalidad
   - Categorías: cifrados, partituras, tutoriales, pistas

6. **Podcasts**
   - Banner destacado Audio Biblia Dramatizada
   - Embed de Spotify funcional
   - Link directo a Spotify

7. **Devocionales**
   - Devocional del día
   - Navegación anterior/siguiente
   - Versículo destacado con referencia

8. **Preguntas Bíblicas con IA**
   - Chat conversacional
   - Integración GPT-5.2
   - Preguntas sugeridas
   - Historial de preguntas (autenticados)

9. **Generador de Imágenes con Versículos**
   - Formatos: Post (1:1) y Story (9:16)
   - Selector de colores y gradientes
   - Selector de fuentes
   - Preview en tiempo real
   - Descarga de imagen PNG
   - Branding @virtualworship

10. **Autenticación**
    - Google OAuth via Emergent Auth
    - Dashboard de usuario
    - Historial de imágenes y preguntas

11. **Footer**
    - Link a Instagram @virtualworship
    - Links a todas las secciones

---

## Backlog (P0/P1/P2)

### P0 - Crítico (Next Sprint)
- [ ] Agregar más contenido de seed (artículos, sermones, recursos)
- [ ] Mejorar SEO con meta tags dinámicos
- [ ] Implementar búsqueda global

### P1 - Importante
- [ ] Videos integrados (YouTube embeds para estudios bíblicos)
- [ ] Sistema de favoritos/guardados
- [ ] Notificaciones de nuevo contenido
- [ ] Comentarios en artículos
- [ ] Compartir en redes sociales

### P2 - Nice to Have
- [ ] App móvil (PWA)
- [ ] Modo offline para devocionales
- [ ] Calendario de lectura bíblica
- [ ] Comunidad/foro de discusión
- [ ] Newsletter automático

---

## Historial de Implementación

### 15 Marzo 2026 - MVP Completado
- ✅ Backend FastAPI con 15+ endpoints
- ✅ Frontend React con 10 páginas
- ✅ Integración GPT-5.2 para Q&A bíblico
- ✅ Google OAuth (Emergent-managed)
- ✅ Generador de imágenes con versículos
- ✅ Banner Podcast Audio Biblia Dramatizada
- ✅ Tema "Luminous Azure" implementado
- ✅ Testing: 100% backend, 95% frontend

---

## URLs y Links Importantes
- **Spotify Podcast**: https://open.spotify.com/show/1nPPZy6d5jZMyQFwhp2Lum
- **Instagram**: https://www.instagram.com/virtualworship/
- **Frontend URL**: https://ministerio-integral.preview.emergentagent.com
