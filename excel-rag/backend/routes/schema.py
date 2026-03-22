from fastapi import APIRouter, Request

router = APIRouter()

@router.get("/schema")
async def get_schema(request: Request):
    engine = request.app.state.engine
    return {
        "columns": engine.get_schema(),
        "row_count": len(engine.df),
        "schema_string": engine.get_schema_string()
    }
