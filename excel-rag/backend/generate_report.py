
import asyncio
import time
import os
import psutil
import json
import pandas as pd
from core.rag_pipeline import run_rag_pipeline
from core.excel_engine import ExcelEngine

async def benchmark():
    excel_path = "data/employees.xlsx"
    if not os.path.exists(excel_path):
        print("Excel file not found. Creating sample data...")
        from create_sample_data import main as create_data
        create_data()
    
    engine = ExcelEngine(excel_path)
    
    queries = [
        "Show the top 5 countries with the highest GDP_PPP_2024",
        "How many countries are EU members vs non-members?",
        "What is the total Remittances_USD across all countries?",
        "List countries where Remittances_GDP_Pct is greater than 10",
        "Show the average GDP_PPP_2024 for EU members",
        "Find the records for India, United States, and Germany"
    ]
    
    process = psutil.Process(os.getpid())
    results = []
    
    print("Starting benchmark...")
    
    for query in queries:
        start_time = time.time()
        start_mem = process.memory_info().rss / (1024 * 1024)  # MB
        
        try:
            res = await run_rag_pipeline(query, engine)
            elapsed = time.time() - start_time
            end_mem = process.memory_info().rss / (1024 * 1024)  # MB
            
            results.append({
                "question": query,
                "time_taken": round(elapsed, 2),
                "memory_used_mb": round(end_mem - start_mem, 2),
                "total_process_mem_mb": round(end_mem, 2),
                "rows_returned": res.get("row_count", 0),
                "status": "Success"
            })
            print(f"Finished query: {query}")
        except Exception as e:
            results.append({
                "question": query,
                "time_taken": 0,
                "memory_used_mb": 0,
                "status": f"Error: {str(e)}"
            })
            print(f"Error on query: {query}")

    # Generate Report
    report = "# RAG System Performance Report\n\n"
    report += "## Overview\n"
    report += f"- **Dataset**: {excel_path}\n"
    report += f"- **Total Records**: {len(engine.df)}\n"
    report += f"- **Total Queries**: {len(queries)}\n\n"
    
    report += "## Performance Metrics\n\n"
    report += "| Question | Time Taken (s) | Memory Utilized (MB) | Rows Found | Status |\n"
    report += "| :--- | :--- | :--- | :--- | :--- |\n"
    
    for r in results:
        report += f"| {r['question']} | {r['time_taken']} | {r['memory_used_mb']} | {r.get('rows_returned', 0)} | {r['status']} |\n"
    
    avg_time = sum(r['time_taken'] for r in results if r['status'] == 'Success') / len([r for r in results if r['status'] == 'Success'])
    report += f"\n- **Average Response Time**: {avg_time:.2f}s\n"
    
    with open("performance_report.md", "w", encoding="utf-8") as f:
        f.write(report)
    
    print("Report generated: performance_report.md")

if __name__ == "__main__":
    # Add project root to sys.path
    import sys
    sys.path.append(os.getcwd())
    asyncio.run(benchmark())
