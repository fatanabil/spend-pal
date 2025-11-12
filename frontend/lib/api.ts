import { clearSession } from "./auth";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:8080/api";

const AUTH_ROUTES = ["/login", "/register"];

export interface ApiError {
  status: number;
  message: string;
  details?: unknown;
}

export interface ApiResponse<T> {
  data: T;
  status: number;
}

function resolveToken() {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return localStorage.getItem("token");
  } catch (error) {
    console.warn("Unable to access localStorage", error);
    return null;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = resolveToken();
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");

  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  const contentType = response.headers.get("content-type");
  const isJson = contentType?.includes("application/json");
  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== "undefined") {
        clearSession();
        const currentPath = window.location.pathname;
        if (!AUTH_ROUTES.includes(currentPath)) {
          window.location.href = "/login";
        }
      }
    }

    const error: ApiError = {
      status: response.status,
      message:
        (payload && (payload.message || payload.error)) ||
        "Unexpected error",
      details: payload,
    };
    throw error;
  }

  return {
    data: payload as T,
    status: response.status,
  };
}

export async function apiGet<T>(path: string, init?: RequestInit) {
  return apiFetch<T>(path, { ...init, method: "GET" });
}

export async function apiPost<T, B = unknown>(path: string, body: B) {
  return apiFetch<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function apiPut<T, B = unknown>(path: string, body: B) {
  return apiFetch<T>(path, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export async function apiPatch<T, B = unknown>(path: string, body: B) {
  return apiFetch<T>(path, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function apiDelete<T>(path: string) {
  return apiFetch<T>(path, { method: "DELETE" });
}

// Domain Types --------------------------------------------------------------

export interface SummaryResponse {
  total_income: number;
  total_expense: number;
  balance: number;
}

export interface TransactionDTO {
  ID: number;
  CategoryID: number | null;
  WalletID: number;
  Amount: number;
  Note: string;
  Type: "income" | "expense";
  Date: string;
  CreatedAt: string;
}

export interface Transaction {
  id: number;
  categoryId: number | null;
  walletId: number;
  amount: number;
  note: string;
  type: "income" | "expense";
  date: string;
  createdAt: string;
}

export interface TransactionInput {
  categoryId: number | null;
  walletId: number;
  amount: number;
  note: string;
  type: "income" | "expense";
  date: string;
}

export interface CategoryDTO {
  ID: number;
  Name: string;
  Type: "income" | "expense";
}

export interface Category {
  id: number;
  name: string;
  type: "income" | "expense";
}

export interface CategoryInput {
  name: string;
  type: "income" | "expense";
}

export interface WalletDTO {
  ID: number;
  Name: string;
  Balance: number;
}

export interface Wallet {
  id: number;
  name: string;
  balance: number;
}

export interface WalletInput {
  name: string;
  balance: number;
}

export interface AuthResponse {
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
  };
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

// Serialization helpers -----------------------------------------------------

export function deserializeTransaction(dto: TransactionDTO): Transaction {
  return {
    id: dto.ID,
    categoryId: dto.CategoryID,
    walletId: dto.WalletID,
    amount: dto.Amount,
    note: dto.Note,
    type: dto.Type,
    date: dto.Date,
    createdAt: dto.CreatedAt,
  };
}

export function deserializeCategory(dto: CategoryDTO): Category {
  return {
    id: dto.ID,
    name: dto.Name,
    type: dto.Type,
  };
}

export function deserializeWallet(dto: WalletDTO): Wallet {
  return {
    id: dto.ID,
    name: dto.Name,
    balance: dto.Balance,
  };
}

function serializeTransactionInput(input: TransactionInput) {
  return {
    category_id: input.categoryId,
    wallet_id: input.walletId,
    amount: input.amount,
    note: input.note,
    type: input.type,
    date: input.date,
  };
}

// High-level API helpers ----------------------------------------------------

export async function fetchSummary() {
  const response = await apiGet<{ data: SummaryResponse }>("/reports/summary");
  return response.data.data;
}

export async function fetchTransactions() {
  const response = await apiGet<{ data: TransactionDTO[] }>("/transactions");
  return response.data.data.map(deserializeTransaction);
}

export async function createTransaction(input: TransactionInput) {
  return apiPost("/transactions", serializeTransactionInput(input));
}

export async function updateTransaction(id: number, input: TransactionInput) {
  return apiPut(`/transactions/${id}`, serializeTransactionInput(input));
}

export async function deleteTransaction(id: number) {
  return apiDelete(`/transactions/${id}`);
}

export async function fetchCategories() {
  const response = await apiGet<{ data: CategoryDTO[] }>("/categories");
  return response.data.data.map(deserializeCategory);
}

export async function createCategory(input: CategoryInput) {
  return apiPost("/categories", input);
}

export async function updateCategory(id: number, input: CategoryInput) {
  return apiPut(`/categories/${id}`, input);
}

export async function deleteCategory(id: number) {
  return apiDelete(`/categories/${id}`);
}

export async function fetchWallets() {
  const response = await apiGet<{ data: WalletDTO[] }>("/wallets");
  return response.data.data.map(deserializeWallet);
}

export async function createWallet(input: WalletInput) {
  return apiPost("/wallets", input);
}

export async function updateWallet(id: number, input: WalletInput) {
  return apiPut(`/wallets/${id}`, input);
}

export async function deleteWallet(id: number) {
  return apiDelete(`/wallets/${id}`);
}

export async function login(input: LoginInput) {
  const response = await apiPost<AuthResponse, LoginInput>(
    "/auth/login",
    input
  );
  return response.data;
}

export async function register(input: RegisterInput) {
  const response = await apiPost<AuthResponse, RegisterInput>(
    "/auth/register",
    input
  );
  return response.data;
}

