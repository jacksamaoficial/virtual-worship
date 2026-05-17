from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import aiomysql
import os
import logging
import json
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import httpx
from openai import AsyncOpenAI

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ==================== DATABASE ====================

_pool = None

async def get_pool():
    global _pool
    if _pool is None:
        _pool = await aiomysql.create_pool(
            host=os.environ.get('MYSQL_HOST', 'localhost'),
            port=int(os.environ.get('MYSQL_PORT', 3306)),
            user=os.environ['MYSQL_USER'],
            password=os.environ['MYSQL_PASSWORD'],
            db=os.environ['MYSQL_DATABASE'],
            charset='utf8mb4',
            autocommit=True,
            minsize=1,
            maxsize=10,
        )
    return _pool


class UpdateResult:
    def __init__(self, rowcount):
        self.modified_count = rowcount


class Table:
    def __init__(self, name):
        self.name = name

    async def find_one(self, where: dict = None, order_by: str = None, order_desc: bool = False):
        pool = await get_pool()
        async with pool.acquire() as conn:
            async with conn.cursor(aiomysql.DictCursor) as cur:
                sql = f"SELECT * FROM `{self.name}`"
                params = []
                if where:
                    conditions = ' AND '.join([f"`{k}` = %s" for k in where])
                    sql += f" WHERE {conditions}"
                    params = list(where.values())
                if order_by:
                    direction = 'DESC' if order_desc else 'ASC'
                    sql += f" ORDER BY `{order_by}` {direction}"
                sql += " LIMIT 1"
                await cur.execute(sql, params)
                return await cur.fetchone()

    async def find(self, where: dict = None, order_by: str = 'created_at',
                   order_desc: bool = True, limit: int = 100):
        pool = await get_pool()
        async with pool.acquire() as conn:
            async with conn.cursor(aiomysql.DictCursor) as cur:
                sql = f"SELECT * FROM `{self.name}`"
                params = []
                if where:
                    conditions = ' AND '.join([f"`{k}` = %s" for k in where])
                    sql += f" WHERE {conditions}"
                    params = list(where.values())
                if order_by:
                    direction = 'DESC' if order_desc else 'ASC'
                    sql += f" ORDER BY `{order_by}` {direction}"
                sql += f" LIMIT {int(limit)}"
                await cur.execute(sql, params)
                return list(await cur.fetchall())

    async def insert_one(self, doc: dict):
        pool = await get_pool()
        async with pool.acquire() as conn:
            async with conn.cursor() as cur:
                cols = ', '.join([f"`{k}`" for k in doc])
                placeholders = ', '.join(['%s'] * len(doc))
                sql = f"INSERT INTO `{self.name}` ({cols}) VALUES ({placeholders})"
                await cur.execute(sql, list(doc.values()))

    async def insert_many(self, docs: list):
        for doc in docs:
            await self.insert_one(doc)

    async def update_one(self, where: dict, update: dict) -> UpdateResult:
        # Support both {"$set": {...}} and plain dict
        if '$set' in update:
            data = update['$set']
        else:
            data = update
        pool = await get_pool()
        async with pool.acquire() as conn:
            async with conn.cursor() as cur:
                set_clause = ', '.join([f"`{k}` = %s" for k in data])
                conditions = ' AND '.join([f"`{k}` = %s" for k in where])
                sql = f"UPDATE `{self.name}` SET {set_clause} WHERE {conditions} LIMIT 1"
                await cur.execute(sql, list(data.values()) + list(where.values()))
                return UpdateResult(cur.rowcount)

    async def delete_one(self, where: dict):
        pool = await get_pool()
        async with pool.acquire() as conn:
            async with conn.cursor() as cur:
                conditions = ' AND '.join([f"`{k}` = %s" for k in where])
                sql = f"DELETE FROM `{self.name}` WHERE {conditions} LIMIT 1"
                await cur.execute(sql, list(where.values()))

    async def delete_many(self, where: dict = None):
        pool = await get_pool()
        async with pool.acquire() as conn:
            async with conn.cursor() as cur:
                if where:
                    conditions = ' AND '.join([f"`{k}` = %s" for k in where])
                    sql = f"DELETE FROM `{self.name}` WHERE {conditions}"
                    await cur.execute(sql, list(where.values()))
                else:
                    await cur.execute(f"DELETE FROM `{self.name}`")

    async def count_documents(self, where: dict = None) -> int:
        pool = await get_pool()
        async with pool.acquire() as conn:
            async with conn.cursor() as cur:
                sql = f"SELECT COUNT(*) FROM `{self.name}`"
                params = []
                if where:
                    conditions = ' AND '.join([f"`{k}` = %s" for k in where])
                    sql += f" WHERE {conditions}"
                    params = list(where.values())
                await cur.execute(sql, params)
                result = await cur.fetchone()
                return result[0]


class DB:
    users = Table('users')
    user_sessions = Table('user_sessions')
    articles = Table('articles')
    resources = Table('resources')
    sermons = Table('sermons')
    devotionals = Table('devotionals')
    bible_questions = Table('bible_questions')
    music = Table('music')
    podcasts = Table('podcasts')
    verse_images = Table('verse_images')
    subscribers = Table('subscribers')
    bible_books = Table('bible_books')
    bible_chapters = Table('bible_chapters')

db = DB()

CREATE_TABLES_SQL = """
CREATE TABLE IF NOT EXISTS bible_books (
    book_id   INT          PRIMARY KEY,
    name      VARCHAR(100) NOT NULL,
    slug      VARCHAR(100) NOT NULL UNIQUE,
    testament ENUM('AT','NT') NOT NULL,
    order_num INT          NOT NULL,
    total_chapters INT     NOT NULL DEFAULT 0
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bible_chapters (
    chapter_id  INT AUTO_INCREMENT PRIMARY KEY,
    book_id     INT  NOT NULL,
    chapter_num INT  NOT NULL,
    content     LONGTEXT,
    UNIQUE KEY uq_book_chapter (book_id, chapter_num),
    INDEX idx_book_id (book_id)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
    user_id VARCHAR(50) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    picture TEXT,
    created_at VARCHAR(50)
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS user_sessions (
    session_id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(50) NOT NULL,
    session_token VARCHAR(500) NOT NULL,
    expires_at VARCHAR(50),
    created_at VARCHAR(50),
    INDEX idx_session_token (session_token(255))
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS articles (
    article_id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(500),
    slug VARCHAR(100),
    excerpt TEXT,
    content LONGTEXT,
    category VARCHAR(100),
    author VARCHAR(255),
    author_avatar TEXT,
    image_url TEXT,
    reading_time INT DEFAULT 5,
    created_at VARCHAR(50)
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS resources (
    resource_id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(500),
    description TEXT,
    category VARCHAR(100),
    age_group VARCHAR(100),
    file_type VARCHAR(50),
    file_url TEXT,
    thumbnail_url TEXT,
    download_count INT DEFAULT 0,
    created_at VARCHAR(50)
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS sermons (
    sermon_id VARCHAR(50) PRIMARY KEY,
    sermon_number VARCHAR(20),
    year INT,
    title VARCHAR(500),
    preacher VARCHAR(255),
    scripture_reference VARCHAR(255),
    bible_book VARCHAR(100),
    objective TEXT,
    outline TEXT,
    full_text LONGTEXT,
    category VARCHAR(100),
    created_at VARCHAR(50)
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS devotionals (
    devotional_id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(500),
    verse TEXT,
    verse_reference VARCHAR(255),
    content LONGTEXT,
    author VARCHAR(255),
    date VARCHAR(20),
    created_at VARCHAR(50)
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS bible_questions (
    question_id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(50),
    question TEXT,
    answer LONGTEXT,
    category VARCHAR(100),
    created_at VARCHAR(50)
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS music (
    music_id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(500),
    artist VARCHAR(255),
    category VARCHAR(100),
    key_signature VARCHAR(20),
    tempo INT,
    content LONGTEXT,
    file_url TEXT,
    created_at VARCHAR(50)
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS podcasts (
    podcast_id VARCHAR(100) PRIMARY KEY,
    title VARCHAR(500),
    host VARCHAR(255),
    description TEXT,
    spotify_url TEXT,
    apple_url TEXT,
    image_url TEXT,
    is_featured TINYINT(1) DEFAULT 0,
    created_at VARCHAR(50)
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS verse_images (
    image_id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(50),
    verse_text TEXT,
    verse_reference VARCHAR(255),
    background_color VARCHAR(20),
    text_color VARCHAR(20),
    font_style VARCHAR(50),
    format_type VARCHAR(20),
    created_at VARCHAR(50)
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS subscribers (
    subscriber_id VARCHAR(50) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255),
    is_active TINYINT(1) DEFAULT 1,
    subscribed_at VARCHAR(50)
) CHARACTER SET utf8mb4;
"""

MIGRATE_SQL = """
ALTER TABLE sermons ADD COLUMN IF NOT EXISTS sermon_number VARCHAR(20);
ALTER TABLE sermons ADD COLUMN IF NOT EXISTS year INT;
ALTER TABLE sermons ADD COLUMN IF NOT EXISTS objective TEXT;
"""

# ==================== APP ====================

app = FastAPI()
api_router = APIRouter(prefix="/api")

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    pool = await get_pool()
    async with pool.acquire() as conn:
        async with conn.cursor() as cur:
            for statement in CREATE_TABLES_SQL.split(';'):
                stmt = statement.strip()
                if stmt:
                    await cur.execute(stmt)
            for statement in MIGRATE_SQL.split(';'):
                stmt = statement.strip()
                if stmt:
                    try:
                        await cur.execute(stmt)
                    except Exception:
                        pass
    logger.info("Database tables ready")


@app.on_event("shutdown")
async def shutdown():
    global _pool
    if _pool:
        _pool.close()
        await _pool.wait_closed()

# ==================== MODELS ====================

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    created_at: Optional[str] = None

class UserSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    session_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    session_token: str
    expires_at: str
    created_at: str

class Article(BaseModel):
    model_config = ConfigDict(extra="ignore")
    article_id: str = Field(default_factory=lambda: f"art_{uuid.uuid4().hex[:12]}")
    title: str
    slug: str
    excerpt: str
    content: str
    category: str
    author: str
    author_avatar: Optional[str] = None
    image_url: Optional[str] = None
    reading_time: int = 5
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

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
    category: str
    age_group: str
    file_type: str
    file_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    download_count: int = 0
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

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
    sermon_number: Optional[str] = None
    year: Optional[int] = None
    title: str
    preacher: str
    scripture_reference: str
    bible_book: Optional[str] = None
    objective: Optional[str] = None
    outline: str
    full_text: Optional[str] = None
    category: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class SermonCreate(BaseModel):
    sermon_number: Optional[str] = None
    year: Optional[int] = None
    title: str
    preacher: str
    scripture_reference: str
    bible_book: Optional[str] = None
    objective: Optional[str] = None
    outline: str
    full_text: Optional[str] = None
    category: str

class Devotional(BaseModel):
    model_config = ConfigDict(extra="ignore")
    devotional_id: str = Field(default_factory=lambda: f"dev_{uuid.uuid4().hex[:12]}")
    title: str
    verse: str
    verse_reference: str
    content: str
    author: str
    date: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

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
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class BibleQuestionCreate(BaseModel):
    question: str

class MusicResource(BaseModel):
    model_config = ConfigDict(extra="ignore")
    music_id: str = Field(default_factory=lambda: f"mus_{uuid.uuid4().hex[:12]}")
    title: str
    artist: str
    category: str
    key_signature: Optional[str] = None
    tempo: Optional[int] = None
    content: Optional[str] = None
    file_url: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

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
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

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
    format_type: str = "post"
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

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
    subscribed_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class SubscribeCreate(BaseModel):
    email: str
    name: Optional[str] = None

# ==================== AUTH HELPERS ====================

async def get_current_user(request: Request) -> Optional[User]:
    session_token = request.cookies.get("session_token")
    if not session_token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header.split(" ")[1]

    if not session_token:
        return None

    session_doc = await db.user_sessions.find_one({"session_token": session_token})
    if not session_doc:
        return None

    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        return None

    user_doc = await db.users.find_one({"user_id": session_doc["user_id"]})
    if not user_doc:
        return None

    return User(**user_doc)


async def require_auth(request: Request) -> User:
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user

# ==================== AUTH ROUTES ====================

@api_router.get("/auth/session")
async def process_session(session_id: str, response: Response):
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

    existing_user = await db.users.find_one({"email": auth_data["email"]})
    if existing_user:
        user_id = existing_user["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": auth_data["name"], "picture": auth_data.get("picture")}}
        )
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id,
            "email": auth_data["email"],
            "name": auth_data["name"],
            "picture": auth_data.get("picture"),
            "created_at": datetime.now(timezone.utc).isoformat(),
        })

    session_token = auth_data["session_token"]
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)

    await db.user_sessions.insert_one({
        "session_id": str(uuid.uuid4()),
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at.isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    })

    user_doc = await db.users.find_one({"user_id": user_id})

    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7 * 24 * 60 * 60,
    )
    return user_doc


@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user.model_dump()


@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    response.delete_cookie(key="session_token", path="/")
    return {"message": "Logged out successfully"}

# ==================== ARTICLES ROUTES ====================

@api_router.get("/articles", response_model=List[Article])
async def get_articles(category: Optional[str] = None, limit: int = 20):
    where = {"category": category} if category else None
    return await db.articles.find(where=where, order_by="created_at", order_desc=True, limit=limit)


@api_router.get("/articles/{article_id}")
async def get_article(article_id: str):
    article = await db.articles.find_one({"article_id": article_id})
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    return article


@api_router.post("/articles", response_model=Article)
async def create_article(article_data: ArticleCreate, user: User = Depends(require_auth)):
    article = Article(
        **article_data.model_dump(),
        slug=article_data.title.lower().replace(" ", "-")[:50]
    )
    await db.articles.insert_one(article.model_dump())
    return article

# ==================== RESOURCES ROUTES ====================

@api_router.get("/resources", response_model=List[Resource])
async def get_resources(category: Optional[str] = None, age_group: Optional[str] = None, limit: int = 50):
    # Build where with only non-None filters
    where = {k: v for k, v in {"category": category, "age_group": age_group}.items() if v is not None} or None
    return await db.resources.find(where=where, order_by="created_at", order_desc=True, limit=limit)


@api_router.get("/resources/{resource_id}")
async def get_resource(resource_id: str):
    resource = await db.resources.find_one({"resource_id": resource_id})
    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found")
    return resource


@api_router.post("/resources", response_model=Resource)
async def create_resource(resource_data: ResourceCreate, user: User = Depends(require_auth)):
    resource = Resource(**resource_data.model_dump())
    await db.resources.insert_one(resource.model_dump())
    return resource

# ==================== SERMONS ROUTES ====================

@api_router.get("/sermons", response_model=List[Sermon])
async def get_sermons(
    category: Optional[str] = None,
    bible_book: Optional[str] = None,
    year: Optional[int] = None,
    limit: int = 100
):
    where = {k: v for k, v in {"category": category, "bible_book": bible_book, "year": year}.items() if v is not None} or None
    return await db.sermons.find(where=where, order_by="sermon_id", order_desc=False, limit=limit)


@api_router.get("/sermons/{sermon_id}")
async def get_sermon(sermon_id: str):
    sermon = await db.sermons.find_one({"sermon_id": sermon_id})
    if not sermon:
        raise HTTPException(status_code=404, detail="Sermon not found")
    return sermon


@api_router.post("/sermons", response_model=Sermon)
async def create_sermon(sermon_data: SermonCreate, user: User = Depends(require_auth)):
    sermon = Sermon(**sermon_data.model_dump())
    await db.sermons.insert_one(sermon.model_dump())
    return sermon

# ==================== DEVOTIONALS ROUTES ====================

@api_router.get("/devotionals", response_model=List[Devotional])
async def get_devotionals(limit: int = 30):
    return await db.devotionals.find(order_by="date", order_desc=True, limit=limit)


@api_router.get("/devotionals/today")
async def get_today_devotional():
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    devotional = await db.devotionals.find_one({"date": today})
    if not devotional:
        devotional = await db.devotionals.find_one(order_by="date", order_desc=True)
    return devotional


@api_router.post("/devotionals", response_model=Devotional)
async def create_devotional(devotional_data: DevotionalCreate, user: User = Depends(require_auth)):
    devotional = Devotional(**devotional_data.model_dump())
    await db.devotionals.insert_one(devotional.model_dump())
    return devotional

# ==================== BIBLE Q&A ROUTES (AI) ====================

@api_router.post("/bible-qa")
async def ask_bible_question(question_data: BibleQuestionCreate, request: Request):
    user = await get_current_user(request)
    user_id = user.user_id if user else None

    try:
        api_key = os.environ.get("OPENAI_API_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="AI service not configured")

        client_ai = AsyncOpenAI(api_key=api_key)
        ai_response = await client_ai.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": (
                    "Eres un asistente bíblico experto y compasivo. Tu rol es responder preguntas "
                    "sobre la Biblia, teología cristiana, vida cristiana y apologética.\n\n"
                    "Directrices:\n"
                    "- Responde siempre en español\n"
                    "- Basa tus respuestas en las Escrituras, citando versículos relevantes\n"
                    "- Sé claro, respetuoso y edificante\n"
                    "- Si una pregunta está fuera del ámbito bíblico/cristiano, amablemente redirige\n"
                    "- Mantén una perspectiva evangélica ortodoxa\n"
                    "- Si no estás seguro de algo, admítelo con humildad"
                )},
                {"role": "user", "content": question_data.question},
            ]
        )
        answer = ai_response.choices[0].message.content

        qa = BibleQuestion(user_id=user_id, question=question_data.question, answer=answer)
        await db.bible_questions.insert_one(qa.model_dump())
        return {"question": question_data.question, "answer": answer, "question_id": qa.question_id}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Bible QA error: {e}")
        raise HTTPException(status_code=500, detail="Error processing question")


@api_router.get("/bible-qa/history")
async def get_qa_history(request: Request, limit: int = 20):
    user = await require_auth(request)
    return await db.bible_questions.find(
        where={"user_id": user.user_id}, order_by="created_at", order_desc=True, limit=limit
    )

# ==================== MUSIC ROUTES ====================

@api_router.get("/music", response_model=List[MusicResource])
async def get_music(category: Optional[str] = None, limit: int = 50):
    where = {"category": category} if category else None
    return await db.music.find(where=where, order_by="created_at", order_desc=True, limit=limit)


@api_router.get("/music/{music_id}")
async def get_music_item(music_id: str):
    music = await db.music.find_one({"music_id": music_id})
    if not music:
        raise HTTPException(status_code=404, detail="Music resource not found")
    return music


@api_router.post("/music", response_model=MusicResource)
async def create_music(music_data: MusicResourceCreate, user: User = Depends(require_auth)):
    music = MusicResource(**music_data.model_dump())
    await db.music.insert_one(music.model_dump())
    return music

# ==================== PODCASTS ROUTES ====================

@api_router.get("/podcasts", response_model=List[Podcast])
async def get_podcasts(limit: int = 20):
    return await db.podcasts.find(order_by="created_at", order_desc=True, limit=limit)


@api_router.get("/podcasts/featured")
async def get_featured_podcast():
    podcast = await db.podcasts.find_one({"is_featured": True})
    if not podcast:
        podcast = {
            "podcast_id": "audio_biblia_dramatizada",
            "title": "Audio Biblia Dramatizada",
            "host": "Virtual Worship",
            "description": (
                "Escucha la Palabra de Dios cobrar vida con nuestra Audio Biblia Dramatizada. "
                "Una experiencia inmersiva que te conectará profundamente con las Escrituras."
            ),
            "spotify_url": "https://open.spotify.com/show/1nPPZy6d5jZMyQFwhp2Lum?si=krRfOgQ9SLm-IlakiThQDQ",
            "image_url": "https://images.unsplash.com/photo-1644560286635-d8e1268af76f?w=800",
            "is_featured": True,
        }
    return podcast


@api_router.post("/podcasts", response_model=Podcast)
async def create_podcast(podcast_data: PodcastCreate, user: User = Depends(require_auth)):
    podcast = Podcast(**podcast_data.model_dump())
    await db.podcasts.insert_one(podcast.model_dump())
    return podcast

# ==================== VERSE IMAGE ROUTES ====================

@api_router.post("/verse-images", response_model=VerseImage)
async def create_verse_image(image_data: VerseImageCreate, request: Request):
    user = await get_current_user(request)
    user_id = user.user_id if user else None
    verse_image = VerseImage(**image_data.model_dump(), user_id=user_id)
    await db.verse_images.insert_one(verse_image.model_dump())
    return verse_image


@api_router.get("/verse-images/my")
async def get_my_verse_images(request: Request, limit: int = 20):
    user = await require_auth(request)
    return await db.verse_images.find(
        where={"user_id": user.user_id}, order_by="created_at", order_desc=True, limit=limit
    )

# ==================== SUBSCRIPTION ROUTES ====================

@api_router.post("/subscribe", response_model=Subscriber)
async def subscribe(data: SubscribeCreate):
    existing = await db.subscribers.find_one({"email": data.email.lower()})
    if existing:
        if existing.get("is_active"):
            raise HTTPException(status_code=400, detail="Este email ya está suscrito")
        await db.subscribers.update_one(
            {"email": data.email.lower()},
            {"$set": {"is_active": True, "subscribed_at": datetime.now(timezone.utc).isoformat()}}
        )
        existing["is_active"] = True
        return Subscriber(**existing)

    subscriber = Subscriber(email=data.email.lower(), name=data.name)
    await db.subscribers.insert_one(subscriber.model_dump())
    return subscriber


@api_router.delete("/unsubscribe")
async def unsubscribe(email: str):
    result = await db.subscribers.update_one(
        {"email": email.lower()},
        {"$set": {"is_active": False}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Email no encontrado")
    return {"message": "Te has dado de baja correctamente"}


@api_router.get("/subscribers/count")
async def get_subscribers_count():
    count = await db.subscribers.count_documents({"is_active": True})
    return {"count": count}

# ==================== BIBLE ROUTES ====================

@api_router.get("/bible/books")
async def get_bible_books():
    pool = await get_pool()
    async with pool.acquire() as conn:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(
                "SELECT book_id, name, slug, testament, order_num, total_chapters "
                "FROM bible_books ORDER BY order_num ASC"
            )
            return list(await cur.fetchall())


@api_router.get("/bible/books/{slug}")
async def get_bible_book(slug: str):
    pool = await get_pool()
    async with pool.acquire() as conn:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(
                "SELECT book_id, name, slug, testament, order_num, total_chapters "
                "FROM bible_books WHERE slug = %s",
                (slug,)
            )
            book = await cur.fetchone()
            if not book:
                raise HTTPException(status_code=404, detail="Libro no encontrado")
            await cur.execute(
                "SELECT chapter_num FROM bible_chapters WHERE book_id = %s ORDER BY chapter_num ASC",
                (book["book_id"],)
            )
            chapters = [r["chapter_num"] for r in await cur.fetchall()]
            return {**book, "chapters": chapters}


@api_router.get("/bible/books/{slug}/chapters/{chapter_num}")
async def get_bible_chapter(slug: str, chapter_num: int):
    pool = await get_pool()
    async with pool.acquire() as conn:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(
                "SELECT b.book_id, b.name, b.slug, b.total_chapters, "
                "c.chapter_num, c.content "
                "FROM bible_books b "
                "JOIN bible_chapters c ON c.book_id = b.book_id "
                "WHERE b.slug = %s AND c.chapter_num = %s",
                (slug, chapter_num)
            )
            row = await cur.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Capítulo no encontrado")
            return row


@api_router.get("/bible/search")
async def search_bible(q: str, limit: int = 20):
    if not q or len(q) < 3:
        raise HTTPException(status_code=400, detail="La búsqueda debe tener al menos 3 caracteres")
    pool = await get_pool()
    async with pool.acquire() as conn:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(
                "SELECT b.name AS book_name, b.slug, c.chapter_num, "
                "SUBSTRING(c.content, GREATEST(1, LOCATE(%s, c.content) - 80), 200) AS snippet "
                "FROM bible_chapters c "
                "JOIN bible_books b ON b.book_id = c.book_id "
                "WHERE MATCH(c.content) AGAINST (%s IN BOOLEAN MODE) "
                "LIMIT %s",
                (q, q + '*', limit)
            )
            results = list(await cur.fetchall())
            if not results:
                await cur.execute(
                    "SELECT b.name AS book_name, b.slug, c.chapter_num, "
                    "SUBSTRING(c.content, GREATEST(1, LOCATE(%s, c.content) - 80), 200) AS snippet "
                    "FROM bible_chapters c "
                    "JOIN bible_books b ON b.book_id = c.book_id "
                    "WHERE c.content LIKE %s LIMIT %s",
                    (q, f"%{q}%", limit)
                )
                results = list(await cur.fetchall())
            return {"query": q, "results": results}


# ==================== SEED DATA ====================

@api_router.post("/seed")
async def seed_data():
    now = datetime.now(timezone.utc).isoformat()
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    articles = [
        {"article_id": "art_001", "title": "La Soberanía de Dios en Tiempos de Incertidumbre",
         "slug": "soberania-dios-incertidumbre",
         "excerpt": "En medio de las tormentas de la vida, encontramos ancla en la soberanía de nuestro Dios.",
         "content": "La soberanía de Dios es una de las doctrinas más reconfortantes de las Escrituras...",
         "category": "teologia", "author": "Pastor Carlos Mendoza",
         "author_avatar": None,
         "image_url": "https://images.unsplash.com/photo-1637109032180-ffde4ae86fbe?w=800",
         "reading_time": 8, "created_at": now},
        {"article_id": "art_002", "title": "Criando Hijos en la Fe: Guía Práctica",
         "slug": "criando-hijos-fe",
         "excerpt": "Principios bíblicos para formar la próxima generación de creyentes.",
         "content": "Deuteronomio 6:6-7 nos instruye a enseñar diligentemente a nuestros hijos...",
         "category": "familia", "author": "María González",
         "author_avatar": None,
         "image_url": "https://images.unsplash.com/photo-1584415965060-a5279d4d24c5?w=800",
         "reading_time": 6, "created_at": now},
        {"article_id": "art_003", "title": "Respondiendo a las Dudas de los Jóvenes",
         "slug": "respondiendo-dudas-jovenes",
         "excerpt": "Cómo abordar las preguntas difíciles que enfrentan los adolescentes hoy.",
         "content": "Los jóvenes de hoy enfrentan desafíos únicos a su fe...",
         "category": "jovenes", "author": "Daniel Ruiz",
         "author_avatar": None,
         "image_url": "https://images.unsplash.com/photo-1584415965060-a5279d4d24c5?w=800",
         "reading_time": 7, "created_at": now},
    ]
    seed_file = ROOT_DIR / "sermons_seed.json"
    if seed_file.exists():
        with open(seed_file, encoding="utf-8") as f:
            raw_sermons = json.load(f)
        sermons = [{**s, "created_at": now} for s in raw_sermons]
    else:
        sermons = []
    devotionals = [
        {"devotional_id": "dev_001", "title": "Fortaleza en la Debilidad",
         "verse": "Pero él me dijo: Bástate mi gracia; porque mi poder se perfecciona en la debilidad.",
         "verse_reference": "2 Corintios 12:9",
         "content": "En nuestros momentos más débiles, Dios muestra Su poder más grande. No es nuestra fortaleza la que prevalece, sino Su gracia suficiente.",
         "author": "Virtual Worship", "date": today, "created_at": now},
    ]
    resources = [
        {"resource_id": "res_001", "title": "Lección: La Creación",
         "description": "Material completo para enseñar sobre Génesis 1 a niños de 4-6 años.",
         "category": "leccion", "age_group": "ninos", "file_type": "pdf", "file_url": None,
         "thumbnail_url": "https://images.unsplash.com/photo-1747601301723-10404c6b5236?w=400",
         "download_count": 0, "created_at": now},
        {"resource_id": "res_002", "title": "Dinámicas para Jóvenes: Rompehielos",
         "description": "50 dinámicas y juegos para grupos juveniles.",
         "category": "dinamica", "age_group": "jovenes", "file_type": "pdf", "file_url": None,
         "thumbnail_url": "https://images.unsplash.com/photo-1584415965060-a5279d4d24c5?w=400",
         "download_count": 0, "created_at": now},
    ]
    music = [
        {"music_id": "mus_001", "title": "Grandioso Es Tu Amor", "artist": "Hillsong",
         "category": "cifrado", "key_signature": "G", "tempo": 72,
         "content": "Intro: G - D - Em - C\n\nVerso 1:\nG                D\nSobre todo poder,\nEm              C\nSobre todo rey...",
         "file_url": None, "created_at": now},
    ]
    podcasts = [
        {"podcast_id": "audio_biblia_dramatizada", "title": "Audio Biblia Dramatizada",
         "host": "Virtual Worship",
         "description": "Escucha la Palabra de Dios cobrar vida con nuestra Audio Biblia Dramatizada.",
         "spotify_url": "https://open.spotify.com/show/1nPPZy6d5jZMyQFwhp2Lum?si=krRfOgQ9SLm-IlakiThQDQ",
         "apple_url": None,
         "image_url": "https://images.unsplash.com/photo-1644560286635-d8e1268af76f?w=800",
         "is_featured": True, "created_at": now},
    ]

    await db.articles.delete_many()
    await db.sermons.delete_many()
    await db.devotionals.delete_many()
    await db.resources.delete_many()
    await db.music.delete_many()
    await db.podcasts.delete_many()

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

app.include_router(api_router)
