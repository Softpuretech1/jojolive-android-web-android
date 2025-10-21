import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem('authToken') || null);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (token) {
      localStorage.setItem('authToken', token);
      fetchUserDetails();
    } else {
      localStorage.removeItem('authToken');
      setUser(null);
    }
  }, [token]);

  const fetchUserDetails = async () => {
    try {
      if (!token) return;

      const response = await fetch('https://admin.jojolive.in/api/myregistration', {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        logout();
        return;
      }

      const data = await response.json();

      if (data.success) {
        setUser(data.result);
      } else {
        logout();
      }
    } catch (error) {
      console.error('Error fetching user details:', error);
      logout();
    }
  };

  const login = (newToken) => {
    setToken(newToken);
    navigate('/dashboard');
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('authToken');
    navigate('/');
  };

  return (
    <AuthContext.Provider value={{ token, user, login, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
