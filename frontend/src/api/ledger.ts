import { apiClient } from "./client";
import type {
  Category,
  Expense,
  ExpenseCreate,
  Income,
  IncomeCreate,
} from "../types";

export async function fetchCategories(workspaceId: number): Promise<Category[]> {
  const { data } = await apiClient.get<Category[]>(
    `/workspaces/${workspaceId}/categories`
  );
  return data;
}

export async function createCategory(
  workspaceId: number,
  name: string
): Promise<Category> {
  const { data } = await apiClient.post<Category>(
    `/workspaces/${workspaceId}/categories`,
    { name }
  );
  return data;
}

export async function fetchExpenses(workspaceId: number): Promise<Expense[]> {
  const { data } = await apiClient.get<Expense[]>(
    `/workspaces/${workspaceId}/expenses`
  );
  return data;
}

export async function createExpense(
  workspaceId: number,
  payload: ExpenseCreate
): Promise<Expense> {
  const { data } = await apiClient.post<Expense>(
    `/workspaces/${workspaceId}/expenses`,
    payload
  );
  return data;
}

export async function fetchIncomes(workspaceId: number): Promise<Income[]> {
  const { data } = await apiClient.get<Income[]>(
    `/workspaces/${workspaceId}/incomes`
  );
  return data;
}

export async function createIncome(
  workspaceId: number,
  payload: IncomeCreate
): Promise<Income> {
  const { data } = await apiClient.post<Income>(
    `/workspaces/${workspaceId}/incomes`,
    payload
  );
  return data;
}