# System Architecture

## High-Level Data Flow

```mermaid
flowchart LR
    U[React Frontend] -->|JWT + REST| API[FastAPI Backend]
    API --> PG[(PostgreSQL + pgvector)]
    API --> LC[LangChain Ingestion]
    LC -->|Chunks + Embeddings| PG
    API --> LG[LangGraph Agent]
    LG -->|Similarity Search| PG
    LG -->|Prompt + Context| LLM[OpenAI / Gemini LLM]
    LG -->|Answer + References| API
```

## LangGraph Chatbot Workflow

```mermaid
stateDiagram-v2
    [*] --> route_intent
    route_intent --> general_response : general
    route_intent --> retrieve_context : qa / summarize / faq
    retrieve_context --> generate_rag_answer : qa
    retrieve_context --> generate_summary : summarize
    retrieve_context --> generate_faqs : faq
    general_response --> [*]
    generate_rag_answer --> [*]
    generate_summary --> [*]
    generate_faqs --> [*]
```

## Database Schema (PostgreSQL + pgvector)

- **`users`**: `id`, `email`, `full_name`, `hashed_password`, `created_at`
- **`documents`**: `id`, `user_id`, `filename`, `file_type`, `file_size`, `page_count`, `chunk_count`, `status`, `created_at`
- **`document_chunks`**: `id`, `document_id`, `user_id`, `chunk_index`, `page_number`, `content`, `embedding (VECTOR)`
- **`chat_sessions`**: `id`, `user_id`, `title`, `created_at`, `updated_at`
- **`chat_messages`**: `id`, `session_id`, `role`, `content`, `references (JSONB)`, `created_at`
