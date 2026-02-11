export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

export interface AdminUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: string;
  isBlocked: boolean;
  createdAt: string;
  accountsCount: number;
  totalBalance: number;
}

export interface AdminStats {
  totalUsers: number;
  totalAccounts: number;
  activeAccounts: number;
  systemBalance: number;
  totalTransactions: number;
  transactionVolume: number;
  totalLoans: number;
  activeLoans: number;
  loanVolume: number;
}

export interface AdminTransactionsResponse {
  transactions: Transaction[];
  total: number;
  page: number;
  limit: number;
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
  nickname?: string | null;
  createdAt: string;
}

export interface Transaction {
  id: number;
  accountId: number;
  accountNumber: string;
  currency: string | null;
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

export interface SalaryProject {
  id: number;
  userId: number;
  accountId: number;
  accountNumber: string;
  employerName: string;
  salaryAmount: number;
  payDay: number;
  isActive: boolean;
  createdAt: string;
}

export interface Loan {
  id: number;
  userId: number;
  accountId: number;
  amount: number;
  interestRate: number;
  termMonths: number;
  monthlyPayment: number;
  remainingAmount: number;
  status: string;
  nextPaymentDate: string;
  createdAt: string;
  payments?: LoanPayment[];
}

export interface LoanPayment {
  id: number;
  loanId: number;
  amount: number;
  principal: number;
  interest: number;
  remainingAfter: number;
  paidAt: string;
}

export interface CreditCard {
  id: number;
  cardId: number;
  cardNumber: string;
  cardHolder: string;
  expiryDate: string;
  cardType: string;
  cardStatus: string;
  accountNumber: string;
  accountId: number;
  creditLimit: number;
  usedAmount: number;
  minPayment: number;
  interestRate: number;
  dueDate: string;
  status: string;
}

export interface Payment {
  id: number;
  accountId: number;
  category: string;
  provider: string;
  accountNumber: string;
  amount: number;
  status: string;
  createdAt: string;
}

export interface Stock {
  id: number;
  symbol: string;
  name: string;
  price: number;
  changePercent: number;
  currency: string;
  updatedAt: string;
}

export interface UserStock {
  id: number;
  userId: number;
  accountId: number;
  stockId: number;
  symbol: string;
  name: string;
  quantity: number;
  avgBuyPrice: number;
  currentPrice: number;
  changePercent: number;
  currency: string;
  totalValue: number;
  profitLoss: number;
  createdAt: string;
}

export interface ExchangeRate {
  id: number;
  fromCurrency: string;
  toCurrency: string;
  rate: number;
  updatedAt: string;
}

export interface ChatMessage {
  id: number;
  userId: number;
  senderRole: string;
  senderId: number;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface ChatConversation {
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

export interface TransferTemplate {
  id: number;
  userId: number;
  name: string;
  toAccountNumber: string;
  amount: number | null;
  description: string | null;
  createdAt: string;
}

export interface Announcement {
  id: number;
  adminId?: number;
  title: string;
  message: string;
  isActive?: boolean;
  createdAt: string;
}
