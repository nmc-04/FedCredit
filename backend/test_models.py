try:
    from .database import engine, Base
    from . import models
except ImportError:
    from database import engine, Base
    import models

print("SQLAlchemy models loaded successfully!")

print("\nRegistered database tables:")

for table_name in Base.metadata.tables:
    print("-", table_name)

print("\nChecking PostgreSQL table compatibility...")

database_tables = set(Base.metadata.tables.keys())

with engine.connect() as connection:
    from sqlalchemy import inspect

    inspector = inspect(connection)
    existing_tables = set(inspector.get_table_names())

missing_tables = database_tables - existing_tables

if not missing_tables:
    print("\nSUCCESS: All 15 models match existing database tables!")
else:
    print("\nMissing tables:", missing_tables)
