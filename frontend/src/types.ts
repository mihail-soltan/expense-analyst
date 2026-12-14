export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface User {
  user_id: number;
  username: string;
  email: string;
  role?: string;
  is_active?: boolean;
}

export interface Workspace {
  workspace_id: number;
  name: string;
  owner_id: number;
  created_at?: string;
}

export interface Category {
  category_id: number;
  workspace_id: number;
  name: string;
}

export interface Expense {
  expense_id: number;
  user_id: number;
  workspace_id: number;
  category_id: number | null;
  date: string; // YYYY-MM-DD
  item: string;
  amount: number | string;
}

export interface ExpenseCreate {
  category_id: number | null;
  date: string;
  item: string;
  amount: number;
}

export interface Income {
  income_id: number;
  user_id: number;
  workspace_id: number;
  date: string; // YYYY-MM-DD
  source: string;
  amount: number | string;
  description?: string | null;
  invoice_id?: string | null;
}

export interface IncomeCreate {
  date: string;
  source: string;
  amount: number;
  description?: string;
  invoice_id?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}