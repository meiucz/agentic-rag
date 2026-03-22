import os
import shutil
from fastapi import APIRouter, UploadFile, File, HTTPException, Request

router = APIRouter()
UPLOAD_DIR = "data"

@router.post("/upload")
async def upload_excel(request: Request, file: UploadFile = File(...)):
    if not file.filename.endswith((".xlsx", ".xls")):
        raise HTTPException(status_code=400, detail="Only .xlsx or .xls files are supported.")
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    save_path = os.path.join(UPLOAD_DIR, "employees.xlsx")
    with open(save_path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    engine = request.app.state.engine
    engine.reload(save_path)
    return {
        "message": f"File '{file.filename}' uploaded and loaded successfully.",
        "rows": len(engine.df),
        "columns": list(engine.df.columns)
    }
