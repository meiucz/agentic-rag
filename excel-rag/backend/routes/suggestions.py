from fastapi import APIRouter
from pydantic import BaseModel
import google.generativeai as genai
import os, json, re
from dotenv import load_dotenv
from pathlib import Path

load_dotenv(dotenv_path=Path(__file__).resolve().parents[2] / ".env")
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
model = genai.GenerativeModel("gemini-1.5-flash")
router = APIRouter()

class SuggestionRequest(BaseModel):
    question: str
    answer: str

@router.post("/suggestions")
async def get_suggestions(body: SuggestionRequest):
    prompt = f"""A user asked: "{body.question}"
Answer was: "{body.answer[:300]}"
Generate exactly 3 short follow-up questions they might ask next.
Return ONLY a JSON array of 3 strings, nothing else. No markdown.
Example: ["Question 1?", "Question 2?", "Question 3?"]"""
    try:
        response = model.generate_content(prompt)
        text = re.sub(r"```json|```", "", response.text.strip()).strip()
        suggestions = json.loads(text)
        return {"suggestions": suggestions[:3]}
    except:
        return {"suggestions": ["Show top 5 results?", "Break this down by region?", "Compare with another group?"]}
