# GeoCities 88×31 GIF Semantic Search

A fast, scalable semantic search engine for ~31,000 GeoCities 88×31 button GIFs. Search through nostalgic web graphics using natural language queries powered by CLIP embeddings and FAISS vector search.

## 🌐 Features

- **Semantic Search**: Use natural language to find relevant GIFs (e.g., "dancing cat", "under construction", "email me")
- **Fast Performance**: FAISS vector similarity search with optimized indexing
- **Scalable Architecture**: FastAPI backend + React frontend
- **Nostalgic UI**: Pixel-art inspired design with modern UX
- **24,361 GIFs**: Complete collection from the GeoCities 88×31 archive

## 🚀 Quick Start

### Backend Setup

```bash
cd geocities-backend

# Install dependencies
poetry install

# Add required packages
poetry add open-clip-torch torch torchvision pillow faiss-cpu numpy

# Start the backend (downloads GIFs and creates index on first run)
poetry run fastapi dev app/main.py
```

The backend will:
1. Download the GIF dataset from https://hellnet.work/8831/ (~100MB)
2. Extract 24,361 GIF files
3. Generate CLIP embeddings for all GIFs
4. Create a FAISS index for vector similarity search

**Note**: First startup takes ~10-15 minutes to process all GIFs. Subsequent starts are instant as the index is cached.

### Frontend Setup

```bash
cd geocities-frontend

# Install dependencies
npm install

# Start the frontend
npm run dev
```

Visit http://localhost:5173 to use the search interface.

## 🎨 How It Works

1. **Embedding Generation**: Uses OpenAI's CLIP (ViT-B-32) model to generate semantic embeddings for each GIF
2. **Vector Indexing**: FAISS IndexFlatIP stores embeddings for fast similarity search
3. **Semantic Search**: Text queries are embedded and matched against the GIF embeddings
4. **Result Ranking**: Returns top K most semantically similar GIFs with match scores

## 🔧 API Endpoints

- `GET /` - Health check and total GIF count
- `POST /search` - Semantic search endpoint
  ```json
  {
    "query": "dancing cat",
    "k": 20
  }
  ```
- `GET /gifs/{filename}` - Serve individual GIF files

## 📁 Project Structure

```
geocities-map/
├── geocities-backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app and endpoints
│   │   └── embeddings.py    # CLIP embeddings and FAISS search
│   ├── pyproject.toml       # Python dependencies
│   └── .gitignore           # Excludes gifs/ and indexes/
├── geocities-frontend/
│   ├── src/
│   │   └── App.tsx          # Main search interface
│   └── package.json         # Node dependencies
└── README.md
```

## 🎯 Example Searches

Try these queries:
- "under construction"
- "dancing cat"
- "email me"
- "visitor counter"
- "best viewed in"
- "animated flames"
- "cool graphics"

## 🛠️ Tech Stack

### Backend
- FastAPI - Modern Python web framework
- OpenAI CLIP - Vision-language model for embeddings
- FAISS - Facebook's vector similarity search library
- PyTorch - Deep learning framework

### Frontend
- React + TypeScript - UI framework
- Vite - Build tool
- Tailwind CSS - Styling
- shadcn/ui - Component library

## 📝 License

The GIF dataset is from the [GeoCities 88×31 Archive](https://hellnet.work/8831/).

## 🙏 Credits

- GeoCities Archive: https://hellnet.work/8831/
- Inspired by projects from [Eric Zhang](https://www.ekzhang.com/projects)
