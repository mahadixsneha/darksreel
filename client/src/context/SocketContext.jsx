import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const socketRef   = useRef(null);
  const [onlineUsers, setOnlineUsers]   = useState({});
  const [unreadCount, setUnreadCount]   = useState(0);
  const [newNotif, setNewNotif]         = useState(null); // latest notification for toast

  useEffect(() => {
    if (!user) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      return;
    }

    // Connect
    const socket = io(import.meta.env.VITE_API_URL || window.location.origin, {
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join', user._id);
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    socket.on('user_online', ({ userId, isOnline }) => {
      setOnlineUsers(prev => ({ ...prev, [userId]: isOnline }));
    });

    // Real-time notification
    socket.on('notification', (notif) => {
      setUnreadCount(prev => prev + 1);
      setNewNotif(notif);

      // Browser push notification
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        const body =
          notif.type === 'like'           ? `${notif.sender?.username} liked your post` :
          notif.type === 'comment'        ? `${notif.sender?.username} commented on your post` :
          notif.type === 'follow'         ? `${notif.sender?.username} started following you` :
          notif.type === 'follow_request' ? `${notif.sender?.username} wants to follow you` :
          notif.type === 'reel_like'      ? `${notif.sender?.username} liked your reel` :
          notif.message || 'New notification';

        try {
          new Notification('MrDevilEx Social', { body, icon: '/icon.svg', tag: notif._id });
        } catch {}
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user?._id]);

  // Request push notification permission
  useEffect(() => {
    if (user && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, [user]);

  const clearUnread   = ()          => setUnreadCount(0);
  const isOnline      = (userId)    => !!onlineUsers[userId];
  const getSocket     = ()          => socketRef.current;

  return (
    <SocketContext.Provider value={{
      socket: socketRef.current,
      getSocket,
      onlineUsers,
      isOnline,
      unreadCount,
      clearUnread,
      newNotif,
    }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
