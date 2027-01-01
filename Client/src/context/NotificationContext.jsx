import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);
  const [activeToast, setActiveToast] = useState(null);

  const notify = useCallback((message, type = 'success') => {
    if (!message) return;
    const item = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      message,
      type,
      createdAt: new Date().toISOString(),
      read: false,
    };
    setNotifications((prev) => [item, ...prev].slice(0, 30));
    setActiveToast(item);
  }, []);

  useEffect(() => {
    if (!activeToast) return undefined;
    const timer = setTimeout(() => {
      setActiveToast(null);
    }, 3500);
    return () => clearTimeout(timer);
  }, [activeToast]);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      notify,
      markAllRead,
      clearNotifications,
    }),
    [notifications, unreadCount, notify, markAllRead, clearNotifications]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}

      {/* Brief small toast on the top-right */}
      {activeToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 right-6 z-[9999] flex items-center gap-2.5 rounded-xl border border-[var(--glass-border-strong)] bg-[var(--surface)] px-4 py-3 text-xs font-semibold text-[var(--text-primary)] shadow-2xl max-w-sm"
        >
          {activeToast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-primary)]" />
          )}
          <span className="truncate flex-1">{activeToast.message}</span>
          <button
            type="button"
            onClick={() => setActiveToast(null)}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer bg-transparent border-0 p-0"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    return {
      notifications: [],
      unreadCount: 0,
      notify: () => {},
      markAllRead: () => {},
      clearNotifications: () => {},
    };
  }
  return ctx;
}
