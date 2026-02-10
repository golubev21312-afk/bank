import api from '../api/axios';
import { Card } from '../types';

export const cardService = {
  getCards: async (): Promise<Card[]> => {
    const response = await api.get<Card[]>('/cards');
    return response.data;
  },

  issueCard: async (accountId: number, cardType: string): Promise<Card> => {
    const response = await api.post<Card>('/cards', { accountId, cardType });
    return response.data;
  },

  blockCard: async (cardId: number): Promise<Card> => {
    const response = await api.put<Card>(`/cards/${cardId}/block`);
    return response.data;
  },
};
