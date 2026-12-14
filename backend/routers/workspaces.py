import logging
from fastapi import APIRouter, Depends, HTTPException, status
from psycopg import AsyncConnection, Error

from auth.jwt_bearer import get_current_user
from db.dependencies import get_db_connection
from schemas.ledger import (
    CategoryCreate,
    CategoryOut,
    ExpenseCreate,
    ExpenseOut,
    IncomeCreate,
    IncomeOut,
    WorkspaceCreate,
    WorkspaceOut,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/workspaces", tags=["workspaces"])


async def _apply_rls(
    cur, user_id: str, workspace_id: int | None = None
) -> None:
    await cur.execute(
        "SELECT set_config('rls.user_id', %s, true)",
        (str(user_id),),
    )
    if workspace_id is not None:
        await cur.execute(
            "SELECT set_config('rls.workspace_id', %s, true)",
            (str(workspace_id),),
        )


# --- Workspaces ---


@router.get("", response_model=list[WorkspaceOut])
async def list_workspaces(
    current_user: str = Depends(get_current_user),
    conn: AsyncConnection = Depends(get_db_connection),
):
    async with conn.transaction():
        async with conn.cursor() as cur:
            await _apply_rls(cur, current_user)
            await cur.execute(
                """
                SELECT workspace_id, name, owner_id, created_at
                FROM workspaces
                WHERE deleted_at IS NULL
                ORDER BY created_at ASC
                """
            )
            rows = await cur.fetchall()
    return [
        WorkspaceOut(
            workspace_id=r[0], name=r[1], owner_id=r[2], created_at=r[3]
        )
        for r in rows
    ]


@router.post("", response_model=WorkspaceOut, status_code=status.HTTP_201_CREATED)
async def create_workspace(
    payload: WorkspaceCreate,
    current_user: str = Depends(get_current_user),
    conn: AsyncConnection = Depends(get_db_connection),
):
    user_id = int(current_user)
    try:
        async with conn.transaction():
            async with conn.cursor() as cur:
                await _apply_rls(cur, current_user)
                await cur.execute(
                    """
                    INSERT INTO workspaces (name, owner_id)
                    VALUES (%s, %s)
                    RETURNING workspace_id, name, owner_id, created_at
                    """,
                    (payload.name.strip(), user_id),
                )
                row = await cur.fetchone()
                if not row:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Failed to create workspace",
                    )

    except Error:
        logger.exception("Failed to create workspace for user %s", user_id)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error creating workspace",
        )

    return WorkspaceOut(
        workspace_id=row[0], name=row[1], owner_id=row[2], created_at=row[3]
    )


# --- Categories ---


@router.get("/{workspace_id}/categories", response_model=list[CategoryOut])
async def list_categories(
    workspace_id: int,
    current_user: str = Depends(get_current_user),
    conn: AsyncConnection = Depends(get_db_connection),
):
    async with conn.transaction():
        async with conn.cursor() as cur:
            await _apply_rls(cur, current_user, workspace_id)
            await cur.execute(
                """
                SELECT category_id, workspace_id, name
                FROM categories
                WHERE workspace_id = %s AND deleted_at IS NULL
                ORDER BY name ASC
                """,
                (workspace_id,),
            )
            rows = await cur.fetchall()

    return [
        CategoryOut(category_id=r[0], workspace_id=r[1], name=r[2])
        for r in rows
    ]


@router.post(
    "/{workspace_id}/categories",
    response_model=CategoryOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_category(
    workspace_id: int,
    payload: CategoryCreate,
    current_user: str = Depends(get_current_user),
    conn: AsyncConnection = Depends(get_db_connection),
):
    async with conn.transaction():
        async with conn.cursor() as cur:
            await _apply_rls(cur, current_user, workspace_id)
            await cur.execute(
                """
                INSERT INTO categories (workspace_id, name)
                VALUES (%s, %s)
                RETURNING category_id, workspace_id, name
                """,
                (workspace_id, payload.name.strip()),
            )
            row = await cur.fetchone()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to add category to this workspace",
        )
    return CategoryOut(category_id=row[0], workspace_id=row[1], name=row[2])


# --- Expenses ---


@router.get("/{workspace_id}/expenses", response_model=list[ExpenseOut])
async def list_expenses(
    workspace_id: int,
    current_user: str = Depends(get_current_user),
    conn: AsyncConnection = Depends(get_db_connection),
):
    async with conn.transaction():
        async with conn.cursor() as cur:
            await _apply_rls(cur, current_user, workspace_id)
            await cur.execute(
                """
                SELECT expense_id, user_id, workspace_id, category_id, date, item, amount
                FROM expenses
                WHERE workspace_id = %s AND deleted_at IS NULL
                ORDER BY date DESC, expense_id DESC
                """,
                (workspace_id,),
            )
            rows = await cur.fetchall()

    return [
        ExpenseOut(
            expense_id=r[0],
            user_id=r[1],
            workspace_id=r[2],
            category_id=r[3],
            date=r[4],
            item=r[5],
            amount=r[6],
        )
        for r in rows
    ]


@router.post(
    "/{workspace_id}/expenses",
    response_model=ExpenseOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_expense(
    workspace_id: int,
    payload: ExpenseCreate,
    current_user: str = Depends(get_current_user),
    conn: AsyncConnection = Depends(get_db_connection),
):
    user_id = int(current_user)
    async with conn.transaction():
        async with conn.cursor() as cur:
            await _apply_rls(cur, current_user, workspace_id)
            await cur.execute(
                """
                INSERT INTO expenses (user_id, workspace_id, category_id, date, item, amount)
                VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING expense_id, user_id, workspace_id, category_id, date, item, amount
                """,
                (
                    user_id,
                    workspace_id,
                    payload.category_id,
                    payload.date,
                    payload.item.strip(),
                    payload.amount,
                ),
            )
            row = await cur.fetchone()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to record expense in this workspace",
        )
    return ExpenseOut(
        expense_id=row[0],
        user_id=row[1],
        workspace_id=row[2],
        category_id=row[3],
        date=row[4],
        item=row[5],
        amount=row[6],
    )


# --- Incomes ---


@router.get("/{workspace_id}/incomes", response_model=list[IncomeOut])
async def list_incomes(
    workspace_id: int,
    current_user: str = Depends(get_current_user),
    conn: AsyncConnection = Depends(get_db_connection),
):
    async with conn.transaction():
        async with conn.cursor() as cur:
            await _apply_rls(cur, current_user, workspace_id)
            await cur.execute(
                """
                SELECT income_id, user_id, workspace_id, date, source, amount, description, invoice_id
                FROM incomes
                WHERE workspace_id = %s AND deleted_at IS NULL
                ORDER BY date DESC, income_id DESC
                """,
                (workspace_id,),
            )
            rows = await cur.fetchall()

    return [
        IncomeOut(
            income_id=r[0],
            user_id=r[1],
            workspace_id=r[2],
            date=r[3],
            source=r[4],
            amount=r[5],
            description=r[6],
            invoice_id=r[7],
        )
        for r in rows
    ]


@router.post(
    "/{workspace_id}/incomes",
    response_model=IncomeOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_income(
    workspace_id: int,
    payload: IncomeCreate,
    current_user: str = Depends(get_current_user),
    conn: AsyncConnection = Depends(get_db_connection),
):
    user_id = int(current_user)
    async with conn.transaction():
        async with conn.cursor() as cur:
            await _apply_rls(cur, current_user, workspace_id)
            await cur.execute(
                """
                INSERT INTO incomes (user_id, workspace_id, date, source, amount, description, invoice_id)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                RETURNING income_id, user_id, workspace_id, date, source, amount, description, invoice_id
                """,
                (
                    user_id,
                    workspace_id,
                    payload.date,
                    payload.source.strip(),
                    payload.amount,
                    payload.description,
                    payload.invoice_id,
                ),
            )
            row = await cur.fetchone()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to record income in this workspace",
        )
    return IncomeOut(
        income_id=row[0],
        user_id=row[1],
        workspace_id=row[2],
        date=row[3],
        source=row[4],
        amount=row[5],
        description=row[6],
        invoice_id=row[7],
    )