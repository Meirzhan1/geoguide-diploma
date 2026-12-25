"""Database connection settings shared by the API and importer."""

import os
from pathlib import Path

import psycopg
from dotenv import load_dotenv
from psycopg.conninfo import make_conninfo
from psycopg.rows import dict_row


REPO_ROOT = Path(__file__).resolve().parents[2]


def connection_string():
    load_dotenv(REPO_ROOT / ".env", override=False)
    explicit = os.getenv("DATABASE_URL")
    if explicit:
        return explicit
    password = os.getenv("POSTGRES_PASSWORD")
    if not password:
        raise RuntimeError("Set DATABASE_URL or POSTGRES_PASSWORD in .env")
    return make_conninfo(
        "",
        host="127.0.0.1",
        port=5433,
        dbname="geoguide",
        user="geoguide",
        password=password,
    )


def connect_database(conninfo=None):
    return psycopg.connect(conninfo or connection_string(), row_factory=dict_row)
