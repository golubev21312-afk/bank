import api from '../api/axios';
import { Loan } from '../types';

export const loanService = {
  getLoans: async (): Promise<Loan[]> => {
    const response = await api.get<Loan[]>('/loans');
    return response.data;
  },

  getLoan: async (id: number): Promise<Loan> => {
    const response = await api.get<Loan>(`/loans/${id}`);
    return response.data;
  },

  createLoan: async (amount: number, termMonths: number, accountId: number): Promise<Loan> => {
    const response = await api.post<Loan>('/loans', { amount, termMonths, accountId });
    return response.data;
  },

  payLoan: async (id: number, amount?: number): Promise<{ message: string; paid: number; remaining: number }> => {
    const response = await api.post(`/loans/${id}/pay`, amount ? { amount } : {});
    return response.data;
  },

  payoffLoan: async (id: number): Promise<{ message: string; paid: number; remaining: number }> => {
    const response = await api.post(`/loans/${id}/payoff`);
    return response.data;
  },
};
