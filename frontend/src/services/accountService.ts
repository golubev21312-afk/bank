import api from '../api/axios';
import { Account } from '../types';

export const accountService = {
  getAccounts: async (): Promise<Account[]> => {
    const response = await api.get<Account[]>('/accounts');
    return response.data;
  },

  getAccount: async (id: number): Promise<Account> => {
    const response = await api.get<Account>(`/accounts/${id}`);
    return response.data;
  },

  createAccount: async (accountType: string, currency: string): Promise<Account> => {
    const response = await api.post<Account>('/accounts', { accountType, currency });
    return response.data;
  },
};
