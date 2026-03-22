import json
import os
import google.generativeai as genai
from dotenv import load_dotenv
from pathlib import Path

load_dotenv(dotenv_path=Path(__file__).resolve().parents[1] / ".env")
genai.configure(api_key=os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY"))
model = genai.GenerativeModel("gemini-2.5-flash")

def build_answer_prompt(user_query: str, sql: str, results: list[dict], history_string: str = "") -> str:
    results_str = json.dumps(results, indent=2)
    history_section = f"\n{history_string}\n" if history_string else ""
    return f"""You are a helpful data assistant.
{history_section}
User Question: "{user_query}"

SQL Query run:
{sql}

Results:
{results_str}

Answer the question clearly using the data. Be specific, use bullet points if needed. Do not mention SQL.

Answer:"""

async def generate_answer(user_query: str, sql: str, results: list[dict], history_string: str = "") -> str:
    if not results:
        return "No data found matching your query. Try rephrasing."
    prompt = build_answer_prompt(user_query, sql, results, history_string)
    response = model.generate_content(prompt)
    return response.text.strip()

async def stream_answer(user_query: str, sql: str, results: list[dict], history_string: str = ""):
    """
    Streams the answer token by token using Gemini streaming.
    Yields text chunks as they arrive.
    """
    if not results:
        yield "No data found matching your query. Try rephrasing."
        return
    prompt = build_answer_prompt(user_query, sql, results, history_string)
    response = model.generate_content(prompt, stream=True)
    for chunk in response:
        if chunk.text:
            yield chunk.text
