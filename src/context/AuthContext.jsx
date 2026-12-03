import React, { createContext, useContext, useState } from 'react';
import { INITIAL_BANKS } from '../data/mockBanks';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  // Start unauthenticated so user sees the Login & Role Selection page first
  const [currentUser, setCurrentUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const login = (role, bankId = null, customName = null) => {
    if (role === 'admin') {
      setCurrentUser({
        id: "admin-master",
        name: customName || "FL Consortium Director",
        email: "fl-governance@consortium.org.in",
        role: "admin",
        bankId: null,
        bankName: null,
        bankCode: null,
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"
      });
    } else {
      const activeId = bankId || "bank-2"; // default to Bank 2 for client demo
      const bankRecord = INITIAL_BANKS.find(b => b.id === activeId) || INITIAL_BANKS[1];

      setCurrentUser({
        id: activeId,
        name: customName || `${bankRecord.name} Chief Risk Officer`,
        email: `risk-node@${bankRecord.code.toLowerCase()}.bank.in`,
        role: "bank",
        bankId: activeId,
        bankName: bankRecord.name,
        bankCode: bankRecord.code,
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80"
      });
    }
    setIsAuthenticated(true);
  };

  const logout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
  };

  const switchBank = (newBankId) => {
    if (currentUser?.role === 'bank') {
      login('bank', newBankId);
    }
  };

  return (
    <AuthContext.Provider value={{ 
      currentUser, 
      isAuthenticated, 
      login, 
      logout, 
      switchBank,
      isAdmin: currentUser?.role === 'admin',
      isBank: currentUser?.role === 'bank'
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
