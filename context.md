# Virtual Worship — Contexto Técnico del Proyecto

## Descripción general
Plataforma integral de recursos cristianos en español. Ofrece artículos, sermones, devocionales, música (cifrados/partituras), podcasts, generador de imágenes bíblicas y un asistente de preguntas bíblicas con IA.

---

## Stack tecnológico

### Frontend
| Tecnología | Versión | Uso |
|---|---|---|
| React | 19 | Framework UI |
| React Router | 7 | Navegación SPA |
| Tailwind CSS | 3 | Estilos |
| Radix UI | varios | Componentes accesibles |
| Axios | 1.8 | Peticiones HTTP |
| **Vite** | **6** | **Bundler (reemplazó CRA+CRACO)** |
| Recharts | 3 | Gráficos (dashboard) |
| Lucide React | 0.507 | Iconos |
| React Hook Form + Zod | — | Formularios y validación |

> ⚠️ **Migración completada (2026-05-18)**: CRA + CRACO → Vite 6. Build de 8 min → 25 seg.
> Requiere **Node 20 LTS** (fnm: `fnm use 20`). Archivos de componentes renombrados a `.jsx`.

### Backend
| Tecnología | Versión | Uso |
|---|---|---|
| Python | 3.9 | Lenguaje runtime |
| FastAPI | 0.110.1 | Framework API REST |
| Uvicorn | 0.25.0 | Servidor ASGI |
| aiomysql | 0.3.2 | Driver async MySQL |
| PyMySQL | 1.1.3 | Driver sync MySQL (dependencia) |
| python-dotenv | 1.2.1 | Variables de entorno |
| httpx | 0.28 | Peticiones HTTP async (OAuth) |
| openai | 2.35 | SDK OpenAI (Bible Q&A) |
| pydantic | 2.13 | Validación de modelos |

### Base de datos
- **Motor**: MariaDB 11.8.6 (Hostinger managed)
- **Host**: `127.0.0.1:3306` (solo acceso local)
- **Base de datos**: `<db_name>`
- **Usuario**: `<db_user>`

---

## Arquitectura de producción

```
Internet (HTTPS)
      │
      ▼
LiteSpeed Web Server (OpenLiteSpeed)
  virtualworship.es — <server_ip>
      │
      ├── /* (static)    → public_html/index.html (React SPA)
      │                     public_html/static/   (JS/CSS bundles)
      │
      └── /api/*         → public_html/api-proxy.php
                                │
                                ▼
                         FastAPI (Uvicorn)
                         127.0.0.1:8000
                                │
                                ▼
                         MariaDB 127.0.0.1:3306
```

### Proxy
LiteSpeed no soporta `mod_proxy` en `.htaccess`, por lo que se usa un PHP proxy (`api-proxy.php`) que reenvía todas las peticiones `/api/*` al backend FastAPI en el puerto 8000.

---

## Servidor (Hostinger)

| Parámetro | Valor |
|---|---|
| IP | `<server_ip>` |
| SSH Puerto | `<ssh_port>` |
| Usuario SSH | `<ssh_user>` |
| OS | AlmaLinux 9 (kernel 5.14) |
| Web server | OpenLiteSpeed 6.3.x |
| Python | 3.9.25 |
| Dominio | `virtualworship.es` |

### Rutas en el servidor
```
~/virtual-worship-backend/    ← Código backend FastAPI
    server.py                 ← App principal
    requirements.txt          ← Dependencias Python
    .env                      ← Variables de entorno (NO commitear)
    start.sh                  ← Arranca uvicorn con nohup
    stop.sh                   ← Para el proceso uvicorn
    venv/                     ← Entorno virtual Python
    logs/
        uvicorn.log           ← Logs del backend
        uvicorn.pid           ← PID del proceso

~/domains/virtualworship.es/public_html/
    index.html                ← Punto de entrada React (Vite)
    assets/                   ← JS/CSS bundles generados por Vite
    api-proxy.php             ← PHP proxy → FastAPI
    .htaccess                 ← Routing SPA + proxy rules

~/virtual-worship-backend/
    watchdog.sh               ← Comprueba si uvicorn corre, reinicia si no
```

**Deploy frontend** (ejecutar localmente con Node 20):
```bash
cd frontend
fnm use 20
VITE_BACKEND_URL=https://virtualworship.es yarn build
rsync -avz --delete build/ u919042218@46.202.158.165:~/domains/virtualworship.es/public_html/ -e "ssh -p 65002"
# Luego subir api-proxy.php si no está (rsync lo borra con --delete)
```

**Nota**: `rsync --delete` elimina `api-proxy.php`. Siempre restaurarlo:
```bash
ssh -p 65002 u919042218@46.202.158.165 "cp ~/api-proxy.php ~/domains/virtualworship.es/public_html/"
```

---

## Variables de entorno del backend (`.env`)

> ⚠️ El archivo `.env` real **NO** se commitea al repositorio. Ver `.env.example` para la estructura.

```env
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=<db_user>
MYSQL_PASSWORD=<db_password>
MYSQL_DATABASE=<db_name>
CORS_ORIGINS=https://virtualworship.es
OPENAI_API_KEY=<your_openai_api_key>
```

### Variable de entorno del frontend (build time)
```env
# .env.production
VITE_BACKEND_URL=https://virtualworship.es

# .env.development.local
VITE_BACKEND_URL=http://127.0.0.1:8000
```
> Nota: el código usa `${import.meta.env.VITE_BACKEND_URL}/api/...` — la URL base NO lleva `/api`.

---

## Tablas MySQL

| Tabla | Descripción | Clave primaria |
|---|---|---|
| `users` | Usuarios autenticados via OAuth | `user_id` |
| `user_sessions` | Sesiones activas con token | `session_id` |
| `articles` | Artículos del blog | `article_id` |
| `sermons` | Bosquejos de sermones | `sermon_id` |
| `devotionals` | Devocionales diarios | `devotional_id` |
| `resources` | Recursos descargables | `resource_id` |
| `music` | Cifrados y partituras | `music_id` |
| `podcasts` | Podcasts y Audio Biblia | `podcast_id` |
| `bible_questions` | Historial del asistente bíblico | `question_id` |
| `verse_images` | Imágenes de versículos generadas | `image_id` |
| `subscribers` | Suscriptores al newsletter | `subscriber_id` |

Las tablas se crean automáticamente al arrancar el backend (evento `startup`).

---

## Repositorio GitHub

- **Org/usuario**: `jacksamaoficial`
- **Repo**: `virtual-worship` (con guión)
- **Rama activa**: `dev`
- **URL**: `https://github.com/jacksamaoficial/virtual-worship/tree/dev`

> Nota: existe también el repo vacío `virtualworship` (sin guión) — ignorar.

---

## Gestión del backend en producción

### Arrancar
```bash
bash ~/virtual-worship-backend/start.sh
```

### Parar
```bash
bash ~/virtual-worship-backend/stop.sh
```

### Ver logs en vivo
```bash
tail -f ~/virtual-worship-backend/logs/uvicorn.log
```

### Reinicio automático (watchdog — configurado en hPanel Cron Jobs)
El script `~/virtual-worship-backend/watchdog.sh` comprueba si uvicorn corre y lo reinicia si no.

Cron jobs configurados en hPanel → Advanced → Cron Jobs:
- `*/5 * * * *`  →  `/bin/bash $HOME/virtual-worship-backend/watchdog.sh`  (cada 5 min)
- `0 0 * * *`    →  `/bin/bash $HOME/virtual-worship-backend/watchdog.sh`  (backup medianoche)

### Conexión SSH al servidor
```bash
ssh -p 65002 u919042218@46.202.158.165
```

---

## Datos de contenido

### Sermones
- **Total**: 72 sermones en BD MySQL (tabla `sermons`)
- **Fuente**: `backend/sermons_seed.json`
- **Script importación**: `backend/import_sermons.py` (importa en bloques de 10)
- **Categorías temáticas**: `oracion` (26), `fe-esperanza` (17), `vida-cristiana` (10), `salvacion` (5), `adoracion` (3), `navidad` (3), `ano-nuevo` (3), `familia` (2), `liderazgo` (1)
- **Predicador**: P. Javier Montoya — Iglesia Cristiana Ministerio Verdad y Vida
- **Columnas adicionales** (ALTER TABLE aplicado): `sermon_number`, `year`, `objective`

**Re-importar sermones** (si es necesario):
```bash
ssh -p 65002 u919042218@46.202.158.165
cd ~/virtual-worship-backend
MYSQL_HOST=127.0.0.1 ./venv/bin/python3 import_sermons.py --batch-size 10
```

---

## Endpoints API principales

| Método | Endpoint | Descripción | Auth |
|---|---|---|---|
| GET | `/api/` | Health check | No |
| GET | `/api/articles` | Lista artículos (filtra por `?category=`) | No |
| GET | `/api/articles/{id}` | Artículo por ID | No |
| POST | `/api/articles` | Crear artículo | Sí |
| GET | `/api/sermons` | Lista sermones | No |
| GET | `/api/devotionals/today` | Devocional de hoy | No |
| GET | `/api/resources` | Recursos (filtra por `?category=&age_group=`) | No |
| GET | `/api/music` | Música (filtra por `?category=`) | No |
| GET | `/api/podcasts/featured` | Podcast destacado | No |
| POST | `/api/bible-qa` | Pregunta bíblica con IA | No* |
| GET | `/api/bible-qa/history` | Historial de preguntas | Sí |
| POST | `/api/verse-images` | Guardar config imagen versículo | No* |
| POST | `/api/subscribe` | Suscribirse al newsletter | No |
| GET | `/api/subscribers/count` | Conteo de suscriptores | No |
| GET | `/api/auth/session` | Procesar OAuth session | No |
| GET | `/api/auth/me` | Usuario actual | Sí |
| POST | `/api/auth/logout` | Cerrar sesión | No |
| POST | `/api/seed` | Cargar datos iniciales | No |

*Funciona sin auth pero guarda el `user_id` si hay sesión activa.

---

## Autenticación

Se usa un OAuth externo de **Emergent Agent** (`demobackend.emergentagent.com`). El flujo es:
1. Frontend redirige al proveedor OAuth
2. Proveedor retorna un `session_id`
3. Frontend llama a `GET /api/auth/session?session_id=...`
4. Backend valida con el servicio externo y crea sesión local
5. Se establece cookie `session_token` (httpOnly, secure, samesite=none)

---

## Funcionalidades

- **Blog cristiano**: Artículos por categoría (Teología, Familia, Jóvenes, Niños, Liderazgo, Apologética)
- **Sermones**: Bosquejos organizados por categoría y libro bíblico
- **Devocionales diarios**: Con versículo, reflexión y autor
- **Recursos educativos**: PDFs, lecciones, dinámicas por grupo de edad
- **Música**: Cifrados, partituras, tutoriales con tonalidad y tempo
- **Podcasts**: Lista de podcasts + Audio Biblia Dramatizada (Spotify)
- **Generador de imágenes bíblicas**: Versículo + colores + estilo para redes sociales
- **Asistente bíblico IA**: Preguntas y respuestas sobre la Biblia (requiere `OPENAI_API_KEY`)
- **Newsletter**: Suscripción/baja de devocionales diarios
- **Dashboard de usuario**: Historial de preguntas e imágenes guardadas

---

## Pendiente / Próximos pasos

- [ ] Configurar `OPENAI_API_KEY` para activar el asistente bíblico
- [ ] Configurar cron job en hPanel para reinicio automático del backend
- [ ] Configurar HTTPS/SSL (Hostinger normalmente lo gestiona automáticamente)
- [ ] Añadir más contenido real (artículos, sermones, devocionales)
- [ ] Considerar rama `main` para producción y mantener `dev` para desarrollo
