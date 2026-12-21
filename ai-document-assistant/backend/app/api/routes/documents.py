import os
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from langchain_core.messages import HumanMessage
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.core.config import settings
from app.models.document import Document, DocumentChunk
from app.models.user import User
from app.schemas.document import (
    DocumentFAQResponse,
    DocumentResponse,
    DocumentSummaryResponse,
    FAQItem,
)
from app.services.document_processor import load_raw_documents, split_documents, validate_extension
from app.services.llm_factory import get_chat_model, get_embeddings_model
from app.services.rag_graph import generate_structured_faqs_for_document
from app.services.vector_store import fetch_document_chunks

router = APIRouter(prefix="/documents", tags=["Documents"])


@router.post("/upload", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentResponse:
    if not file.filename:
        raise HTTPException(status_code=400, detail="Filename is required.")

    try:
        ext = validate_extension(file.filename)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    upload_dir = Path(settings.UPLOAD_DIR) / f"user_{current_user.id}"
    upload_dir.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}{ext}"
    file_path = upload_dir / safe_name

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    file_path.write_bytes(content)

    try:
        raw_docs = load_raw_documents(str(file_path), ext)
        chunks, page_count = split_documents(raw_docs)
        if not chunks:
            raise HTTPException(status_code=400, detail="No readable text could be extracted.")

        embeddings_model = get_embeddings_model()
        vectors = embeddings_model.embed_documents([c["content"] for c in chunks])

        doc_record = Document(
            user_id=current_user.id,
            filename=file.filename,
            file_type=ext.lstrip("."),
            file_size=len(content),
            storage_path=str(file_path),
            page_count=page_count,
            chunk_count=len(chunks),
            status="ready",
        )
        db.add(doc_record)
        db.flush()

        chunk_records = [
            DocumentChunk(
                document_id=doc_record.id,
                user_id=current_user.id,
                chunk_index=c["chunk_index"],
                page_number=c["page_number"],
                content=c["content"],
                embedding=vec,
            )
            for c, vec in zip(chunks, vectors)
        ]
        db.add_all(chunk_records)
        db.commit()
        db.refresh(doc_record)
        return DocumentResponse.model_validate(doc_record)
    except HTTPException:
        file_path.unlink(missing_ok=True)
        raise
    except Exception as exc:
        db.rollback()
        file_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to process document: {exc}",
        ) from exc


@router.get("", response_model=list[DocumentResponse])
def list_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[DocumentResponse]:
    docs = (
        db.query(Document)
        .filter(Document.user_id == current_user.id)
        .order_by(Document.created_at.desc())
        .all()
    )
    return [DocumentResponse.model_validate(d) for d in docs]


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    doc = (
        db.query(Document)
        .filter(Document.id == document_id, Document.user_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    if doc.storage_path and os.path.exists(doc.storage_path):
        os.remove(doc.storage_path)

    db.delete(doc)
    db.commit()


@router.post("/{document_id}/summarize", response_model=DocumentSummaryResponse)
def summarize_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentSummaryResponse:
    doc = (
        db.query(Document)
        .filter(Document.id == document_id, Document.user_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    if doc.summary_cache:
        return DocumentSummaryResponse(
            document_id=doc.id,
            filename=doc.filename,
            summary=doc.summary_cache,
        )

    chunks = fetch_document_chunks(db, user_id=current_user.id, document_ids=[doc.id], max_chunks=20)
    combined = "\n\n".join(f"[Page {c['page_number']}] {c['content']}" for c in chunks)
    prompt = (
        f"Summarize the document '{doc.filename}' clearly in Markdown with:\n"
        "1. **Overview** (2-3 sentences)\n"
        "2. **Key Points** (5 concise bullets with page references)\n"
        "3. **Main Conclusion / Actionable Notes**\n\n"
        f"{combined}"
    )
    llm = get_chat_model(temperature=0.2)
    response = llm.invoke([HumanMessage(content=prompt)])
    summary_text = response.content if isinstance(response.content, str) else str(response.content)

    doc.summary_cache = summary_text
    db.commit()

    return DocumentSummaryResponse(
        document_id=doc.id,
        filename=doc.filename,
        summary=summary_text,
    )


@router.post("/{document_id}/faqs", response_model=DocumentFAQResponse)
def generate_document_faqs(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentFAQResponse:
    doc = (
        db.query(Document)
        .filter(Document.id == document_id, Document.user_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    chunks = fetch_document_chunks(db, user_id=current_user.id, document_ids=[doc.id], max_chunks=18)
    raw_faqs = generate_structured_faqs_for_document(chunks)
    return DocumentFAQResponse(
        document_id=doc.id,
        filename=doc.filename,
        faqs=[FAQItem(**item) for item in raw_faqs],
    )
