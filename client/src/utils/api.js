import { io } from 'socket.io-client';

// Production Live Backend URL from Render
const PROD_BACKEND = 'https://ludu-backend-gnid.onrender.com';

// Real API Base URL: VITE_API_URL if configured, otherwise production Render backend when deployed
const API_BASE = import.meta.env.VITE_API_URL || (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' ? PROD_BACKEND : '');

export const getAuthToken = () => localStorage.getItem('ludu_token');
export const setAuthToken = (token) => {
  if (token) localStorage.setItem('ludu_token', token);
  else localStorage.removeItem('ludu_token');
};

/**
 * Real Production API Request Handler
 */
export const apiFetch = async (endpoint, options = {}) => {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 404 || response.status === 405) {
      throw new Error('Backend server endpoint not found. Please ensure the backend server is updated.');
    }
    throw new Error(data.error || `Server Error (${response.status})`);
  }

  return data;
};

// Singleton Real WebSocket Connection
let socketInstance = null;
export const getSocket = (userId = null) => {
  if (!socketInstance) {
    const socketUrl = API_BASE || window.location.origin;

    socketInstance = io(socketUrl, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000
    });

    socketInstance.on('connect', () => {
      console.log('⚡ Real Socket Connected:', socketInstance.id);
      const storedUser = JSON.parse(localStorage.getItem('ludu_user') || 'null');
      if (storedUser?.id) {
        socketInstance.emit('auth', { userId: storedUser.id });
      }
    });

    socketInstance.on('disconnect', (reason) => {
      console.warn('Socket disconnected:', reason);
    });
  }

  if (userId && socketInstance?.connected) {
    socketInstance.emit('auth', { userId });
  }

  return socketInstance;
};
