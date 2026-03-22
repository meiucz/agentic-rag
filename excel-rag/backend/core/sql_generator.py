import re
import os
import google.generativeai as genai
from dotenv import load_dotenv
from pathlib import Path

load_dotenv(dotenv_path=Path(__file__).resolve().parents[1] / ".env")
genai.configure(api_key=os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY"))
model = genai.GenerativeModel("gemini-2.5-flash")

def build_sql_prompt(schema_string: str, user_query: str, history_string: str = "") -> str:
    history_section = f"\n{history_string}\n" if history_string else ""
    return f"""You are a SQL expert. A user has an Excel file loaded as a SQL table.

{schema_string}
{history_section}
The user asks: "{user_query}"

Rules:
- The table name is always `data`
- Use only columns that exist in the schema above
- For text comparisons, use ILIKE for case-insensitive matching
- Return ONLY the SQL query, no explanation, no markdown, no backticks
- If the query cannot be answered, return: SELECT 'NOT_POSSIBLE' AS result

SQL Query:"""

async def generate_sql(schema_string: str, user_query: str, history_string: str = "") -> str:
    prompt = build_sql_prompt(schema_string, user_query, history_string)
    response = model.generate_content(prompt)
    sql = response.text.strip()
    sql = re.sub(r"```sql|```", "", sql).strip()
    return sql
