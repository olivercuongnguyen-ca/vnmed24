"""Isolated demo data. No connection is made at import time."""
import os


def guard():
    pair = (os.getenv("POSTGRES_HOST"), os.getenv("POSTGRES_DB"))
    if os.getenv("DB_TARGET", "local") != "local" or pair not in {
        ("mock-db", "vnmed24_mock"), ("mock-test", "vnmed24_test")
    }:
        raise ValueError("Refusing non-mock database")


def check_target(name):
    guard()
    if name != os.environ["POSTGRES_DB"]:
        raise ValueError("Database mismatch")
