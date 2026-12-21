import json
import re
from typing import Annotated, Any, TypedDict

from langchain_core.messages import AIMessage, BaseMessage, HumanMessage, SystemMessage
from langgraph.graph import END, START, StateGraph
from langgraph.graph.message import add_messages
from sqlalchemy.orm import Session

from app.services.llm_factory import get_chat_model
from app.services.vector_store import fetch_document_chunks, search_similar_chunks


class AssistantState(TypedDict):
    messages: Annotated[list[BaseMessage], add_messages]
    user_id: int
    document_ids: list[int]
    intent: str
    retrieved_chunks: list[dict[str, Any]]
    answer: str
    references: list[dict[str, Any]]


def _format_context(chunks: list[dict[str, Any]]) -> str:
    blocks = []
    for item in chunks:
        page_label = f"Page {item['page_number']}" if item.get("page_number") else "Section"
        blocks.append(
            f"[{item['index']}] Source: {item['filename']} ({page_label}, Chunk {item['chunk_index']})\n"
            f"{item['content']}"
        )
    return "\n\n---\n\n".join(blocks)


def _to_reference_list(chunks: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [
        {
            "index": c["index"],
            "document_id": c["document_id"],
            "filename": c["filename"],
            "page_number": c.get("page_number"),
            "chunk_index": c["chunk_index"],
            "score": c["score"],
            "excerpt": c["excerpt"],
        }
        for c in chunks
    ]


def build_rag_graph(db: Session):
    """Compile a LangGraph workflow bound to the active database session."""

    def route_intent(state: AssistantState) -> dict[str, Any]:
        last_msg = state["messages"][-1].content.lower().strip()

        if re.search(r"\b(summar(ize|ise|y)|tldr|tl;dr|overview|key takeaways)\b", last_msg):
            return {"intent": "summarize"}
        if re.search(r"\b(faq|faqs|frequently asked|study questions|quiz questions)\b", last_msg):
            return {"intent": "faq"}
        if re.fullmatch(r"(hi|hello|hey|good morning|good evening|thanks|thank you)[!. ]*", last_msg):
            return {"intent": "general"}
        return {"intent": "qa"}

    def retrieve_context(state: AssistantState) -> dict[str, Any]:
        intent = state["intent"]
        user_id = state["user_id"]
        document_ids = state.get("document_ids") or []
        query = state["messages"][-1].content

        if intent in {"summarize", "faq"}:
            chunks = fetch_document_chunks(db, user_id=user_id, document_ids=document_ids, max_chunks=16)
        else:
            chunks = search_similar_chunks(db, user_id=user_id, query=query, document_ids=document_ids)

        return {
            "retrieved_chunks": chunks,
            "references": _to_reference_list(chunks[:6]),
        }

    def generate_rag_answer(state: AssistantState) -> dict[str, Any]:
        chunks = state.get("retrieved_chunks", [])
        if not chunks:
            reply = (
                "I couldn't find any relevant passages in your uploaded documents yet. "
                "Please upload a PDF, DOCX, TXT, or Markdown file in the Document Library "
                "or broaden your document filter and ask again."
            )
            return {
                "answer": reply,
                "references": [],
                "messages": [AIMessage(content=reply)],
            }

        context_text = _format_context(chunks)
        system_prompt = (
            "You are an accurate AI Document Assistant. Answer the user's question using ONLY "
            "the provided document excerpts below. Cite your sources inline using bracketed numbers "
            "like [1] or [2] that correspond to the source indices. If the documents do not contain "
            "enough information to answer, clearly say so instead of guessing.\n\n"
            f"### Document Excerpts\n{context_text}"
        )

        llm = get_chat_model(temperature=0.2)
        recent_history = state["messages"][-8:]
        response = llm.invoke([SystemMessage(content=system_prompt), *recent_history])
        answer_text = response.content if isinstance(response.content, str) else str(response.content)
        return {
            "answer": answer_text,
            "messages": [AIMessage(content=answer_text)],
        }

    def generate_summary(state: AssistantState) -> dict[str, Any]:
        chunks = state.get("retrieved_chunks", [])
        if not chunks:
            reply = "Please upload or select at least one document so I can summarize it for you."
            return {"answer": reply, "references": [], "messages": [AIMessage(content=reply)]}

        context_text = _format_context(chunks)
        prompt = (
            "Create a clear, structured summary of the uploaded document content below. "
            "Include:\n"
            "1. **Executive Overview** (2-3 sentences)\n"
            "2. **Key Takeaways** (4-6 bullet points with inline citations like [1], [2])\n"
            "3. **Notable Concepts / Action Items**\n\n"
            f"### Document Excerpts\n{context_text}"
        )
        llm = get_chat_model(temperature=0.2)
        response = llm.invoke([SystemMessage(content=prompt), state["messages"][-1]])
        answer_text = response.content if isinstance(response.content, str) else str(response.content)
        return {
            "answer": answer_text,
            "messages": [AIMessage(content=answer_text)],
        }

    def generate_faqs(state: AssistantState) -> dict[str, Any]:
        chunks = state.get("retrieved_chunks", [])
        if not chunks:
            reply = "Please upload or select at least one document so I can generate FAQs from it."
            return {"answer": reply, "references": [], "messages": [AIMessage(content=reply)]}

        context_text = _format_context(chunks)
        prompt = (
            "Generate 5 to 7 helpful Frequently Asked Questions (FAQs) and clear answers grounded "
            "strictly in the document excerpts below. Format each item in Markdown with bold questions "
            "and cite the supporting source index (e.g., [1], [2]) in each answer.\n\n"
            f"### Document Excerpts\n{context_text}"
        )
        llm = get_chat_model(temperature=0.3)
        response = llm.invoke([SystemMessage(content=prompt), state["messages"][-1]])
        answer_text = response.content if isinstance(response.content, str) else str(response.content)
        return {
            "answer": answer_text,
            "messages": [AIMessage(content=answer_text)],
        }

    def general_response(state: AssistantState) -> dict[str, Any]:
        llm = get_chat_model(temperature=0.4)
        system = SystemMessage(
            content=(
                "You are an AI Document Assistant. Respond warmly and briefly, and remind the user "
                "they can upload PDFs, notes, or Word documents to ask questions, summarize content, "
                "or generate FAQs with citations."
            )
        )
        response = llm.invoke([system, state["messages"][-1]])
        answer_text = response.content if isinstance(response.content, str) else str(response.content)
        return {
            "answer": answer_text,
            "references": [],
            "messages": [AIMessage(content=answer_text)],
        }

    def branch_after_intent(state: AssistantState) -> str:
        return "general_response" if state["intent"] == "general" else "retrieve_context"

    def branch_after_retrieve(state: AssistantState) -> str:
        intent = state["intent"]
        if intent == "summarize":
            return "generate_summary"
        if intent == "faq":
            return "generate_faqs"
        return "generate_rag_answer"

    graph = StateGraph(AssistantState)
    graph.add_node("route_intent", route_intent)
    graph.add_node("retrieve_context", retrieve_context)
    graph.add_node("generate_rag_answer", generate_rag_answer)
    graph.add_node("generate_summary", generate_summary)
    graph.add_node("generate_faqs", generate_faqs)
    graph.add_node("general_response", general_response)

    graph.add_edge(START, "route_intent")
    graph.add_conditional_edges(
        "route_intent",
        branch_after_intent,
        {
            "general_response": "general_response",
            "retrieve_context": "retrieve_context",
        },
    )
    graph.add_conditional_edges(
        "retrieve_context",
        branch_after_retrieve,
        {
            "generate_rag_answer": "generate_rag_answer",
            "generate_summary": "generate_summary",
            "generate_faqs": "generate_faqs",
        },
    )
    graph.add_edge("generate_rag_answer", END)
    graph.add_edge("generate_summary", END)
    graph.add_edge("generate_faqs", END)
    graph.add_edge("general_response", END)

    return graph.compile()


def run_chat_turn(
    db: Session,
    user_id: int,
    history: list[tuple[str, str]],
    user_message: str,
    document_ids: list[int],
) -> dict[str, Any]:
    messages: list[BaseMessage] = []
    for role, content in history:
        if role == "user":
            messages.append(HumanMessage(content=content))
        else:
            messages.append(AIMessage(content=content))
    messages.append(HumanMessage(content=user_message))

    app_graph = build_rag_graph(db)
    result = app_graph.invoke(
        {
            "messages": messages,
            "user_id": user_id,
            "document_ids": document_ids,
            "intent": "qa",
            "retrieved_chunks": [],
            "answer": "",
            "references": [],
        }
    )
    return {
        "intent": result["intent"],
        "answer": result["answer"],
        "references": result.get("references", []),
    }


def generate_structured_faqs_for_document(chunks: list[dict[str, Any]]) -> list[dict[str, str]]:
    context_text = _format_context(chunks)
    llm = get_chat_model(temperature=0.2)
    prompt = (
        "Based strictly on the document excerpts below, generate 6 concise, high-value FAQs. "
        "Return ONLY a valid JSON array of objects with keys: "
        '"question", "answer", and "reference" (e.g. "Page 2"). Do not wrap in markdown fences.\n\n'
        f"{context_text}"
    )
    response = llm.invoke([HumanMessage(content=prompt)])
    raw = response.content if isinstance(response.content, str) else str(response.content)
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw.strip())
    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, list):
            return [
                {
                    "question": str(item.get("question", "")),
                    "answer": str(item.get("answer", "")),
                    "reference": str(item.get("reference", "")) or None,
                }
                for item in parsed
                if item.get("question") and item.get("answer")
            ]
    except json.JSONDecodeError:
        pass
    return [{"question": "Generated FAQs", "answer": raw.strip(), "reference": None}]
