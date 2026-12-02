import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, inspect

load_dotenv()

db_url = (
    f"mysql+pymysql://{os.getenv('DB_USER')}:"
    f"{os.getenv('DB_PASSWORD')}@"
    f"{os.getenv('DB_HOST')}:"
    f"{os.getenv('DB_PORT')}/"
    f"{os.getenv('DB_NAME')}"
)

engine = create_engine(db_url)
inspector = inspect(engine)
tables = inspector.get_table_names()
print("Tables in database:", tables)

if 'agences' in tables:
    columns = [col['name'] for col in inspector.get_columns('agences')]
    print("Columns in 'agences' table:", columns)
else:
    print("'agences' table NOT found!")
