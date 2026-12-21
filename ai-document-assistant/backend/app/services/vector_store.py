from typing import Optional
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.document import Document, DocumentChunk
from app.services.llm_factory import get_embeddings_model


def search_similar_chunks(
    db: Session,
    user_id: int,
    query: str,
    document_ids: Optional[list[int]] = None,
    top_k: Optional[int] = None,
) -> list[dict]:
    embeddings_model = get_embeddings_model()
    query_vector = embeddings_model.embed_query(query)
    limit = top_k or settings.TOP_K_RESULTS

    distance_expr = DocumentChunk.embedding.cosine_distance(query_vector)
    stmt = (
        db.query(
            DocumentChunk,
            Document.filename,
            distance_expr.label("distance"),
        )
        .join(Document, Document.id == DocumentChunk.document_id)
        .filter(DocumentChunk.user_id == user_id)
    )

    if document_ids:
        stmt = stmt.filter(DocumentChunk.document_id.in_(document_ids))

    rows = stmt.order_by(distance_expr).limit(limit).all()

    results: list[dict] = []
    for idx, (chunk, filename, distance) in enumerate(rows, start=1):
        similarity = max(0.0, min(1.0, 1.0 - float(distance)))
        excerpt = chunk.content[:280].replace("\n", " ").strip()
        if len(chunk.content) > 280:
            excerpt += "..."
        results.append(
            {
                "index": idx,
                "document_id": chunk.document_id,
                "filename": filename,
                "page_number": chunk.page_number,
                "chunk_index": chunk.chunk_index,
                "score": round(similarity, 3),
                "content": chunk.content,
                "excerpt": excerpt,
            }
        )
    return results


def fetch_document_chunks(
    db: Session,
    user_id: int,
    document_ids: Optional[list[int]] = None,
    max_chunks: int = 20,
) -> list[dict]:
    stmt = (
        db.query(DocumentChunk, Document.filename)
        .join(Document, Document.id == DocumentChunk.document_id)
        .filter(DocumentChunk.user_id == user_id)
    )
    if document_ids:
        stmt = stmt.filter(DocumentChunk.document_id.in_(document_ids))

    rows = (
        stmt.order_by(DocumentChunk.document_id.desc(), DocumentChunk.chunk_index.asc())
        .limit(max_chunks)
        .all()
    )

    results: list[dict] = []
    for idx, (chunk, filename) in enumerate(rows, start=1):
        excerpt = chunk.content[:240].replace("\n", " ").strip()
        if len(chunk.content) > 240:
            excerpt += "..."
        results.append(
            {
                "index": idx,
                "document_id": chunk.document_id,
                "filename": filename,
                "page_number": chunk.page_number,
                "chunk_index": chunk.chunk_index,
                "score": 1.0,
                "content": chunk.content,
                "excerpt": excerpt,
            }
        )
    return results
