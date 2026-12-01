from dataclasses import dataclass
from db.db_init import get_pg_connection, get_sqlite_connection
from services.rag_helper import LLMCallRecord
import logging
from psycopg import Error

logger = logging.getLogger(__name__)

@dataclass
class Stats:
    total: int
    avg_response_time: float
    total_cost: float
    avg_tokens: float


def row_to_record(row):
    return LLMCallRecord(
        model=row[4],
        prompt=row[6],
        instructions=row[5],
        answer=row[2],
        prompt_tokens=row[6],
        completion_tokens=row[7],
        total_tokens=row[8],
        response_time=row[9],
        cost=row[10],
        timestamp=row[11],
    )

###### Expense stats
async def get_monthly_total_spending_trend(conn):
    async with conn.cursor() as cur:
        try:
            await cur.execute(
                """
                WITH formatted_expenses AS 
                    (SELECT amount, 
				    to_char(date, 'YYYY-mm') AS formatted_date 
                    FROM expenses
                    WHERE deleted_at IS NULL) 
                SELECT formatted_date AS month, ROUND(SUM(amount), 2) AS total_spending FROM formatted_expenses 
                GROUP BY month
                ORDER BY month;
                """
            )
            rows = await cur.fetchall()
            return rows
        except Error:
            logger.exception("Failed to fetch monthly total spending trend")
            raise

async def get_weekly_total_spending_trend(conn):
    async with conn.cursor() as cur:
        try:
            await cur.execute("""
            WITH formatted_expenses AS 
            (SELECT amount, 
                to_char(date, 'IYYY-IW') AS formatted_date FROM expenses
                WHERE deleted_at IS NULL)
                SELECT formatted_date AS week, 
                ROUND(SUM(amount), 2) AS total_spending
                FROM formatted_expenses
                GROUP BY week
                ORDER BY week;
            """)
            rows = await cur.fetchall()
    
            return rows
        except Error:
            logger.exception("Failed to fetch weekly total spending trend")
            raise
            

async def get_monthly_spending_breakdown_by_category(conn):
    async with conn.cursor() as cur:
        try:
            await cur.execute("""
               WITH formatted_expenses AS 
                    (SELECT 
                        amount, 
                        category_id, 
                        to_char(date, 'YYYY-mm')
                    AS formatted_date FROM expenses
                    WHERE deleted_at IS NULL) 

                SELECT 
                    fe.formatted_date AS month, 
                    cat.name AS category, 
                    ROUND(SUM(fe.amount), 2) AS total_spending 
                FROM formatted_expenses fe
				JOIN categories cat 
				ON fe.category_id = cat.category_id
                GROUP BY month, category 
                ORDER BY month, total_spending DESC;
            """)
            rows = await cur.fetchall()

            return rows
        except Error:
            logger.exception("Failed to fetch monthly spending breakdown by category")
            raise

async def get_overall_category_expense_proportions(conn):
    async with conn.cursor() as cur:
        try:
            await cur.execute("""
                SELECT 
		        cat.name AS category, 
		        ROUND(SUM(exp.amount), 2) AS total_spending, 
		        ROUND(100.0 * SUM(exp.amount) / (SELECT SUM(amount) FROM expenses), 2) AS percentage 
                FROM expenses exp
                JOIN categories cat 
                ON exp.category_id = cat.category_id
                WHERE exp.deleted_at IS NULL
                GROUP BY category 
                ORDER BY total_spending DESC;
                """)
            rows = await cur.fetchall()

            return rows
        except Error:
            logger.exception("Failed to fetch overall category expense proportions")
            raise

async def get_transaction_frequency_vs_avg_spend_size_by_month(conn):
    async with conn.cursor() as cur:
        try:
            await cur.execute("""
                WITH formatted_expenses 
                    AS (SELECT 
                            amount, 
                             to_char(date, 'YYYY-mm') AS formatted_date 
                        FROM expenses WHERE deleted_at IS NULL) 

                SELECT 
                    formatted_date AS month,
                    COUNT(*) AS transaction_count, 
                    ROUND(AVG(amount), 2) AS avg_transaction_amount 
                FROM formatted_expenses 
                GROUP BY month 
                ORDER BY month;
                """)
            rows = await cur.fetchall()

            return rows
        except Error:
            logger.exception("Failed to fetch transaction frequency vs average spend size by month")
            raise
    #Transaction Frequency vs. Average Spend Size by Month
###### MONITORING

async def get_conversations(conn, limit=10):
    async with conn.cursor() as cur:
        try:
            await cur.execute(
                """
                SELECT conversation_id, question, answer, model,
                       instructions, prompt,
                       prompt_tokens, completion_tokens, total_tokens,
                       response_time, cost, timestamp
                FROM conversations
                ORDER BY timestamp DESC
                LIMIT %s
                """,
                (limit,),
            )
            rows = await cur.fetchall()
        except Error:
            logger.exception("Failed to fetch conversations")
            raise

    return [row_to_record(row) for row in rows]


async def get_stats(conn):
    async with conn.cursor() as cur:
        try:
            await cur.execute("""
                SELECT 
                    COUNT(*),
                    AVG(response_time),
                    SUM(cost),
                    AVG(total_tokens)
                FROM conversations
            """)
            row = await cur.fetchone()
        except Error:
            logger.exception("Failed to fetch conversation stats")
            raise

    return Stats(
        total=row[0],
        avg_response_time=row[1],
        total_cost=row[2],
        avg_tokens=row[3]
    )

async def get_relevance_stats(conn):
    async with conn.cursor as cur:
        try:
            await cur.execute("""
                SELECT relevance, COUNT(*)
                FROM feedback
                WHERE source = 'judge'
                GROUP BY relevance
            """)
            rows = await cur.fetchall()
        except Error:
            logger.exception("Failed to fetch relevance stats")
            raise
    return dict(rows)

async def get_user_feedback_stats(conn):
    async with conn.cursor as cur:
        try:
            await cur.execute("""
                SELECT
                    SUM(CASE WHEN score > 0 THEN 1 ELSE 0 END),
                    SUM(CASE WHEN score < 0 THEN 1 ELSE 0 END)
                FROM feedback
                WHERE source = 'user'
            """)
            row = await cur.fetchone()
        except Error:
            logger.exception("Failed to fetch user feedback stats")
            raise
    return row