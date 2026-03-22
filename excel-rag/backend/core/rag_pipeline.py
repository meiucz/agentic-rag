"""
rag_pipeline.py
---------------
Full pipeline with:
- Caching: identical questions skip Gemini
- Memory: last 5 Q&As sent as context
- Chunking: large Excel files processed in chunks
"""
from core.excel_engine import ExcelEngine
from core.sql_generator import generate_sql
from core.answer_generator import generate_answer
from core.cache import get_cached, set_cached
from core.memory import build_history_string, add_turn
import time


async def run_rag_pipeline(query: str, engine: ExcelEngine, session_id: str = "default") -> dict:
    start = time.time()

    # ── STEP 1: Check cache first ──────────────────────────────
    cached = get_cached(query)
    if cached:
        cached["from_cache"] = True
        cached["time_taken_seconds"] = 0.0
        return cached

    # ── STEP 2: Get schema + conversation history ──────────────
    schema_string = engine.get_schema_string()
    history_string = build_history_string(session_id)

    # ── STEP 3: Generate SQL (with memory context) ─────────────
    sql = await generate_sql(schema_string, query, history_string)

    # ── STEP 4: Run SQL on Excel ───────────────────────────────
    try:
        results = engine.run_query(sql)
        sql_error = None
    except ValueError as e:
        results = []
        sql_error = str(e)

    # ── STEP 5: Generate Answer (with memory context) ──────────
    if sql_error:
        answer = f"I was unable to run the query due to an error: {sql_error}"
    else:
        answer = await generate_answer(query, sql, results, history_string)

    # ── STEP 6: Save to memory ─────────────────────────────────
    add_turn(session_id, query, sql, answer)

    elapsed = round(time.time() - start, 2)

    result = {
        "answer": answer,
        "sql": sql,
        "results": results,
        "row_count": len(results),
        "time_taken_seconds": elapsed,
        "sql_error": sql_error,
        "from_cache": False
    }

    # ── STEP 7: Cache the result ───────────────────────────────
    if not sql_error:
        set_cached(query, result)

    return result
