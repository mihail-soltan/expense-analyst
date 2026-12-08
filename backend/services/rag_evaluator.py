from decimal import Decimal
from datetime import date, datetime
import json
import logging
import time
from typing import Any

import psycopg
from psycopg_pool import ConnectionPool
from services.rag_helper import RAGBase, SQLStringList

logger = logging.getLogger(__name__)

def llm_structured_response(
    llm_client,
    instructions: str,
    input_data: Any,
    schema: dict[str, Any],
    model: str = "gemini-3.5-flash",
    previous_interaction_id: str | None = None,
):
    response = llm_client.interactions.create(
        system_instruction=instructions,
        model=model,
        input=input_data,
        response_format={
            "type": "text",
            "mime_type": "application/json",
            "schema": schema,
        },
        previous_interaction_id=previous_interaction_id,
    )
    output = json.loads(response.output_text)
    return output, response.usage

def llm_structured_retry(
    llm_client,
    instructions: str,
    input_data: Any,
    schema: dict[str, Any],
    model: str = "gemini-3.5-flash",
    previous_interaction_id: str | None = None,
    max_attempts: int = 3,
):
    for attempt in range(max_attempts):
        try:
            return llm_structured_response(
                llm_client=llm_client,
                instructions=instructions,
                input_data=input_data,
                schema=schema,
                model=model,
                previous_interaction_id=previous_interaction_id,
            )
        except Exception:
            logger.warning("Structured LLM call failed on attempt %d/%d", attempt + 1, max_attempts)
            if attempt == max_attempts - 1:
                raise
            time.sleep(2 ** attempt)

def clean_value(value: Any) -> str:
    if value is None:
        return "NULL"
    if isinstance(value, Decimal):
        return format(value.normalize(), "f")
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    return str(value)

def row_matches(llm_row: dict[str, Any], gt_row: dict[str, Any]) -> bool:
    gt_values = [clean_value(v) for v in gt_row.values()]

    for v in llm_row.values():
        cleaned = clean_value(v)
        if cleaned in gt_values:
            gt_values.remove(cleaned)
        else:
            return False

    return True

class RAGEvaluator(RAGBase):
    def __init__(
            self,
            *args,
            pg_conn: psycopg.Connection | None = None,
            pool: ConnectionPool | None = None,
            **kwargs
    ):
        super().__init__(*args, **kwargs)
        self.pg_conn = pg_conn
        self.pool = pool
        self.is_valid: list[int] = []
        self.execution_accuracy_rate_list: list[int] = []
        self.evaluation: dict[str, float | None] = {
            "valid_execution_rate": None,
            "execution_accuracy": None,
        }

    def run_pg_query(self, sql: str) -> list[dict[str, Any]]:
        if self.pool is not None:
            with self.pool.connection() as conn:
                with conn.cursor(row_factory=psycopg.rows.dict_row) as cur:
                    cur.execute(sql)
                    return cur.fetchall()

        conn = self.pg_conn or getattr(self, "conn", None)
        if conn is None:
            raise RuntimeError("No PostgreSQL connection or pool provided to RAGEvaluator")

        with conn.cursor(row_factory=psycopg.rows.dict_row) as cur:
            cur.execute(sql)
            return cur.fetchall()
        
    def is_sql_valid(self, query_list: list[dict[str, Any]])-> tuple[list[int], list[dict[str, Any]]]: 

        is_valid: list[int] = []
        query_results: list[dict[str, Any]] = []
    
        for q in query_list:
            sql = q.get("sql", "")
            try:
                rows = self.run_pg_query(sql)
                query_results.extend(rows)
                is_valid.append(1)
            except psycopg.Error as exc:
                logger.warning("Invalid SQL (%s): %s", sql, exc)
                is_valid.append(0)
    
        return is_valid, query_results

    def get_ground_truth_results(self, query: str) -> list[dict[str, Any]]:
        return self.run_pg_query(query)

    def calculate_stat(self, results: list[int | float]) -> float:
        if not results:
            return 0.0
        return sum(results) / len(results)

    def compare_query_results(self, llm_rows: list[dict], gt_rows: list[dict]) -> int:
        if len(llm_rows) != len(gt_rows):
            return 0

        unmatched_gt = list(gt_rows)
        for llm_row in llm_rows:
            matched_index = None
            for i, gt_row in enumerate(unmatched_gt):
                if row_matches(llm_row, gt_row):
                    matched_index = i
                    break

            if matched_index is None:
                return 0

            unmatched_gt.pop(matched_index)

        return 1

    def flatten_list(self, list):
        return sum(list, [])

    def get_sql_results(self, doc: dict[str, Any]):
        question = doc["question"]
        ground_truth_query = doc["ground_truth_sql"]

        response = self.llm_structured_response(
            question,
            schema=SQLStringList.model_json_schema(),
        )

        output = json.loads(response.output_text)
        query_list = output.get("queries", [])

        is_valid, query_results = self.is_sql_valid(query_list)
        ground_truth_results = self.get_ground_truth_results(ground_truth_query)

        return is_valid, query_results, ground_truth_results

    def evaluate(self, results)-> None:
        
        flat_validity: list[int] = []
        self.execution_accuracy_rate_list = []

        for validity_list, query_result, ground_truth_result in results:
            flat_validity.extend(validity_list)
            question_sql_valid = 1 if (validity_list and all(v == 1 for v in validity_list)) else 0
            if not question_sql_valid:
                self.execution_accuracy_rate_list.append(0)
                continue

            score = self.compare_query_results(query_result, ground_truth_result)
            self.execution_accuracy_rate_list.append(score)

        self.is_valid = flat_validity
        self.evaluation["valid_execution_rate"] = self.calculate_stat(self.is_valid)
        self.evaluation["execution_accuracy"] = self.calculate_stat(self.execution_accuracy_rate_list)