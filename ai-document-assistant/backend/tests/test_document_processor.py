import pytest
from langchain_core.documents import Document as LCDocument

from app.services.document_processor import split_documents, validate_extension


def test_validate_extension():
    assert validate_extension("notes.pdf") == ".pdf"
    assert validate_extension("README.MD") == ".md"
    with pytest.raises(ValueError):
        validate_extension("malware.exe")


def test_split_documents_preserves_pages():
    docs = [
        LCDocument(page_content="First page content. " * 40, metadata={"page": 0}),
        LCDocument(page_content="Second page content. " * 40, metadata={"page": 1}),
    ]
    chunks, page_count = split_documents(docs)
    assert page_count == 2
    assert len(chunks) >= 2
    assert chunks[0]["page_number"] == 1
