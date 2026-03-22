from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from core.rag_pipeline import run_rag_pipeline
from core.answer_generator import stream_answer
from core.sql_generator import generate_sql
from core.cache import get_cached, set_cached, clear_cache, cache_size
from core.memory import clear_session
import json

router = APIRouter()

class QueryRequest(BaseModel):
    question: str
    session_id: str = "default"
    stream: bool = False

class QueryResponse(BaseModel):
    answer: str
    sql: str
    results: list[dict]
    row_count: int
    time_taken_seconds: float
    sql_error: str | None = None
    from_cache: bool = False

@router.post("/query", response_model=QueryResponse)
async def query_excel(request: Request, body: QueryRequest):
    if not body.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")
    engine = request.app.state.engine
    if engine is None:
        raise HTTPException(status_code=400, detail="No Excel file loaded. Please upload a file first.")
    try:
        result = await run_rag_pipeline(
            query=body.question,
            engine=engine,
            session_id=body.session_id
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/query/stream")
async def query_excel_stream(request: Request, body: QueryRequest):
    """
    Streaming endpoint — returns answer word by word using SSE.
    Frontend receives chunks as they arrive from Gemini.
    """
    engine = request.app.state.engine
    if engine is None:
        raise HTTPException(status_code=400, detail="No Excel file loaded.")

    schema_string = engine.get_schema_string()
    sql = await generate_sql(schema_string, body.question)

    try:
        results = engine.run_query(sql)
    except Exception as e:
        results = []

    async def generate():
        full_answer = ""
        async for chunk in stream_answer(body.question, sql, results):
            full_answer += chunk
            yield f"data: {json.dumps({'chunk': chunk})}\n\n"
        # Send final metadata
        yield f"data: {json.dumps({'done': True, 'sql': sql, 'row_count': len(results)})}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")

@router.delete("/cache")
async def clear_query_cache():
    clear_cache()
    return {"message": "Cache cleared"}

@router.get("/cache/size")
async def get_cache_size():
    return {"cached_queries": cache_size()}

@router.delete("/memory/{session_id}")
async def clear_session_memory(session_id: str):
    clear_session(session_id)
    return {"message": f"Memory cleared for session {session_id}"}
