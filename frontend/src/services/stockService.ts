import api from '../api/axios';
import { Stock, UserStock } from '../types';

export const stockService = {
  getStocks: async (): Promise<Stock[]> => {
    const response = await api.get<Stock[]>('/stocks');
    return response.data;
  },

  getPortfolio: async (): Promise<UserStock[]> => {
    const response = await api.get<UserStock[]>('/stocks/portfolio');
    return response.data;
  },

  buyStock: async (stockId: number, quantity: number, accountId: number): Promise<any> => {
    const response = await api.post('/stocks/buy', { stockId, quantity, accountId });
    return response.data;
  },

  sellStock: async (userStockId: number, quantity: number, accountId: number): Promise<any> => {
    const response = await api.post('/stocks/sell', { userStockId, quantity, accountId });
    return response.data;
  },
};
