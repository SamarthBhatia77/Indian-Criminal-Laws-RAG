import os
import time
import json
import threading
from typing import List, Optional
from fastapi import FastAPI, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# Initialize environment from .env if present
if os.path.exists(".env"):
    try:
        with open(".env", "r") as f:
            for line in f:
                if line.strip() and not line.startswith("#") and "=" in line:
                    k, v = line.strip().split("=", 1)
                    os.environ[k.strip()] = v.strip()
    except Exception:
        pass

# Force HuggingFace to offline mode to prevent hangs
os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"
os.environ["TOKENIZERS_PARALLELISM"] = "false"

# Import core RAG components
import data_processor
import rag_engine

app = FastAPI(title="Indian Criminal Law Transition API")

# Enable CORS for React frontend requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global status tracking for background database ingestion
_ingestion_progress = {
    "progress": 0.0,
    "status": "idle"  # idle, ingesting, success, failed
}

# --- Pydantic Data Models ---
class ChatMessage(BaseModel):
    role: str
    content: str
    citations: Optional[List[dict]] = None

class ChatRequest(BaseModel):
    query: str
    chat_history: List[ChatMessage]
    chat_id: Optional[str] = None
    api_key: Optional[str] = None

class TranslateRequest(BaseModel):
    law_type: str
    section_number: str

# --- Chat Session Helpers ---
def save_chat_session(chat_history: List[dict], chat_id: Optional[str] = None) -> str:
    if not chat_history:
        return chat_id
        
    os.makedirs(os.path.join(os.getcwd(), "database", "chats"), exist_ok=True)
    
    if chat_id is None:
        chat_id = f"chat_{int(time.time())}.json"
        
    first_query = ""
    for msg in chat_history:
        if msg["role"] == "user":
            first_query = msg["content"]
            break
            
    title = first_query[:35] + "..." if len(first_query) > 35 else (first_query or "Untitled Chat")
    chat_file_path = os.path.join(os.getcwd(), "database", "chats", chat_id)
    chat_data = {
        "title": title,
        "timestamp": time.time(),
        "history": chat_history
    }
    
    with open(chat_file_path, "w", encoding="utf-8") as f:
        json.dump(chat_data, f, ensure_ascii=False, indent=2)
        
    return chat_id

def get_chat_sessions():
    chats_dir = os.path.join(os.getcwd(), "database", "chats")
    if not os.path.exists(chats_dir):
        return []
    sessions = []
    for fname in os.listdir(chats_dir):
        if fname.endswith(".json"):
            try:
                with open(os.path.join(chats_dir, fname), "r", encoding="utf-8") as f:
                    data = json.load(f)
                    sessions.append({
                        "id": fname,
                        "title": data.get("title", "Untitled Chat"),
                        "timestamp": data.get("timestamp", 0)
                    })
            except Exception:
                pass
    sessions.sort(key=lambda x: x["timestamp"], reverse=True)
    return sessions

def load_chat_session(chat_id: str) -> List[dict]:
    chat_file_path = os.path.join(os.getcwd(), "database", "chats", chat_id)
    if not os.path.exists(chat_file_path):
        return []
    try:
        with open(chat_file_path, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data.get("history", [])
    except Exception:
        return []

def delete_chat_session(chat_id: str) -> bool:
    chat_file_path = os.path.join(os.getcwd(), "database", "chats", chat_id)
    if os.path.exists(chat_file_path):
        try:
            os.remove(chat_file_path)
            return True
        except Exception:
            pass
    return False

# --- Background Task Ingestion ---
def run_ingestion(api_key: str):
    global _ingestion_progress
    _ingestion_progress["status"] = "ingesting"
    _ingestion_progress["progress"] = 0.05
    
    def progress_cb(prog_val, msg_val):
        _ingestion_progress["progress"] = prog_val
        _ingestion_progress["status"] = msg_val
        print(f"[Ingestion Background] {int(prog_val * 100)}%: {msg_val}")
        
    try:
        count = data_processor.build_vector_store(api_key, progress_cb)
        _ingestion_progress["progress"] = 1.0
        _ingestion_progress["status"] = f"success:Successfully indexed {count} legal provisions."
    except Exception as e:
        _ingestion_progress["progress"] = -1.0
        _ingestion_progress["status"] = f"failed:Indexing failed: {str(e)}"

# --- API Endpoints ---

@app.get("/api/db-status")
def get_db_status():
    """Returns status of vector database index and current ingestion tasks."""
    global _ingestion_progress
    collection = rag_engine.get_chroma_collection()
    doc_count = 0
    if collection is not None:
        try:
            doc_count = collection.count()
        except Exception:
            pass
            
    return {
        "doc_count": doc_count,
        "is_ready": doc_count > 0,
        "has_api_key": bool(os.environ.get("GROQ_API_KEY")),
        "ingestion": _ingestion_progress
    }

@app.post("/api/ingest")
def trigger_ingestion(background_tasks: BackgroundTasks, payload: BaseModel = None):
    """Triggers local database indexing in a background thread."""
    global _ingestion_progress
    if _ingestion_progress["status"] == "ingesting":
        return {"message": "Ingestion task is already running."}
        
    # Get active key from environment (loaded from .env)
    api_key = os.environ.get("GROQ_API_KEY", "")
    if not api_key:
        raise HTTPException(status_code=400, detail="GROQ_API_KEY is not configured.")
        
    background_tasks.add_task(run_ingestion, api_key)
    return {"message": "Ingestion started in the background."}

@app.get("/api/sessions")
def list_sessions():
    """Lists saved chat sessions."""
    return get_chat_sessions()

@app.get("/api/sessions/{session_id}")
def get_session(session_id: str):
    """Loads history for a specific chat session."""
    history = load_chat_session(session_id)
    if not history:
        raise HTTPException(status_code=404, detail="Session not found.")
    return history

@app.delete("/api/sessions/{session_id}")
def delete_session(session_id: str):
    """Deletes a saved chat session."""
    success = delete_chat_session(session_id)
    if not success:
        raise HTTPException(status_code=404, detail="Session not found or failed to delete.")
    return {"message": "Session deleted successfully."}

@app.post("/api/chat")
def run_chat(request: ChatRequest):
    """Executes vector retrieval and Groq reasoning for the chatbot."""
    api_key = request.api_key or os.environ.get("GROQ_API_KEY", "")
    if not api_key:
        raise HTTPException(status_code=400, detail="Groq API Key is required.")
        
    # 1. Query vector database
    retrieved_sections = rag_engine.query_vector_store(
        query_text=request.query,
        api_key=api_key
    )
    
    # 2. Format history array of dicts for RAG engine
    formatted_history = []
    for msg in request.chat_history:
        formatted_history.append({
            "role": msg.role,
            "content": msg.content
        })
        
    # 3. Call Groq
    response_text = rag_engine.generate_rag_response(
        query_text=request.query,
        context_docs=retrieved_sections,
        api_key=api_key,
        chat_history=formatted_history
    )
    
    # 4. Save history to disk
    full_history = formatted_history + [
        {"role": "user", "content": request.query},
        {"role": "assistant", "content": response_text, "citations": retrieved_sections}
    ]
    
    chat_id = save_chat_session(full_history, request.chat_id)
    
    return {
        "response": response_text,
        "citations": retrieved_sections,
        "chat_id": chat_id
    }

@app.post("/api/translate")
def run_translate(request: TranslateRequest):
    """Performs direct metadata-based section transitions comparison."""
    result = rag_engine.direct_lookup(request.law_type, request.section_number)
    return {"result": result}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("api:app", host="0.0.0.0", port=8000, reload=True)
