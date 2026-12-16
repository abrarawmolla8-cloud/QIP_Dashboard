
from database import engine, Base
import models

# Create all database tables
Base.metadata.create_all(bind=engine)

print("QIP Dashboard database created successfully!")

print("Available tables:")
for table in Base.metadata.sorted_tables:
    print("-", table.name)
