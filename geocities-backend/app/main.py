from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from pathlib import Path
import os
from typing import List, Optional
from .embeddings import GIFSearchEngine

app = FastAPI()

# Disable CORS. Do not remove this for full-stack development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

BASE_DIR = Path(__file__).resolve().parent.parent
GIFS_DIR = os.getenv("GIFS_DIR", str(BASE_DIR / "gifs"))
INDEX_DIR = os.getenv("INDEX_DIR", str(BASE_DIR / "indexes"))
search_engine = None


class SearchRequest(BaseModel):
    query: str
    k: Optional[int] = 20


class SearchResult(BaseModel):
    filename: str
    score: float
    url: str


class SearchResponse(BaseModel):
    results: List[SearchResult]
    query: str


@app.on_event("startup")
async def startup_event():
    global search_engine
    
    import logging
    import zipfile
    import urllib.request
    
    logger = logging.getLogger(__name__)
    
    gifs_path = Path(GIFS_DIR)
    if not gifs_path.exists() or not list(gifs_path.glob("*.gif")):
        logger.info("Downloading GIF dataset...")
        gifs_path.mkdir(parents=True, exist_ok=True)
        
        zip_url = "https://hellnet.work/8831/hellnet_8831_buttons_nodupes.zip"
        zip_path = BASE_DIR / "gifs.zip"
        
        urllib.request.urlretrieve(zip_url, zip_path)
        logger.info("Extracting GIF dataset...")
        
        with zipfile.ZipFile(zip_path, 'r') as zip_ref:
            zip_ref.extractall(BASE_DIR / "gifs_temp")
        
        buttons_dir = BASE_DIR / "gifs_temp" / "buttons"
        if buttons_dir.exists():
            for gif in buttons_dir.glob("*.gif"):
                gif.rename(gifs_path / gif.name)
        
        import shutil
        shutil.rmtree(BASE_DIR / "gifs_temp", ignore_errors=True)
        zip_path.unlink(missing_ok=True)
        
        logger.info(f"Downloaded {len(list(gifs_path.glob('*.gif')))} GIFs")
    
    search_engine = GIFSearchEngine(
        gifs_dir=GIFS_DIR,
        index_dir=INDEX_DIR
    )
    search_engine.load_or_create_index()


@app.get("/healthz")
async def healthz():
    return {"status": "ok"}


@app.get("/")
async def root():
    return {
        "message": "GeoCities GIF Semantic Search API",
        "total_gifs": len(search_engine.gif_paths) if search_engine else 0
    }


@app.post("/search", response_model=SearchResponse)
async def search(request: SearchRequest):
    if not search_engine:
        raise HTTPException(status_code=503, detail="Search engine not initialized")
    
    results = search_engine.search(request.query, k=request.k)
    
    search_results = [
        SearchResult(
            filename=filename,
            score=score,
            url=f"/gifs/{filename}"
        )
        for filename, score in results
    ]
    
    return SearchResponse(results=search_results, query=request.query)


@app.get("/gifs/{filename:path}")
async def get_gif(filename: str):
    gif_path = Path(GIFS_DIR) / filename
    
    if not gif_path.exists() or not gif_path.is_file():
        raise HTTPException(status_code=404, detail="GIF not found")
    
    if not str(gif_path.resolve()).startswith(str(Path(GIFS_DIR).resolve())):
        raise HTTPException(status_code=403, detail="Access denied")
    
    return FileResponse(gif_path, media_type="image/gif")
