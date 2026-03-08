from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import psycopg2
import psycopg2.extras
import os
from datetime import datetime

app = FastAPI(title="Simple Input API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── DB connection ──────────────────────────────────────────────────────────────
DB_CONFIG = {
    "host":            os.getenv("DB_HOST",     "localhost"),
    "port":            os.getenv("DB_PORT",     "5432"),
    "dbname":          os.getenv("DB_NAME",     "postgres"),
    "user":            os.getenv("DB_USER",     "postgres"),
    "password":        os.getenv("DB_PASSWORD", "balaji"),
    "connect_timeout": 10,
}

def get_conn():
    return psycopg2.connect(**DB_CONFIG)

# ── No init_db() here — schema is managed by Alembic migrations ───────────────

# ── Schemas ────────────────────────────────────────────────────────────────────
class EntryIn(BaseModel):
    name:    str
    email:   str
    message: str

class EntryOut(EntryIn):
    id:         int
    created_at: datetime

# ── Routes ────────────────────────────────────────────────────────────────────
@app.get("/")
def root():
    return {"status": "ok", "message": "API is running"}

@app.post("/entries", response_model=EntryOut, status_code=201)
def create_entry(entry: EntryIn):
    sql = """
        INSERT INTO entries (name, email, message)
        VALUES (%s, %s, %s)
        RETURNING id, name, email, message, created_at
    """
    try:
        with get_conn() as conn:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                cur.execute(sql, (entry.name, entry.email, entry.message))
                row = cur.fetchone()
            conn.commit()
        return dict(row)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/entries", response_model=list[EntryOut])
def list_entries():
    sql = "SELECT id, name, email, message, created_at FROM entries ORDER BY created_at DESC"
    try:
        with get_conn() as conn:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                cur.execute(sql)
                rows = cur.fetchall()
        return [dict(r) for r in rows]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/entries/{entry_id}", status_code=204)
def delete_entry(entry_id: int):
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM entries WHERE id = %s", (entry_id,))
                if cur.rowcount == 0:
                    raise HTTPException(status_code=404, detail="Entry not found")
            conn.commit()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))