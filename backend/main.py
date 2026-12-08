import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.logger import logger
from psycopg_pool import AsyncConnectionPool
from routers import rag, auth, report
from core.config import settings
from core.logging_config import setup_logging
dev_host = "0.0.0.0"
@asynccontextmanager
async def lifespan(app: FastAPI):
    # conn_string = f"postgresql://{settings.DB_USER}:{settings.DB_PASSWORD}@{settings.DB_HOST}:{settings.DB_PORT}/{settings.DB_NAME}"
    conn_string = f"postgresql://{settings.DB_USER}:{settings.DB_PASSWORD}@{dev_host}:{settings.DB_PORT}/{settings.DB_NAME}"
    pool = AsyncConnectionPool(conninfo=conn_string, min_size=2, max_size=10)
    await pool.open()
    app.state.pool = pool
    logger.info("Database connection pool opened")
    try:
        yield
    finally:
        await pool.close()
        logger.info("Database connection pool closed")

app = FastAPI(lifespan=lifespan)

app.include_router(rag.router)
app.include_router(auth.router)
app.include_router(report.router)

setup_logging()
logger = logging.getLogger(__name__)

@app.get("/")
def root():
    return {"message": "Expense Analyst Backend is Running"}