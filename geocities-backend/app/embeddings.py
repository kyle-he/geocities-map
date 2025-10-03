import os
import numpy as np
from PIL import Image
import open_clip
import torch
import faiss
from pathlib import Path
import json
from typing import List, Tuple
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class GIFSearchEngine:
    def __init__(self, gifs_dir: str, index_dir: str = "indexes"):
        self.gifs_dir = Path(gifs_dir)
        self.index_dir = Path(index_dir)
        self.index_dir.mkdir(exist_ok=True)
        
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        logger.info(f"Using device: {self.device}")
        
        self.model, _, self.preprocess = open_clip.create_model_and_transforms(
            'ViT-B-32', 
            pretrained='laion2b_s34b_b79k'
        )
        self.model = self.model.to(self.device)
        self.model.eval()
        
        self.tokenizer = open_clip.get_tokenizer('ViT-B-32')
        
        self.index = None
        self.gif_paths = []
        
    def load_or_create_index(self):
        index_path = self.index_dir / "faiss.index"
        metadata_path = self.index_dir / "metadata.json"
        
        if index_path.exists() and metadata_path.exists():
            logger.info("Loading existing index...")
            self.index = faiss.read_index(str(index_path))
            with open(metadata_path, 'r') as f:
                self.gif_paths = json.load(f)
            logger.info(f"Loaded index with {len(self.gif_paths)} GIFs")
        else:
            logger.info("Creating new index...")
            self._create_index()
            
    def _create_index(self):
        gif_files = list(self.gifs_dir.glob("*.gif"))
        logger.info(f"Found {len(gif_files)} GIF files")
        
        embeddings = []
        valid_paths = []
        
        batch_size = 32
        for i in range(0, len(gif_files), batch_size):
            batch_files = gif_files[i:i + batch_size]
            batch_images = []
            batch_paths = []
            
            for gif_path in batch_files:
                try:
                    img = Image.open(gif_path).convert('RGB')
                    batch_images.append(self.preprocess(img))
                    batch_paths.append(str(gif_path.relative_to(self.gifs_dir)))
                except Exception as e:
                    logger.warning(f"Error loading {gif_path}: {e}")
                    continue
            
            if batch_images:
                with torch.no_grad():
                    images_tensor = torch.stack(batch_images).to(self.device)
                    image_features = self.model.encode_image(images_tensor)
                    image_features = image_features / image_features.norm(dim=-1, keepdim=True)
                    embeddings.append(image_features.cpu().numpy())
                    valid_paths.extend(batch_paths)
            
            if (i + batch_size) % 1000 == 0:
                logger.info(f"Processed {i + batch_size}/{len(gif_files)} GIFs")
        
        embeddings = np.vstack(embeddings).astype('float32')
        
        dimension = embeddings.shape[1]
        self.index = faiss.IndexFlatIP(dimension)
        self.index.add(embeddings)
        self.gif_paths = valid_paths
        
        index_path = self.index_dir / "faiss.index"
        metadata_path = self.index_dir / "metadata.json"
        
        faiss.write_index(self.index, str(index_path))
        with open(metadata_path, 'w') as f:
            json.dump(self.gif_paths, f)
        
        logger.info(f"Created index with {len(self.gif_paths)} GIFs")
    
    def search(self, query: str, k: int = 20) -> List[Tuple[str, float]]:
        if self.index is None:
            self.load_or_create_index()
        
        with torch.no_grad():
            text = self.tokenizer([query]).to(self.device)
            text_features = self.model.encode_text(text)
            text_features = text_features / text_features.norm(dim=-1, keepdim=True)
            text_features = text_features.cpu().numpy().astype('float32')
        
        distances, indices = self.index.search(text_features, k)
        
        results = []
        for idx, dist in zip(indices[0], distances[0]):
            if idx < len(self.gif_paths):
                results.append((self.gif_paths[idx], float(dist)))
        
        return results
