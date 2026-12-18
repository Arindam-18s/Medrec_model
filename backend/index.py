from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes.recs import router as recs_router

app = FastAPI(title="MediRec API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "https://YOUR-APP.vercel.app"],
    allow_methods=["GET"],
    allow_headers=["*"],
)

app.include_router(recs_router, prefix="/api")

@app.get("/api/health")
def health():
    return {"ok": True}