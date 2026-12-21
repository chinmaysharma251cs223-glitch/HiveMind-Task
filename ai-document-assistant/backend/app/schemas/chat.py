from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class ReferenceItem(BaseModel):
    index: int
    document_id: int
    filename: str
    page_number: Optional[int] = None
    chunk_index: int
    score: float
    excerpt: str


class ChatSessionCreate(BaseModel):
    title: Optional[str] = Field(default="New Conversation", max_length=255)


class ChatSessionResponse(BaseModel):
    id: int
    title: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ChatMessageResponse(BaseModel):
    id: int
    session_id: int
    role: str
    content: str
    references: list[ReferenceItem] = Field(default_factory=list)
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ChatRequest(BaseModel):
    session_id: Optional[int] = None
    message: str = Field(..., min_length=1, max_length=4000)
    document_ids: list[int] = Field(default_factory=list)


class ChatResponse(BaseModel):
    session_id: int
    session_title: str
    intent: str
    user_message: ChatMessageResponse
    assistant_message: ChatMessageResponse
