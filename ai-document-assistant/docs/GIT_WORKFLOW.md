# Git & GitHub Workflow Guide

Build and commit the project incrementally using feature branches so your Git history clearly reflects each milestone:

## 1. Initialize & Push to GitHub

```bash
git init
git add .
git commit -m "chore: initial project scaffolding and docker setup"
git branch -M main
git remote add origin https://github.com/<your-username>/ai-document-assistant.git
git push -u origin main
```

## 2. Recommended Milestone Branches

1. `feat/auth-and-db` — PostgreSQL models, JWT auth (`/api/auth/*`), health check.
2. `feat/document-upload-rag` — LangChain document loaders, chunking, `pgvector` storage.
3. `feat/langgraph-chatbot` — LangGraph workflow, intent routing, citations, chat history.
4. `feat/summary-and-faqs` — Dedicated summary & FAQ endpoints and prompts.
5. `feat/react-ui` — ReactJS frontend, document panel, chat workspace, citation cards.

## 3. Daily Feature Branch Flow

```bash
git checkout -b feat/langgraph-chatbot
# make changes & run tests
git add .
git commit -m "feat(chat): add LangGraph workflow with pgvector citations"
git push -u origin feat/langgraph-chatbot
# Open a Pull Request on GitHub -> CI runs pytest + frontend build -> Merge to main
```
