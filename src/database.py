from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session

from src.models import Base


DATABASE_URL = 'sqlite:///./applications.db'

engine = create_engine(DATABASE_URL)

SessionLocal = sessionmaker(engine,class_=Session,expire_on_commit=False)



async def get_db():
    session =  SessionLocal()
    try:
        yield session
    finally:
        session.close()


async def init_db():
    new_engine = create_engine(DATABASE_URL)
    with new_engine.begin():
        print('Connected')
        Base.metadata.create_all(new_engine)

if __name__ == '__main__':
    init_db()