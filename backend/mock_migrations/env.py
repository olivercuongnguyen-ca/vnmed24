from alembic import context
from app.mock_db import guard, check_target

guard()
from app.core.db import engine

with engine.begin() as conn:
    check_target(conn.exec_driver_sql("select current_database()").scalar_one())
    context.configure(connection=conn)
    with context.begin_transaction():
        context.run_migrations()
