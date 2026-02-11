import api from '../api/axios';
import { ChatMessage, ChatConversation } from '../types';

export const chatService = {
  getConversations: async (): Promise<ChatConversation[]> => {
    const response = await api.get<ChatConversation[]>('/chat/conversations');
    return response.data;
  },

  getMessages: async (userId?: number): Promise<ChatMessage[]> => {
    const response = await api.get<ChatMessage[]>('/chat/messages', {
      params: userId ? { userId } : {},
    });
    return response.data;
  },

  sendMessage: async (message: string, userId?: number): Promise<ChatMessage> => {
    const response = await api.post<ChatMessage>('/chat', { message, userId });
    return response.data;
  },

  markRead: async (userId?: number): Promise<void> => {
    await api.put('/chat/read', { userId });
  },

  getUnreadCount: async (): Promise<number> => {
    const response = await api.get<{ count: number }>('/chat/unread');
    return response.data.count;
  },
};
