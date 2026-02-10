export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  email: string;
  firstName: string;
  lastName: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone: string;
}

export interface Account {
  id: number;
  accountNumber: string;
  accountType: string;
  balance: number;
  currency: string;
  status: string;
  createdAt: string;
}

export interface Transaction {
  id: number;
  accountId: number;
  accountNumber: string;
  type: string;
  amount: number;
  balanceAfter: number;
  description: string;
  recipientAccount: string | null;
  createdAt: string;
}

export interface Card {
  id: number;
  accountId: number;
  accountNumber: string;
  cardNumber: string;
  cardHolder: string;
  expiryDate: string;
  cardType: string;
  status: string;
  createdAt: string;
}

export interface TransferRequest {
  fromAccountId: number;
  toAccountNumber: string;
  amount: number;
  description?: string;
}
