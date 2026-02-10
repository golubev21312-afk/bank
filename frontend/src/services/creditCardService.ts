import api from '../api/axios';
import { CreditCard } from '../types';

export const creditCardService = {
  getCreditCards: async (): Promise<CreditCard[]> => {
    const response = await api.get<CreditCard[]>('/credit-cards');
    return response.data;
  },

  issueCreditCard: async (accountId: number, limit: number): Promise<CreditCard> => {
    const response = await api.post<CreditCard>('/credit-cards', { accountId, limit });
    return response.data;
  },

  payDebt: async (id: number, amount: number): Promise<{ message: string; paid: number; remainingDebt: number }> => {
    const response = await api.post(`/credit-cards/${id}/pay`, { amount });
    return response.data;
  },

  spend: async (id: number, amount: number, description?: string): Promise<any> => {
    const response = await api.post(`/credit-cards/${id}/spend`, { amount, description });
    return response.data;
  },
};
