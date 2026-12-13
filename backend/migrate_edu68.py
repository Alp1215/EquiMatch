from sqlalchemy import text
from database import engine

with engine.begin() as conn:
    conn.execute(text("""
        ALTER TABLE equivalence_request
        ADD COLUMN IF NOT EXISTS student_no VARCHAR(12),
        ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ,
        ADD COLUMN IF NOT EXISTS decided_at TIMESTAMPTZ
    """))

    conn.execute(text("""
        ALTER TABLE request_pair
        ADD COLUMN IF NOT EXISTS source VARCHAR(20)
            NOT NULL DEFAULT 'manual',
        ADD COLUMN IF NOT EXISTS archive_decision VARCHAR(20)
    """))

print("EDU-68 migration completed successfully.")