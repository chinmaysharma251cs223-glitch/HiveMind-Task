from pathlib import Path
from typing import Tuple

from langchain_community.document_loaders import Docx2txtLoader, PyPDFLoader, TextLoader
from langchain_core.documents import Document as LCDocument
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.core.config import settings

SUPPORTED_EXTENSIONS = {".pdf", ".txt", ".md", ".docx"}


def validate_extension(filename: str) -> str:
    ext = Path(filename).suffix.lower()
    if ext not in SUPPORTED_EXTENSIONS:
        raise ValueError(
            f"Unsupported file type '{ext}'. Allowed types: {', '.join(sorted(SUPPORTED_EXTENSIONS))}"
        )
    return ext


def load_raw_documents(file_path: str, ext: str) -> list[LCDocument]:
    if ext == ".pdf":
        loader = PyPDFLoader(file_path)
    elif ext == ".docx":
        loader = Docx2txtLoader(file_path)
    elif ext in {".txt", ".md"}:
        loader = TextLoader(file_path, encoding="utf-8", autodetect_encoding=True)
    else:
        raise ValueError(f"Unsupported file extension: {ext}")
    return loader.load()


def split_documents(raw_docs: list[LCDocument]) -> Tuple[list[dict], int]:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.CHUNK_SIZE,
        chunk_overlap=settings.CHUNK_OVERLAP,
        separators=["\n\n", "\n", ". ", " ", ""],
    )
    split_docs = splitter.split_documents(raw_docs)

    page_numbers = set()
    processed_chunks: list[dict] = []
    for idx, doc in enumerate(split_docs):
        text = doc.page_content.strip()
        if not text:
            continue
        raw_page = doc.metadata.get("page")
        page_num = int(raw_page) + 1 if raw_page is not None else 1
        page_numbers.add(page_num)
        processed_chunks.append(
            {
                "chunk_index": idx,
                "page_number": page_num,
                "content": text,
            }
        )

    page_count = max(len(page_numbers), len(raw_docs), 1)
    return processed_chunks, page_count
