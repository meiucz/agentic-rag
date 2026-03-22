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

class ChartRequest(BaseModel):
    question: str
    results: list[dict]

@router.post("/chart-type")
async def detect_chart_type(body: ChartRequest):
    if not body.results or len(body.results) < 2:
        return {"chart": "none", "reason": "Not enough data"}
    cols = list(body.results[0].keys())
    sample = json.dumps(body.results[:5], indent=2)
    prompt = f"""You are a data visualisation expert.
User question: "{body.question}"
Columns: {cols}
Sample data: {sample}
Total rows: {len(body.results)}

Return ONLY a JSON object (no markdown):
{{"chart": "bar"|"line"|"pie"|"scatter"|"none", "xKey": "column for X/labels", "yKey": "numeric column for Y/values", "categoryKey": null, "title": "short title", "trend": "up"|"down"|"flat"|"none", "trendNote": "one sentence or empty", "reason": "why this chart"}}

Rules: bar=comparisons, line=time series, pie=proportions max 8 slices, scatter=correlation, none=not visualisable"""
    try:
        response = model.generate_content(prompt)
        text = re.sub(r"```json|```", "", response.text.strip()).strip()
        return json.loads(text)
    except:
        nums = [k for k,v in body.results[0].items() if isinstance(v,(int,float)) or (isinstance(v,str) and v.replace('.','').replace('-','').isdigit())]
        strs = [k for k,v in body.results[0].items() if isinstance(v,str) and not v.replace('.','').replace('-','').isdigit()]
        if nums and strs:
            return {"chart":"bar","xKey":strs[0],"yKey":nums[0],"categoryKey":None,"title":body.question[:50],"trend":"none","trendNote":"","reason":"Auto-detected"}
        return {"chart":"none","reason":"Could not detect chart type"}
