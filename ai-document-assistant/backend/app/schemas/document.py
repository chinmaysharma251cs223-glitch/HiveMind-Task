from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class DocumentResponse(BaseModel):
    id: int
    filename: str
    file_type: str
    file_size: int
    page_count: int
    chunk_count: int
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DocumentSummaryResponse(BaseModel):
    document_id: int
    filename: str
    summary: str


class FAQItem(BaseModel):
    question: str
    answer: str
    reference: Optional[str] = None


class DocumentFAQResponse(BaseModel):
    document_id: int
    filename: str
    faqs: list[FAQItem]
