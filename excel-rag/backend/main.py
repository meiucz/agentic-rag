from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import os
from core.excel_engine import ExcelEngine
from routes import query, schema, upload, suggestions, charts

EXCEL_PATH = "data/employees.xlsx"

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Starting Excel RAG Server...")
    if not os.path.exists(EXCEL_PATH):
        print(f"No Excel file found at {EXCEL_PATH}")
        app.state.engine = None
    else:
        app.state.engine = ExcelEngine(EXCEL_PATH)
        print("Excel database loaded and ready.")
    yield
    print("Shutting down.")

app = FastAPI(title="Excel RAG API", version="1.0.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
app.include_router(query.router, prefix="/api", tags=["Query"])
app.include_router(schema.router, prefix="/api", tags=["Schema"])
app.include_router(upload.router, prefix="/api", tags=["Upload"])
app.include_router(suggestions.router, prefix="/api", tags=["Suggestions"])
app.include_router(charts.router, prefix="/api", tags=["Charts"])

@app.get("/")
def root(): return {"status": "running"}

@app.get("/health")
def health(): return {"status": "ok"}
