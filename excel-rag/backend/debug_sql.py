
import asyncio
import os
from core.rag_pipeline import run_rag_pipeline
from core.excel_engine import ExcelEngine

async def test():
    engine = ExcelEngine("data/employees.xlsx")
    query = "How many employees are in each department?"
    res = await run_rag_pipeline(query, engine)
    print(f"SQL: {res['sql']}")
    print(f"Results: {res['results']}")

if __name__ == "__main__":
    asyncio.run(test())
