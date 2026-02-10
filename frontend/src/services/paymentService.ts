import api from '../api/axios';
import { Payment } from '../types';

export const paymentService = {
  getPayments: async (): Promise<Payment[]> => {
    const response = await api.get<Payment[]>('/payments');
    return response.data;
  },

  makePayment: async (data: {
    accountId: number;
    category: string;
    provider: string;
    accountNumber: string;
    amount: number;
  }): Promise<Payment> => {
    const response = await api.post<Payment>('/payments', data);
    return response.data;
  },

  transferByPhone: async (data: {
    fromAccountId: number;
    phone: string;
    amount: number;
    description?: string;
  }): Promise<any> => {
    const response = await api.post('/transfers/by-phone', data);
    return response.data;
  },

  externalTransfer: async (data: {
    accountId: number;
    amount: number;
    bankName: string;
    description?: string;
  }): Promise<void> => {
    await api.post('/external-transfer', data);
  },
};
