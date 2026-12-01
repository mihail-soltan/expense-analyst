import asyncio
from typing import Optional

from fastapi import APIRouter, Depends, Form, HTTPException, status
from psycopg import AsyncConnection
from pydantic import EmailStr

from auth.jwt_bearer import get_current_user
from db.dependencies import get_db_connection
from services.assistant import create_assistant
from services.report import generate_and_send_report

router = APIRouter(prefix="/report", tags=["report"])


@router.post("/{workspace_id}/generate")
async def generate_report(
    workspace_id: int,
    current_user: str = Depends(get_current_user),
    email: Optional[EmailStr] = Form(default=None),
    conn: AsyncConnection = Depends(get_db_connection),
):
    recipient_email: Optional[str] = str(email) if email else None

    async with conn.transaction():
        async with conn.cursor() as cur:
            await cur.execute(
                "SELECT set_config('rls.user_id', %s, true)",
                (str(current_user),),
            )
            await cur.execute(
                "SELECT set_config('rls.workspace_id', %s, true)",
                (str(workspace_id),),
            )

            if not recipient_email:
                await cur.execute(
                    "SELECT email FROM users WHERE user_id = %s",
                    (int(current_user),),
                )
                row = await cur.fetchone()
                if not row or not row[0]:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="No recipient email provided and no email found for user",
                    )
                recipient_email = row[0]

        assistant = create_assistant(conn)
        await generate_and_send_report(
            assistant=assistant,
            conn=conn,
            email_recipient=recipient_email,
        )

    return {"status": "ok", "recipient": recipient_email}