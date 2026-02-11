import api from '../api/axios';
import { TransferTemplate } from '../types';

export const templateService = {
  getTemplates: async (): Promise<TransferTemplate[]> => {
    const response = await api.get<TransferTemplate[]>('/templates');
    return response.data;
  },

  createTemplate: async (data: { name: string; toAccountNumber: string; amount?: number; description?: string }): Promise<TransferTemplate> => {
    const response = await api.post<TransferTemplate>('/templates', data);
    return response.data;
  },

  deleteTemplate: async (id: number): Promise<void> => {
    await api.delete(`/templates/${id}`);
  },
};
