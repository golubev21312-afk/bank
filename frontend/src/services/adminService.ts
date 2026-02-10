import api from '../api/axios';
import { AdminUser, AdminStats, AdminTransactionsResponse } from '../types';

export const adminService = {
  getUsers: async (): Promise<AdminUser[]> => {
    const response = await api.get<AdminUser[]>('/admin/users');
    return response.data;
  },

  getUser: async (id: number) => {
    const response = await api.get(`/admin/users/${id}`);
    return response.data;
  },

  blockUser: async (id: number, blocked: boolean) => {
    const response = await api.put(`/admin/users/${id}/block`, { blocked });
    return response.data;
  },

  changeRole: async (id: number, role: string) => {
    const response = await api.put(`/admin/users/${id}/role`, { role });
    return response.data;
  },

  getStats: async (): Promise<AdminStats> => {
    const response = await api.get<AdminStats>('/admin/stats');
    return response.data;
  },

  getTransactions: async (page: number = 1, limit: number = 20, search: string = ''): Promise<AdminTransactionsResponse> => {
    const response = await api.get<AdminTransactionsResponse>('/admin/transactions', {
      params: { page, limit, search },
    });
    return response.data;
  },
};
