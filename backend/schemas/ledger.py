from datetime import date, datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, Field


class WorkspaceCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)


class WorkspaceOut(BaseModel):
    workspace_id: int
    name: str
    owner_id: int
    created_at: Optional[datetime] = None


class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)


class CategoryOut(BaseModel):
    category_id: int
    workspace_id: int
    name: str


class ExpenseCreate(BaseModel):
    category_id: Optional[int] = None
    date: date
    item: str = Field(..., min_length=1)
    amount: Decimal = Field(..., gt=0)


class ExpenseOut(BaseModel):
    expense_id: int
    user_id: int
    workspace_id: int
    category_id: Optional[int] = None
    date: date
    item: str
    amount: Decimal


class IncomeCreate(BaseModel):
    date: date
    source: str = Field(..., min_length=1)
    amount: Decimal = Field(..., gt=0)
    description: Optional[str] = None
    invoice_id: Optional[str] = None


class IncomeOut(BaseModel):
    income_id: int
    user_id: int
    workspace_id: int
    date: date
    source: str
    amount: Decimal
    description: Optional[str] = None
    invoice_id: Optional[str] = None