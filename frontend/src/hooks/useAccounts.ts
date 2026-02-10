import { useState, useEffect, useCallback } from 'react';
import { Account } from '../types';
import { accountService } from '../services/accountService';

export const useAccounts = () => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAccounts = useCallback(async () => {
    try {
      setLoading(true);
      const data = await accountService.getAccounts();
      setAccounts(data);
    } catch (error) {
      console.error('Failed to fetch accounts:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const totalBalance = accounts
    .filter((a) => a.status === 'ACTIVE')
    .reduce((sum, a) => sum + a.balance, 0);

  const balancesByCurrency = accounts
    .filter((a) => a.status === 'ACTIVE')
    .reduce<Record<string, number>>((acc, a) => {
      acc[a.currency] = (acc[a.currency] || 0) + a.balance;
      return acc;
    }, {});

  return { accounts, loading, totalBalance, balancesByCurrency, refetch: fetchAccounts };
};
