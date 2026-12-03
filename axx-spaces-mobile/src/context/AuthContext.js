import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { API_URL } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAuthData();
  }, []);

  const loadAuthData = async () => {
    try {
      const savedToken = await SecureStore.getItemAsync('token');
      const savedUser = await AsyncStorage.getItem('user');

      if (!savedToken) {
        setToken(null);
        setUser(null);
        return;
      }

      // Use the saved session immediately while the server is checked. This
      // keeps the app usable offline but prevents an expired session remaining
      // authenticated after the token is rejected.
      if (savedUser) {
        try { setUser(JSON.parse(savedUser)); } catch (_) { /* ignore invalid cache */ }
      }
      setToken(savedToken);

      try {
        const response = await fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${savedToken}` },
        });

        if (response.status === 401 || response.status === 403) {
          await SecureStore.deleteItemAsync('token');
          await AsyncStorage.removeItem('user');
          setToken(null);
          setUser(null);
          return;
        }

        if (response.ok) {
          const data = await response.json();
          if (data?.user) {
            setUser(data.user);
            await AsyncStorage.setItem('user', JSON.stringify(data.user));
          }
        }
      } catch (validationError) {
        // A temporary network/API outage must not log a valid saved session out.
        console.warn('Could not validate saved session:', validationError.message);
      }
    } catch (error) {
      console.error('Error loading auth data:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password, role = 'member') => {
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, role }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Login failed');
      }

      const { token: newToken, user: userData } = data;
      
      setToken(newToken);
      setUser(userData);
      
      await SecureStore.setItemAsync('token', newToken);
      await AsyncStorage.setItem('user', JSON.stringify(userData));
      
      return { success: true };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: error.message };
    }
  };

  // ── Register a community member (auto-login on success) ─────────────────────
  const registerMember = async ({ name, email, phone, password }) => {
    try {
      const response = await fetch(`${API_URL}/auth/register-member`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      // Server returns a token + user on success → auto login
      if (data.token && data.user) {
        const { token: newToken, user: userData } = data;
        setToken(newToken);
        setUser(userData);
        await SecureStore.setItemAsync('token', newToken);
        await AsyncStorage.setItem('user', JSON.stringify(userData));
        return { success: true, autoLogin: true };
      }

      return { success: true, autoLogin: false };
    } catch (error) {
      console.error('Member registration error:', error);
      return { success: false, error: error.message };
    }
  };

  const register = async (userData) => {
    try {
      const formData = new FormData();
      
      // Add all user data to form data
      Object.keys(userData).forEach(key => {
        if (key !== 'photos') {
          formData.append(key, userData[key]);
        }
      });

      // Handle photo uploads if any
      if (userData.photos && userData.photos.length > 0) {
        userData.photos.forEach((photo, index) => {
          formData.append('workPhotos', {
            uri: photo.uri,
            type: photo.type,
            name: photo.name || `photo_${index}.jpg`,
          });
        });
      }

      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      return { success: true, data };
    } catch (error) {
      console.error('Registration error:', error);
      return { success: false, error: error.message };
    }
  };

  const logout = async () => {
    try {
      await SecureStore.deleteItemAsync('token');
      await AsyncStorage.removeItem('user');
      setToken(null);
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const updateUser = (updatedUserData) => {
    setUser(updatedUserData);
    AsyncStorage.setItem('user', JSON.stringify(updatedUserData));
  };

  const value = {
    user,
    token,
    loading,
    login,
    register,
    registerMember,
    logout,
    updateUser,
    isAuthenticated: !!token,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
