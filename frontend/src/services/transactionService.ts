import api from '../api/axios';
import { Transaction, TransferRequest } from '../types';

export const transactionService = {
  getAccountTransactions: async (accountId: number): Promise<Transaction[]> => {
    const response = await api.get<Transaction[]>(`/accounts/${accountId}/transactions`);
    return response.data;
  },

  getAllTransactions: async (): Promise<Transaction[]> => {
    const response = await api.get<Transaction[]>('/transactions');
    return response.data;
  },

  getRecentTransactions: async (): Promise<Transaction[]> => {
    const response = await api.get<Transaction[]>('/transactions/recent');
    return response.data;
  },

  deposit: async (accountId: number, amount: number, description?: string): Promise<Transaction> => {
    const response = await api.post<Transaction>(`/accounts/${accountId}/deposit`, {
      amount,
      description,
    });
    return response.data;
  },

  withdraw: async (accountId: number, amount: number, description?: string): Promise<Transaction> => {
    const response = await api.post<Transaction>(`/accounts/${accountId}/withdraw`, {
      amount,
      description,
    });
    return response.data;
  },

  transfer: async (data: TransferRequest): Promise<any> => {
    const response = await api.post('/transfers', data);
    return response.data;
  },
};
