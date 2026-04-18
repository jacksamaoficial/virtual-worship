from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import httpx
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    session_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Article(BaseModel):
    model_config = ConfigDict(extra="ignore")
    article_id: str = Field(default_factory=lambda: f"art_{uuid.uuid4().hex[:12]}")
    title: str
    slug: str
    excerpt: str
    content: str
    category: str  # teologia, familia, jovenes, ninos, liderazgo, apologetica
    author: str
    author_avatar: Optional[str] = None
    image_url: Optional[str] = None
    reading_time: int = 5
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ArticleCreate(BaseModel):
    title: str
    excerpt: str
    content: str
    category: str
    author: str
    author_avatar: Optional[str] = None
    image_url: Optional[str] = None
    reading_time: int = 5

class Resource(BaseModel):
    model_config = ConfigDict(extra="ignore")
    resource_id: str = Field(default_factory=lambda: f"res_{uuid.uuid4().hex[:12]}")
    title: str
    description: str
    category: str  # curriculo, leccion, manualidad, juego, dinamica
    age_group: str  # ninos, jovenes, adultos, todos
    file_type: str  # pdf, mp3, mp4, doc
    file_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    download_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ResourceCreate(BaseModel):
    title: str
    description: str
    category: str
    age_group: str
    file_type: str
    file_url: Optional[str] = None
    thumbnail_url: Optional[str] = None

class Sermon(BaseModel):
    model_config = ConfigDict(extra="ignore")
    sermon_id: str = Field(default_factory=lambda: f"ser_{uuid.uuid4().hex[:12]}")
    title: str
    preacher: str
    scripture_reference: str
    outline: str
    full_text: Optional[str] = None
    category: str  # fe, familia, jovenes, evangelismo, discipulado
    bible_book: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SermonCreate(BaseModel):
    title: str
    preacher: str
    scripture_reference: str
    outline: str
    full_text: Optional[str] = None
    category: str
    bible_book: Optional[str] = None

class Devotional(BaseModel):
    model_config = ConfigDict(extra="ignore")
    devotional_id: str = Field(default_factory=lambda: f"dev_{uuid.uuid4().hex[:12]}")
    title: str
    verse: str
    verse_reference: str
    content: str
    author: str
    date: str  # YYYY-MM-DD
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DevotionalCreate(BaseModel):
    title: str
    verse: str
    verse_reference: str
    content: str
    author: str
    date: str

class BibleQuestion(BaseModel):
    model_config = ConfigDict(extra="ignore")
    question_id: str = Field(default_factory=lambda: f"qa_{uuid.uuid4().hex[:12]}")
    user_id: Optional[str] = None
    question: str
    answer: str
    category: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BibleQuestionCreate(BaseModel):
    question: str

class MusicResource(BaseModel):
    model_config = ConfigDict(extra="ignore")
    music_id: str = Field(default_factory=lambda: f"mus_{uuid.uuid4().hex[:12]}")
    title: str
    artist: str
    category: str  # cifrado, partitura, tutorial, pista
    key_signature: Optional[str] = None
    tempo: Optional[int] = None
    content: Optional[str] = None  # For chord sheets
    file_url: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MusicResourceCreate(BaseModel):
    title: str
    artist: str
    category: str
    key_signature: Optional[str] = None
    tempo: Optional[int] = None
    content: Optional[str] = None
    file_url: Optional[str] = None

class Podcast(BaseModel):
    model_config = ConfigDict(extra="ignore")
    podcast_id: str = Field(default_factory=lambda: f"pod_{uuid.uuid4().hex[:12]}")
    title: str
    host: str
    description: str
    spotify_url: Optional[str] = None
    apple_url: Optional[str] = None
    image_url: Optional[str] = None
    is_featured: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PodcastCreate(BaseModel):
    title: str
    host: str
    description: str
    spotify_url: Optional[str] = None
    apple_url: Optional[str] = None
    image_url: Optional[str] = None
    is_featured: bool = False

class VerseImage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    image_id: str = Field(default_factory=lambda: f"img_{uuid.uuid4().hex[:12]}")
    user_id: Optional[str] = None
    verse_text: str
    verse_reference: str
    background_color: str = "#2563EB"
    text_color: str = "#FFFFFF"
    font_style: str = "serif"
    format_type: str = "post"  # story or post
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class VerseImageCreate(BaseModel):
    verse_text: str
    verse_reference: str
    background_color: str = "#2563EB"
    text_color: str = "#FFFFFF"
    font_style: str = "serif"
    format_type: str = "post"

class Subscriber(BaseModel):
    model_config = ConfigDict(extra="ignore")
    subscriber_id: str = Field(default_factory=lambda: f"sub_{uuid.uuid4().hex[:12]}")
    email: str
    name: Optional[str] = None
    is_active: bool = True
    subscribed_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SubscribeCreate(BaseModel):
    email: str
    name: Optional[str] = None

# ==================== AUTH HELPERS ====================

async def get_current_user(request: Request) -> Optional[User]:
    """Get current user from session token in cookie or header"""
    session_token = request.cookies.get("session_token")
    if not session_token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header.split(" ")[1]
    
    if not session_token:
        return None
    
    session_doc = await db.user_sessions.find_one(
        {"session_token": session_token},
        {"_id": 0}
    )
    
    if not session_doc:
        return None
    
    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        return None
    
    user_doc = await db.users.find_one(
        {"user_id": session_doc["user_id"]},
        {"_id": 0}
    )
    
    if not user_doc:
        return None
    
    return User(**user_doc)

async def require_auth(request: Request) -> User:
    """Require authentication - raises 401 if not authenticated"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user

# ==================== AUTH ROUTES ====================

@api_router.get("/auth/session")
async def process_session(session_id: str, response: Response):
    """Process OAuth session_id and return user data"""
    try:
        async with httpx.AsyncClient() as http_client:
            auth_response = await http_client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id}
            )
            
            if auth_response.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid session")
            
            auth_data = auth_response.json()
    except Exception as e:
        logger.error(f"Auth error: {e}")
        raise HTTPException(status_code=401, detail="Authentication failed")
    
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    existing_user = await db.users.find_one({"email": auth_data["email"]}, {"_id": 0})
    
    if existing_user:
        user_id = existing_user["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {
                "name": auth_data["name"],
                "picture": auth_data.get("picture")
            }}
        )
    else:
        user_doc = {
            "user_id": user_id,
            "email": auth_data["email"],
            "name": auth_data["name"],
            "picture": auth_data.get("picture"),
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(user_doc)
    
    session_token = auth_data["session_token"]
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    
    session_doc = {
        "session_id": str(uuid.uuid4()),
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at.isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.user_sessions.insert_one(session_doc)
    
    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7 * 24 * 60 * 60
    )
    
    return user_doc

@api_router.get("/auth/me")
async def get_me(request: Request):
    """Get current authenticated user"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user.model_dump()

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    """Logout user"""
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    
    response.delete_cookie(key="session_token", path="/")
    return {"message": "Logged out successfully"}

# ==================== ARTICLES ROUTES ====================

@api_router.get("/articles", response_model=List[Article])
async def get_articles(category: Optional[str] = None, limit: int = 20):
    """Get articles, optionally filtered by category"""
    query = {}
    if category:
        query["category"] = category
    
    articles = await db.articles.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return articles

@api_router.get("/articles/{article_id}")
async def get_article(article_id: str):
    """Get single article by ID"""
    article = await db.articles.find_one({"article_id": article_id}, {"_id": 0})
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    return article

@api_router.post("/articles", response_model=Article)
async def create_article(article_data: ArticleCreate, user: User = Depends(require_auth)):
    """Create new article (requires auth)"""
    article = Article(
        **article_data.model_dump(),
        slug=article_data.title.lower().replace(" ", "-")[:50]
    )
    doc = article.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    await db.articles.insert_one(doc)
    return article

# ==================== RESOURCES ROUTES ====================

@api_router.get("/resources", response_model=List[Resource])
async def get_resources(category: Optional[str] = None, age_group: Optional[str] = None, limit: int = 50):
    """Get resources, optionally filtered"""
    query = {}
    if category:
        query["category"] = category
    if age_group:
        query["age_group"] = age_group
    
    resources = await db.resources.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return resources

@api_router.get("/resources/{resource_id}")
async def get_resource(resource_id: str):
    """Get single resource"""
    resource = await db.resources.find_one({"resource_id": resource_id}, {"_id": 0})
    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found")
    return resource

@api_router.post("/resources", response_model=Resource)
async def create_resource(resource_data: ResourceCreate, user: User = Depends(require_auth)):
    """Create new resource"""
    resource = Resource(**resource_data.model_dump())
    doc = resource.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    await db.resources.insert_one(doc)
    return resource

# ==================== SERMONS ROUTES ====================

@api_router.get("/sermons", response_model=List[Sermon])
async def get_sermons(category: Optional[str] = None, bible_book: Optional[str] = None, limit: int = 50):
    """Get sermons"""
    query = {}
    if category:
        query["category"] = category
    if bible_book:
        query["bible_book"] = bible_book
    
    sermons = await db.sermons.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return sermons

@api_router.get("/sermons/{sermon_id}")
async def get_sermon(sermon_id: str):
    """Get single sermon"""
    sermon = await db.sermons.find_one({"sermon_id": sermon_id}, {"_id": 0})
    if not sermon:
        raise HTTPException(status_code=404, detail="Sermon not found")
    return sermon

@api_router.post("/sermons", response_model=Sermon)
async def create_sermon(sermon_data: SermonCreate, user: User = Depends(require_auth)):
    """Create new sermon"""
    sermon = Sermon(**sermon_data.model_dump())
    doc = sermon.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    await db.sermons.insert_one(doc)
    return sermon

# ==================== DEVOTIONALS ROUTES ====================

@api_router.get("/devotionals", response_model=List[Devotional])
async def get_devotionals(limit: int = 30):
    """Get devotionals"""
    devotionals = await db.devotionals.find({}, {"_id": 0}).sort("date", -1).limit(limit).to_list(limit)
    return devotionals

@api_router.get("/devotionals/today")
async def get_today_devotional():
    """Get today's devotional"""
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    devotional = await db.devotionals.find_one({"date": today}, {"_id": 0})
    if not devotional:
        devotional = await db.devotionals.find_one({}, {"_id": 0}, sort=[("date", -1)])
    return devotional

@api_router.post("/devotionals", response_model=Devotional)
async def create_devotional(devotional_data: DevotionalCreate, user: User = Depends(require_auth)):
    """Create new devotional"""
    devotional = Devotional(**devotional_data.model_dump())
    doc = devotional.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    await db.devotionals.insert_one(doc)
    return devotional

# ==================== BIBLE Q&A ROUTES (AI) ====================

@api_router.post("/bible-qa")
async def ask_bible_question(question_data: BibleQuestionCreate, request: Request):
    """Ask a Bible question to AI"""
    user = await get_current_user(request)
    user_id = user.user_id if user else None
    
    try:
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="AI service not configured")
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"bible_qa_{uuid.uuid4().hex[:8]}",
            system_message="""Eres un asistente bíblico experto y compasivo. Tu rol es responder preguntas sobre la Biblia, teología cristiana, vida cristiana y apologética.

Directrices:
- Responde siempre en español
- Basa tus respuestas en las Escrituras, citando versículos relevantes
- Sé claro, respetuoso y edificante
- Si una pregunta está fuera del ámbito bíblico/cristiano, amablemente redirige la conversación
- Mantén una perspectiva evangélica ortodoxa
- Si no estás seguro de algo, admítelo con humildad"""
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(text=question_data.question)
        answer = await chat.send_message(user_message)
        
        qa = BibleQuestion(
            user_id=user_id,
            question=question_data.question,
            answer=answer
        )
        doc = qa.model_dump()
        doc["created_at"] = doc["created_at"].isoformat()
        await db.bible_questions.insert_one(doc)
        
        return {"question": question_data.question, "answer": answer, "question_id": qa.question_id}
        
    except Exception as e:
        logger.error(f"Bible QA error: {e}")
        raise HTTPException(status_code=500, detail="Error processing question")

@api_router.get("/bible-qa/history")
async def get_qa_history(request: Request, limit: int = 20):
    """Get Q&A history for authenticated user"""
    user = await require_auth(request)
    questions = await db.bible_questions.find(
        {"user_id": user.user_id},
        {"_id": 0}
    ).sort("created_at", -1).limit(limit).to_list(limit)
    return questions

# ==================== MUSIC ROUTES ====================

@api_router.get("/music", response_model=List[MusicResource])
async def get_music(category: Optional[str] = None, limit: int = 50):
    """Get music resources"""
    query = {}
    if category:
        query["category"] = category
    
    music = await db.music.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return music

@api_router.get("/music/{music_id}")
async def get_music_item(music_id: str):
    """Get single music resource"""
    music = await db.music.find_one({"music_id": music_id}, {"_id": 0})
    if not music:
        raise HTTPException(status_code=404, detail="Music resource not found")
    return music

@api_router.post("/music", response_model=MusicResource)
async def create_music(music_data: MusicResourceCreate, user: User = Depends(require_auth)):
    """Create music resource"""
    music = MusicResource(**music_data.model_dump())
    doc = music.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    await db.music.insert_one(doc)
    return music

# ==================== PODCASTS ROUTES ====================

@api_router.get("/podcasts", response_model=List[Podcast])
async def get_podcasts(limit: int = 20):
    """Get podcasts"""
    podcasts = await db.podcasts.find({}, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return podcasts

@api_router.get("/podcasts/featured")
async def get_featured_podcast():
    """Get featured podcast (Audio Biblia Dramatizada)"""
    podcast = await db.podcasts.find_one({"is_featured": True}, {"_id": 0})
    if not podcast:
        podcast = {
            "podcast_id": "audio_biblia_dramatizada",
            "title": "Audio Biblia Dramatizada",
            "host": "Virtual Worship",
            "description": "Escucha la Palabra de Dios cobrar vida con nuestra Audio Biblia Dramatizada. Una experiencia inmersiva que te conectará profundamente con las Escrituras.",
            "spotify_url": "https://open.spotify.com/show/1nPPZy6d5jZMyQFwhp2Lum?si=krRfOgQ9SLm-IlakiThQDQ",
            "image_url": "https://images.unsplash.com/photo-1644560286635-d8e1268af76f?w=800",
            "is_featured": True
        }
    return podcast

@api_router.post("/podcasts", response_model=Podcast)
async def create_podcast(podcast_data: PodcastCreate, user: User = Depends(require_auth)):
    """Create podcast"""
    podcast = Podcast(**podcast_data.model_dump())
    doc = podcast.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    await db.podcasts.insert_one(doc)
    return podcast

# ==================== VERSE IMAGE ROUTES ====================

@api_router.post("/verse-images", response_model=VerseImage)
async def create_verse_image(image_data: VerseImageCreate, request: Request):
    """Create verse image configuration"""
    user = await get_current_user(request)
    user_id = user.user_id if user else None
    
    verse_image = VerseImage(**image_data.model_dump(), user_id=user_id)
    doc = verse_image.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    await db.verse_images.insert_one(doc)
    return verse_image

@api_router.get("/verse-images/my")
async def get_my_verse_images(request: Request, limit: int = 20):
    """Get user's verse images"""
    user = await require_auth(request)
    images = await db.verse_images.find(
        {"user_id": user.user_id},
        {"_id": 0}
    ).sort("created_at", -1).limit(limit).to_list(limit)
    return images

# ==================== SUBSCRIPTION ROUTES ====================

@api_router.post("/subscribe", response_model=Subscriber)
async def subscribe(data: SubscribeCreate):
    """Subscribe to daily devotionals newsletter"""
    # Check if already subscribed
    existing = await db.subscribers.find_one({"email": data.email.lower()}, {"_id": 0})
    if existing:
        if existing.get("is_active"):
            raise HTTPException(status_code=400, detail="Este email ya está suscrito")
        else:
            # Reactivate subscription
            await db.subscribers.update_one(
                {"email": data.email.lower()},
                {"$set": {"is_active": True, "subscribed_at": datetime.now(timezone.utc).isoformat()}}
            )
            existing["is_active"] = True
            return Subscriber(**existing)
    
    subscriber = Subscriber(
        email=data.email.lower(),
        name=data.name
    )
    doc = subscriber.model_dump()
    doc["subscribed_at"] = doc["subscribed_at"].isoformat()
    await db.subscribers.insert_one(doc)
    return subscriber

@api_router.delete("/unsubscribe")
async def unsubscribe(email: str):
    """Unsubscribe from newsletter"""
    result = await db.subscribers.update_one(
        {"email": email.lower()},
        {"$set": {"is_active": False}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Email no encontrado")
    return {"message": "Te has dado de baja correctamente"}

@api_router.get("/subscribers/count")
async def get_subscribers_count():
    """Get active subscribers count"""
    count = await db.subscribers.count_documents({"is_active": True})
    return {"count": count}

# ==================== SEED DATA ====================

@api_router.post("/seed")
async def seed_data():
    """Seed initial data"""
    # Sample articles
    articles = [
        {
            "article_id": "art_001",
            "title": "La Soberanía de Dios en Tiempos de Incertidumbre",
            "slug": "soberania-dios-incertidumbre",
            "excerpt": "En medio de las tormentas de la vida, encontramos ancla en la soberanía de nuestro Dios.",
            "content": "La soberanía de Dios es una de las doctrinas más reconfortantes de las Escrituras...",
            "category": "teologia",
            "author": "Pastor Carlos Mendoza",
            "image_url": "https://images.unsplash.com/photo-1637109032180-ffde4ae86fbe?w=800",
            "reading_time": 8,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "article_id": "art_002",
            "title": "Criando Hijos en la Fe: Guía Práctica",
            "slug": "criando-hijos-fe",
            "excerpt": "Principios bíblicos para formar la próxima generación de creyentes.",
            "content": "Deuteronomio 6:6-7 nos instruye a enseñar diligentemente a nuestros hijos...",
            "category": "familia",
            "author": "María González",
            "image_url": "https://images.unsplash.com/photo-1584415965060-a5279d4d24c5?w=800",
            "reading_time": 6,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "article_id": "art_003",
            "title": "Respondiendo a las Dudas de los Jóvenes",
            "slug": "respondiendo-dudas-jovenes",
            "excerpt": "Cómo abordar las preguntas difíciles que enfrentan los adolescentes hoy.",
            "content": "Los jóvenes de hoy enfrentan desafíos únicos a su fe...",
            "category": "jovenes",
            "author": "Daniel Ruiz",
            "image_url": "https://images.unsplash.com/photo-1584415965060-a5279d4d24c5?w=800",
            "reading_time": 7,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    # Sample sermons
    sermons = [
        {
            "sermon_id": "ser_001",
            "title": "El Buen Pastor",
            "preacher": "Pastor Juan Martínez",
            "scripture_reference": "Juan 10:1-18",
            "outline": "I. Jesús es la Puerta (vv. 1-10)\nII. Jesús es el Buen Pastor (vv. 11-15)\nIII. Un Solo Rebaño (vv. 16-18)",
            "category": "fe",
            "bible_book": "Juan",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "sermon_id": "ser_002",
            "title": "La Gran Comisión",
            "preacher": "Pastor Roberto Díaz",
            "scripture_reference": "Mateo 28:18-20",
            "outline": "I. La Autoridad de Cristo\nII. El Mandato de Hacer Discípulos\nIII. La Promesa de Su Presencia",
            "category": "evangelismo",
            "bible_book": "Mateo",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    # Sample devotional
    devotionals = [
        {
            "devotional_id": "dev_001",
            "title": "Fortaleza en la Debilidad",
            "verse": "Pero él me dijo: Bástate mi gracia; porque mi poder se perfecciona en la debilidad.",
            "verse_reference": "2 Corintios 12:9",
            "content": "En nuestros momentos más débiles, Dios muestra Su poder más grande. No es nuestra fortaleza la que prevalece, sino Su gracia suficiente.",
            "author": "Virtual Worship",
            "date": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    # Sample resources
    resources = [
        {
            "resource_id": "res_001",
            "title": "Lección: La Creación",
            "description": "Material completo para enseñar sobre Génesis 1 a niños de 4-6 años.",
            "category": "leccion",
            "age_group": "ninos",
            "file_type": "pdf",
            "thumbnail_url": "https://images.unsplash.com/photo-1747601301723-10404c6b5236?w=400",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "resource_id": "res_002",
            "title": "Dinámicas para Jóvenes: Rompehielos",
            "description": "50 dinámicas y juegos para grupos juveniles.",
            "category": "dinamica",
            "age_group": "jovenes",
            "file_type": "pdf",
            "thumbnail_url": "https://images.unsplash.com/photo-1584415965060-a5279d4d24c5?w=400",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    # Sample music
    music = [
        {
            "music_id": "mus_001",
            "title": "Grandioso Es Tu Amor",
            "artist": "Hillsong",
            "category": "cifrado",
            "key_signature": "G",
            "tempo": 72,
            "content": """Intro: G - D - Em - C

Verso 1:
G                D
Sobre todo poder,
Em              C
Sobre todo rey...""",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    # Sample podcast (featured)
    podcasts = [
        {
            "podcast_id": "audio_biblia_dramatizada",
            "title": "Audio Biblia Dramatizada",
            "host": "Virtual Worship",
            "description": "Escucha la Palabra de Dios cobrar vida con nuestra Audio Biblia Dramatizada. Una experiencia inmersiva que te conectará profundamente con las Escrituras.",
            "spotify_url": "https://open.spotify.com/show/1nPPZy6d5jZMyQFwhp2Lum?si=krRfOgQ9SLm-IlakiThQDQ",
            "image_url": "https://images.unsplash.com/photo-1644560286635-d8e1268af76f?w=800",
            "is_featured": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    # Insert data
    await db.articles.delete_many({})
    await db.sermons.delete_many({})
    await db.devotionals.delete_many({})
    await db.resources.delete_many({})
    await db.music.delete_many({})
    await db.podcasts.delete_many({})
    
    await db.articles.insert_many(articles)
    await db.sermons.insert_many(sermons)
    await db.devotionals.insert_many(devotionals)
    await db.resources.insert_many(resources)
    await db.music.insert_many(music)
    await db.podcasts.insert_many(podcasts)
    
    return {"message": "Data seeded successfully"}

# ==================== ROOT ====================

@api_router.get("/")
async def root():
    return {"message": "Virtual Worship API", "version": "1.0"}

# Include router
app.include_router(api_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
