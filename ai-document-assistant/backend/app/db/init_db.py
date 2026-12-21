import logging
from sqlalchemy import text

from app.db.base import Base
from app.db.session import engine
from app.models.user import User  # noqa: F401
from app.models.document import Document, DocumentChunk  # noqa: F401
from app.models.chat import ChatSession, ChatMessage  # noqa: F401

logger = logging.getLogger(__name__)


def init_db() -> None:
    if engine.dialect.name == "postgresql":
        with engine.begin() as conn:
            conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
            logger.info("Ensured pgvector extension is enabled.")

    Base.metadata.create_all(bind=engine)
    logger.info("Database tables initialized.")
