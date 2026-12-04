import React, { createContext, useState, useEffect, useContext, useRef, useCallback } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { API_URL } from '../services/api';

const SESSION_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes
const LAST_BACKGROUND_KEY = 'lastBackgroundAt';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const backgroundAtRef = useRef(null);
  const appStateRef = useRef(AppState.currentState);

  useEffect(() => {
    loadAuthData();
  }, []);

  const loadAuthData = async () => {
    try {
      const savedToken = await SecureStore.getItemAsync('token');
      const savedUser = await AsyncStorage.getItem('user');
      const lastBgRaw = await AsyncStorage.getItem(LAST_BACKGROUND_KEY);

      if (!savedToken) {
        setToken(null);
        setUser(null);
        return;
      }

      // Enforce 5-minute session timeout if the user stayed out of the app.
      if (lastBgRaw) {
        const elapsed = Date.now() - Number(lastBgRaw);
        if (Number.isFinite(elapsed) && elapsed >= SESSION_TIMEOUT_MS) {
          await SecureStore.deleteItemAsync('token');
          await AsyncStorage.removeItem('user');
          await AsyncStorage.removeItem(LAST_BACKGROUND_KEY);
          setToken(null);
          setUser(null);
          return;
        }
        await AsyncStorage.removeItem(LAST_BACKGROUND_KEY);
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
      await AsyncStorage.removeItem(LAST_BACKGROUND_KEY);
      backgroundAtRef.current = null;
      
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
        await AsyncStorage.removeItem(LAST_BACKGROUND_KEY);
        backgroundAtRef.current = null;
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

  const logout = useCallback(async () => {
    try {
      backgroundAtRef.current = null;
      await SecureStore.deleteItemAsync('token');
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem(LAST_BACKGROUND_KEY);
      setToken(null);
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  }, []);

  // Log the user out if they stay outside the app for more than 5 minutes.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;

      if (prevState === 'active' && (nextState === 'background' || nextState === 'inactive')) {
        if (token) {
          const now = Date.now();
          backgroundAtRef.current = now;
          AsyncStorage.setItem(LAST_BACKGROUND_KEY, String(now)).catch(() => {});
        }
        return;
      }

      if (nextState === 'active' && prevState !== 'active') {
        let bgAt = backgroundAtRef.current;
        if (!bgAt) {
          try {
            const raw = await AsyncStorage.getItem(LAST_BACKGROUND_KEY);
            if (raw) bgAt = Number(raw);
          } catch (_) {}
        }

        if (token && bgAt && Date.now() - bgAt >= SESSION_TIMEOUT_MS) {
          await logout();
        } else {
          backgroundAtRef.current = null;
          AsyncStorage.removeItem(LAST_BACKGROUND_KEY).catch(() => {});
        }
      }
    });

    return () => subscription.remove();
  }, [token, logout]);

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
