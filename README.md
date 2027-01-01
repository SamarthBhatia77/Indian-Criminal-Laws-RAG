# RAG Indian Criminal Law transition Navigator ⚖️

An interactive Retrieval-Augmented Generation (RAG) legal chatbot and translator designed to help legal practitioners, students, and citizens study the differences between legacy Indian criminal codes and the new criminal laws.

The application maps:
- **Indian Penal Code (IPC), 1860** ➔ **Bharatiya Nyaya Sanhita (BNS), 2023** (Substantive Criminal Law)
- **Code of Criminal Procedure (CrPC), 1973** ➔ **Bharatiya Nagarik Suraksha Sanhita (BNSS), 2023** (Procedural Criminal Law)
- **Indian Evidence Act (IEA), 1872** ➔ **Bharatiya Sakshya Adhiniyam (BSA), 2023** (Law of Evidence)

## Architecture Overview

```mermaid
graph TD
    A[Hugging Face / Local Fallback] -->|JSON/Parquet| B[data_processor.py Ingestion]
    B -->|Create unified comparative chunks| C[ChromaDB Vector Store]
    D[Streamlit app.py UI] -->|User queries & API Key| E[rag_engine.py]
    H[React frontend] -->|/api requests| I[FastAPI api.py]
    I -->|User queries & API Key| E
    E -->|1. Generate search embedding| F[SentenceTransformer: all-MiniLM-L6-v2]
    E -->|2. Exact section + semantic matches| C
    E -->|3. Formulate comparison context| G[Groq: openai/gpt-oss-120b]
    G -->|4. Generate structured answer| E
```

## Features

1. **💬 Comparative Chatbot (RAG):** Ask natural language questions (e.g., *"What is the difference between IPC 302 and BNS 103?"*, *"How does police custody change under BNSS?"*). The system retrieves matching statutory transitions and uses an LLM hosted on Groq to explain reforms with direct citations.
2. **🔍 Side-by-Side Section Lookup:** Enter a section number (e.g., `302`, `438`, `65B`) to see the old and new sections side by side. The React interface also marks the wording that changed.
3. **📊 What Changed:** Visual comparison of the old and new codes, with summaries of core procedural, substantive, and evidence changes (like Zero FIRs, e-evidence, virtual trials, and timelines).

## Setup & Running Guide

There are two interfaces over the same search engine and database:
- **React + FastAPI** (`frontend/` and `api.py`): the main interface, with light and dark modes and a phone layout
- **Streamlit** (`app.py`): a single-command alternative

### 1. Prerequisites
- **Python 3.12** (recommended). Python 3.15 does not work yet because `chromadb` depends on `onnxruntime`, which has no build for it.
- **[uv](https://docs.astral.sh/uv/getting-started/installation/)**, which creates the environment and downloads Python 3.12 if you don't have it.
- **[Node.js](https://nodejs.org/) 18 or higher** (only for the React interface).
- A **Groq API key** from [console.groq.com](https://console.groq.com).

### 2. Clone the Project
```bash
git clone https://github.com/SamarthBhatia77/Indian-Criminal-Laws-RAG.git
cd Indian-Criminal-Laws-RAG
```

### 3. Install Dependencies
```bash
uv venv --python 3.12 .venv
uv pip install --python .venv -r requirements.txt
```

The commands below are for Windows. On Linux or macOS, replace `.venv\Scripts\python.exe` with `.venv/bin/python`.

### 4. Download the Search Model (once)
The app runs Hugging Face in offline mode, so it cannot download the embedding model by itself:
```powershell
.venv\Scripts\python.exe -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('all-MiniLM-L6-v2')"
```

### 5. Configure the Groq API Key
Create a file named `.env` in the project folder, next to `app.py`:
```
GROQ_API_KEY=your_key_here
```
Git ignores this file. You can also enter the key in Settings (React) or the sidebar (Streamlit). Restart the app after changing `.env`.

### 6. Launch the App

**Option A: React + FastAPI.** Start the backend:
```powershell
.venv\Scripts\python.exe api.py
```
In a second terminal, install the frontend packages (first time only) and start it:
```powershell
cd frontend
npm install
npm run dev
```
Then open `http://localhost:5173`. If PowerShell blocks `npm`, use `npm.cmd` instead.

**Option B: Streamlit.**
```powershell
.venv\Scripts\python.exe -m streamlit run app.py
```
This opens `http://localhost:8501` in your browser.

The first question takes longer while the search model loads.

## Database

The repository includes a ready-built ChromaDB database in `database/`, so **you don't need to build it**. It contains 6,927 entries:

| Content | Entries |
|---|---|
| IPC ➔ BNS section mappings | 563 |
| CrPC ➔ BNSS section mappings | 6 |
| IEA ➔ BSA section mappings | 4 |
| Questions and answers on BNS, BNSS and BSA | 6,354 |

CrPC and IEA coverage is limited, so most section lookups for those two laws will not find a match.

### Rebuilding (only if you change the data)
Rebuilding deletes the existing index first, so back up the `database` folder before you start. Download the IPC-BNS dataset once beforehand; without it, the rebuild falls back to a small built-in sample:
```powershell
.venv\Scripts\python.exe -c "from datasets import load_dataset; load_dataset('nandhakumarg/IPC_and_BNS_transformation', split='train')"
```
Then choose **Rebuild database** in Settings (React) or click **Rebuild Law Index** in the sidebar (Streamlit). The React button needs the Groq key to be set in `.env`. Rebuilding can take several minutes.

## Troubleshooting

- **`streamlit` is not recognized:** use the full command from step 6.
- **The chatbot finds no sources:** make sure you completed step 4.
- **"Model has been decommissioned" or "model not found":** Groq retires models over time. Check [Groq's deprecations page](https://console.groq.com/docs/deprecations) and update `models_to_try` in `rag_engine.py`.
- **Slow answers to quick follow-ups:** you have probably reached Groq's per-minute usage limit.

## Fonts

The React interface bundles Anek Latin and Tiro Devanagari Hindi under the SIL Open Font License. The licence files are in `frontend/src/fonts/`.

## Disclaimer

AI-generated answers can contain mistakes. This tool is for study and research, not legal advice. Check important details against the official text of the law.
