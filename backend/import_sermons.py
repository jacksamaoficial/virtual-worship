#!/usr/bin/env python3
"""
Importa los 70 sermones desde sermons_seed.json a MySQL en bloques de 10.

Uso:
    python3 import_sermons.py [--dry-run] [--batch-size 10]

Variables de entorno necesarias (o .env en el mismo directorio):
    MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE
"""

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import pymysql
from dotenv import load_dotenv
import os

load_dotenv(Path(__file__).parent / '.env')

MYSQL_HOST     = os.getenv("MYSQL_HOST", "localhost")
MYSQL_PORT     = int(os.getenv("MYSQL_PORT", 3306))
MYSQL_USER     = os.getenv("MYSQL_USER")
MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD")
MYSQL_DATABASE = os.getenv("MYSQL_DATABASE")

INSERT_SQL = """
INSERT INTO sermons
    (sermon_id, sermon_number, year, title, preacher, scripture_reference,
     bible_book, objective, outline, full_text, category, created_at)
VALUES
    (%(sermon_id)s, %(sermon_number)s, %(year)s, %(title)s, %(preacher)s,
     %(scripture_reference)s, %(bible_book)s, %(objective)s, %(outline)s,
     %(full_text)s, %(category)s, %(created_at)s)
ON DUPLICATE KEY UPDATE
    sermon_number      = VALUES(sermon_number),
    year               = VALUES(year),
    title              = VALUES(title),
    preacher           = VALUES(preacher),
    scripture_reference = VALUES(scripture_reference),
    bible_book         = VALUES(bible_book),
    objective          = VALUES(objective),
    outline            = VALUES(outline),
    full_text          = VALUES(full_text),
    category           = VALUES(category)
"""


def load_sermons(seed_file: Path) -> list:
    with open(seed_file, encoding="utf-8") as f:
        return json.load(f)


def insert_batch(cursor, batch: list, now: str, dry_run: bool) -> int:
    rows = [{**s, "created_at": now} for s in batch]
    if dry_run:
        for r in rows:
            print(f"  [DRY-RUN] {r['sermon_id']} — {r['title']}")
        return len(rows)
    cursor.executemany(INSERT_SQL, rows)
    return len(rows)


def main():
    parser = argparse.ArgumentParser(description="Importar sermones a MySQL en bloques")
    parser.add_argument("--dry-run", action="store_true", help="Muestra lo que se haría sin escribir en BD")
    parser.add_argument("--batch-size", type=int, default=10, help="Tamaño del bloque (default: 10)")
    args = parser.parse_args()

    seed_file = Path(__file__).parent / "sermons_seed.json"
    if not seed_file.exists():
        print(f"ERROR: No se encuentra {seed_file}", file=sys.stderr)
        sys.exit(1)

    sermons = load_sermons(seed_file)
    total   = len(sermons)
    now     = datetime.now(timezone.utc).isoformat()

    print(f"Sermones encontrados : {total}")
    print(f"Tamaño de bloque     : {args.batch_size}")
    print(f"Bloques necesarios   : {-(-total // args.batch_size)}")
    print(f"Modo                 : {'DRY-RUN' if args.dry_run else 'REAL'}")
    print("-" * 50)

    if args.dry_run:
        for i in range(0, total, args.batch_size):
            batch = sermons[i:i + args.batch_size]
            bloque = i // args.batch_size + 1
            print(f"\nBloque {bloque} ({i+1}–{min(i+args.batch_size, total)}):")
            insert_batch(None, batch, now, dry_run=True)
        print("\nDRY-RUN completo. Usa sin --dry-run para insertar en la BD.")
        return

    conn = pymysql.connect(
        host=MYSQL_HOST,
        port=MYSQL_PORT,
        user=MYSQL_USER,
        password=MYSQL_PASSWORD,
        database=MYSQL_DATABASE,
        charset="utf8mb4",
        autocommit=False,
    )

    inserted_total = 0
    bloque = 0
    try:
        with conn.cursor() as cursor:
            for i in range(0, total, args.batch_size):
                batch  = sermons[i:i + args.batch_size]
                bloque = i // args.batch_size + 1
                fin    = min(i + args.batch_size, total)
                print(f"Bloque {bloque}: inserting sermones {i+1}–{fin}...", end=" ", flush=True)
                count = insert_batch(cursor, batch, now, dry_run=False)
                conn.commit()
                inserted_total += count
                print(f"OK ({count} registros)")
    except Exception as e:
        conn.rollback()
        print(f"\nERROR en bloque {bloque}: {e}", file=sys.stderr)
        sys.exit(1)
    finally:
        conn.close()

    print("-" * 50)
    print(f"Completado: {inserted_total}/{total} sermones insertados/actualizados.")


if __name__ == "__main__":
    main()
