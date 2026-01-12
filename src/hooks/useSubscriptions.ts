import { useContext } from 'react';
import { SubscriptionContext } from '../context/SubscriptionContext';
import { SubscriptionContextType } from '../types';

export const useSubscriptions = (): SubscriptionContextType => {
  const context = useContext(SubscriptionContext);
  if (!context) {
    throw new Error('useSubscriptions doit être utilisé dans SubscriptionProvider');
  }
  return context;
};
