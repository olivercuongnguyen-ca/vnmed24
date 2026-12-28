import pytest
from sqlalchemy import text

from app.core.db import build_engine, configure_schema, engine


@pytest.fixture
def cloud(monkeypatch, tmp_path):
    for key, value in {
        "DB_TARGET": "supabase",
        "SUPABASE_PROJECT_REF": "abcdefghijklmnopqrst",
        "SUPABASE_HOST": "aws-0-ap-southeast-1.pooler.supabase.com",
        "SUPABASE_ROLE": "vnmed24_api",
        "SUPABASE_PASSWORD_FILE": str(tmp_path / "password"),
        "SUPABASE_CA_FILE": str(tmp_path / "ca.crt"),
    }.items():
        monkeypatch.setenv(key, value)
    (tmp_path / "password").write_text("demo@:/#%$only")
    (tmp_path / "ca.crt").write_text("test-only")
    return tmp_path


def test_session_pooler(cloud):
    remote = build_engine()
    assert remote.url.username == "vnmed24_api.abcdefghijklmnopqrst"
    assert remote.url.password == "demo@:/#%$only"
    assert remote.url.database == "postgres" and remote.url.port == 5432
    assert remote.url.query["sslmode"] == "verify-full"
    assert remote.url.query["sslrootcert"] == str(cloud / "ca.crt")
    assert "demo@" not in str(remote.url)


@pytest.mark.parametrize("key,value", [
    ("SUPABASE_HOST", "other.example"),
    ("SUPABASE_HOST", "fake.pooler.supabase.com.example.org"),
    ("SUPABASE_PROJECT_REF", ""),
    ("DB_TARGET", "cloud-typo"),
    ("SUPABASE_ROLE", "anon"),
])
def test_no_fallback(cloud, monkeypatch, key, value):
    monkeypatch.setenv(key, value)
    with pytest.raises(ValueError):
        build_engine()


def test_missing_certificate(cloud):
    (cloud / "ca.crt").unlink()
    with pytest.raises(ValueError):
        build_engine()


def test_private_search_path():
    assert engine.url.database == "vnmed24_test"
    isolated = build_engine()
    configure_schema(isolated)
    with isolated.connect() as db:
        assert db.scalar(text("SHOW search_path")) == "vnmed24"
        assert db.scalar(text("SELECT to_regclass('public.users')")) is not None
        assert db.scalar(text("SELECT to_regclass('users')")) is None
    isolated.dispose()
