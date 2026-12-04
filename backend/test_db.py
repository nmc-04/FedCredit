from sqlalchemy import text

try:
    from .database import engine
except ImportError:
    from database import engine

try:
    with engine.connect() as connection:

        result = connection.execute(
            text("SELECT current_database(), version()")
        )

        database_name, version = result.fetchone()

        print("PostgreSQL connection successful!")
        print("Database:", database_name)
        print("Version:", version)

except Exception as error:
    print("Database connection failed!")
    print(error)
