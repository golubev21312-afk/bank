import api from '../api/axios';
import { ExchangeRate } from '../types';

export const exchangeService = {
  getRates: async (): Promise<ExchangeRate[]> => {
    const response = await api.get<ExchangeRate[]>('/exchange-rates');
    return response.data;
  },

  exchange: async (fromAccountId: number, toAccountId: number, amount: number): Promise<{
    message: string;
    fromAmount: number;
    toAmount: number;
    rate: number;
  }> => {
    const response = await api.post('/exchange', { fromAccountId, toAccountId, amount });
    return response.data;
  },
};
