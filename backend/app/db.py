import logging
from contextlib import contextmanager
from typing import Any, Dict, List, Optional

import psycopg2
import psycopg2.extras

from .config import settings

logger = logging.getLogger("pneumonai.db")


@contextmanager
def get_conn():
    conn = psycopg2.connect(settings.DATABASE_URL)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> bool:
    """Initialize PostgreSQL schema for screening history. Returns True if connected."""
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS screening_history (
                        id SERIAL PRIMARY KEY,
                        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                        filename TEXT NOT NULL,
                        model_id TEXT NOT NULL,
                        model_name TEXT NOT NULL,
                        prediction_label TEXT NOT NULL,
                        confidence DOUBLE PRECISION NOT NULL,
                        prob_normal DOUBLE PRECISION NOT NULL,
                        prob_pneumonia DOUBLE PRECISION NOT NULL,
                        inference_time_ms DOUBLE PRECISION NOT NULL,
                        is_demo_mode BOOLEAN NOT NULL DEFAULT FALSE,
                        notes TEXT
                    );
                    CREATE INDEX IF NOT EXISTS idx_screening_created_at
                        ON screening_history (created_at DESC);
                    """
                )
        logger.info("PostgreSQL schema initialized successfully.")
        return True
    except Exception as exc:
        logger.warning("PostgreSQL unavailable during init_db: %s", exc)
        return False


def check_db_health() -> Dict[str, Any]:
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(*) FROM screening_history;")
                count = cur.fetchone()[0]
        return {"connected": True, "total_records": int(count)}
    except Exception as exc:
        return {"connected": False, "error": str(exc)}


def insert_screening_record(record: Dict[str, Any]) -> Optional[int]:
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO screening_history (
                        filename, model_id, model_name, prediction_label,
                        confidence, prob_normal, prob_pneumonia,
                        inference_time_ms, is_demo_mode, notes
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    RETURNING id;
                    """,
                    (
                        record["filename"],
                        record["model_id"],
                        record["model_name"],
                        record["prediction_label"],
                        record["confidence"],
                        record["prob_normal"],
                        record["prob_pneumonia"],
                        record["inference_time_ms"],
                        record.get("is_demo_mode", False),
                        record.get("notes"),
                    ),
                )
                return cur.fetchone()[0]
    except Exception as exc:
        logger.warning("Failed to insert screening record: %s", exc)
        return None


def list_screening_history(limit: int = 50) -> List[Dict[str, Any]]:
    try:
        with get_conn() as conn:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                cur.execute(
                    """
                    SELECT id, created_at, filename, model_id, model_name,
                           prediction_label, confidence, prob_normal, prob_pneumonia,
                           inference_time_ms, is_demo_mode, notes
                    FROM screening_history
                    ORDER BY created_at DESC
                    LIMIT %s;
                    """,
                    (limit,),
                )
                rows = cur.fetchall()
                return [
                    {
                        **dict(r),
                        "created_at": r["created_at"].isoformat() if r["created_at"] else None,
                    }
                    for r in rows
                ]
    except Exception as exc:
        logger.warning("Failed to list screening history: %s", exc)
        return []


def delete_screening_record(record_id: int) -> bool:
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM screening_history WHERE id = %s;", (record_id,))
                return cur.rowcount > 0
    except Exception as exc:
        logger.warning("Failed to delete screening record %s: %s", record_id, exc)
        return False


def clear_screening_history() -> int:
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM screening_history;")
                return cur.rowcount
    except Exception as exc:
        logger.warning("Failed to clear screening history: %s", exc)
        return 0
