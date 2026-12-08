import asyncio
from fastapi import HTTPException, status
import markdown

from db.db_query import (
    get_monthly_spending_breakdown_by_category,
    get_monthly_total_spending_trend,
    get_overall_category_expense_proportions,
    get_transaction_frequency_vs_avg_spend_size_by_month,
    get_weekly_total_spending_trend,
)
from utils.email_utils import send_monthly_email
from utils.visualizations import Visualizer
import logging
from pathlib import Path
import tempfile

INSTRUCTIONS = """\
You are a financial analyst whose task is to provide an overview for the given query results.
Each of these statistics will be accompanied by a plot generated in matplotlib.
"""

logger = logging.getLogger(__name__)

def generate_charts_in_tempdir(visualizer) -> tuple[tempfile.TemporaryDirectory, list[Path]]:
    tmp_dir = tempfile.TemporaryDirectory(prefix="expense_report_")
    out_dir = Path(tmp_dir.name)

    chart_paths = [
        visualizer.plot_monthly_total_spending_trend(output_dir=out_dir),
        visualizer.plot_weekly_total_spending_trend(output_dir=out_dir),
        visualizer.plot_monthly_spending_breakdown_by_category(output_dir=out_dir),
        visualizer.plot_overall_category_expense_proportions(output_dir=out_dir),
        visualizer.plot_transaction_frequency_vs_avg_spend_size_by_month(output_dir=out_dir),
    ]
    return tmp_dir, [Path(p) for p in chart_paths if p]

async def generate_and_send_report(assistant, conn, email_recipient: str) -> None:
    monthly_trend = await get_monthly_total_spending_trend(conn)
    weekly_trend = await get_weekly_total_spending_trend(conn)
    monthly_by_cat = await get_monthly_spending_breakdown_by_category(conn)
    overall_props = await get_overall_category_expense_proportions(conn)
    freq_vs_avg = await get_transaction_frequency_vs_avg_spend_size_by_month(conn)

    visualizer = Visualizer(
        monthly_trend,
        weekly_trend,
        monthly_by_cat,
        overall_props,
        freq_vs_avg,
    )
    tmp_dir, chart_paths = generate_charts_in_tempdir(visualizer)

    try:
        prompt = f"""
        Please write a brief report for each of the following query results:
        monthly_total_spending_trend: {monthly_trend},
        weekly_total_spending_trend: {weekly_trend},
        monthly_spending_breakdown_by_category: {monthly_by_cat},
        overall_category_expense_proportions: {overall_props},
        transaction_frequency_vs_avg_spend_size_by_month: {freq_vs_avg}
        """

        input_messages = [
            {"type": "user_input", "content": [{"type": "text", "text": prompt}]}
        ]
        output = assistant.llm(input_messages)
        html = markdown.markdown(output.output_text)
        await asyncio.to_thread(send_monthly_email, html, email_recipient, [str(p) for p in chart_paths])
    except Exception as exc:
        logger.exception("Failed to send report email to %s", email_recipient)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Report was generated, but sending the email failed",
        ) from exc
    finally:
        tmp_dir.cleanup()