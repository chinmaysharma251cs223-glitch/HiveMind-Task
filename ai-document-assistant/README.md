# AI-Powered Document Assistant

An end-to-end full-stack GenAI application that lets users upload PDFs, notes, and Word/Markdown documents, ask grounded questions through a chatbot, generate summaries, create FAQs, and inspect exact source references.

## Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Backend** | Python 3.11, FastAPI, SQLAlchemy | REST API, JWT authentication, file ingestion |
| **Frontend** | React 18, Vite, Tailwind CSS | Responsive chat workspace, document library, reference cards |
| **Database** | PostgreSQL 16 + `pgvector` | Users, documents, vector embeddings, chat sessions & history |
| **Document & RAG** | LangChain | Loaders (PDF/DOCX/TXT/MD), text splitting, embeddings, LLM abstraction |
| **Chatbot Workflow** | LangGraph | Stateful intent routing (`qa`, `summarize`, `faq`, `general`) & memory |
| **DevOps & VCS** | Docker Compose, GitHub Actions, Git | Containerized local stack and automated CI |

## Features

- **User Authentication**: Register and log in with bcrypt-hashed passwords and JWT tokens.
- **Document Upload & Indexing**: Upload `.pdf`, `.txt`, `.md`, and `.docx` files. Documents are parsed with LangChain, split into overlapping chunks, embedded, and stored in PostgreSQL `pgvector`.
- **Grounded RAG Chatbot (LangGraph)**:
  - Automatically classifies user intent (`qa`, `summarize`, `faq`, `general`).
  - Retrieves top-k relevant chunks filtered to the authenticated user (and optional selected documents).
  - Returns answers with inline `[1]`, `[2]` citations and expandable **Source Reference** cards (filename, page number, similarity score, and quoted snippet).
  - Maintains multi-turn conversation history in PostgreSQL.
- **One-Click Document Summaries & FAQs**: Generate structured summaries or Q&A FAQs directly from any uploaded document in the sidebar or via chat.
- **Provider Flexibility**: Switch between OpenAI (`LLM_PROVIDER=openai`) and Google Gemini (`LLM_PROVIDER=gemini`) using `.env`.

## Quick Start (Docker Compose)

1. **Clone and configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Open `.env` and add your `OPENAI_API_KEY` (or switch `LLM_PROVIDER=gemini`, set `GOOGLE_API_KEY`, and set `EMBEDDING_DIMENSION=768`).

2. **Start all services**:
   ```bash
   docker compose up --build
   ```

3. **Open the app**:
   - Frontend UI: `http://localhost:3000`
   - FastAPI Swagger Docs: `http://localhost:8000/docs`

## Local Development (Without Docker)

### 1. Start PostgreSQL with `pgvector`
```bash
docker run -d --name doc_assistant_db \
  -e POSTGRES_USER=docassistant \
  -e POSTGRES_PASSWORD=docassistant_pass \
  -e POSTGRES_DB=docassistant_db \
  -p 5432:5432 \
  pgvector/pgvector:pg16
```

### 2. Run Backend (FastAPI)
```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp ../.env.example ../.env  # Edit with your API key
uvicorn app.main:app --reload --port 8000
```

### 3. Run Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Visit `http://localhost:5173`.

## Running Tests

```bash
cd backend
pytest -v
```

## Step-by-Step Build Roadmap

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the system design and LangGraph flow, and [`docs/GIT_WORKFLOW.md`](docs/GIT_WORKFLOW.md) for the milestone-by-milestone Git & GitHub workflow.
