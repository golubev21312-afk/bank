import React, { createContext, useState, useEffect, ReactNode } from 'react';
import { AuthResponse, LoginRequest, RegisterRequest, User } from '../types';
import { authService } from '../services/authService';
import api from '../api/axios';

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  loading: boolean;
}

export const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser && token) {
      setUser(JSON.parse(savedUser));
      // Fetch fresh user data from API to get up-to-date role and id
      api.get('/users/me').then(res => {
        const fresh: User = {
          id: res.data.id,
          email: res.data.email,
          firstName: res.data.firstName,
          lastName: res.data.lastName,
          phone: res.data.phone || '',
          role: res.data.role || 'user',
          createdAt: res.data.createdAt || '',
        };
        setUser(fresh);
        localStorage.setItem('user', JSON.stringify(fresh));
      }).catch(() => {});
    }
    setLoading(false);
  }, [token]);

  const handleAuth = (response: AuthResponse) => {
    const userData: User = {
      id: 0,
      email: response.email,
      firstName: response.firstName,
      lastName: response.lastName,
      phone: '',
      role: response.role || 'user',
      createdAt: '',
    };
    setToken(response.token);
    setUser(userData);
    localStorage.setItem('token', response.token);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const login = async (data: LoginRequest) => {
    const response = await authService.login(data);
    handleAuth(response);
  };

  const register = async (data: RegisterRequest) => {
    const response = await authService.register(data);
    handleAuth(response);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        register,
        logout,
        isAuthenticated: !!token,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
