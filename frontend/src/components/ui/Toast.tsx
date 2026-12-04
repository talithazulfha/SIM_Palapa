import { createContext, useContext, useState, useCallback} from 'react';
import type { ReactNode } from 'react';

type ToastItem = { id: number; message: string; type: 'success' | 'error' | 'warning'};
type ToastContextType = {
  showToast: (message: string, type?: 'success' | 'error' | 'warning') => void;
};

const ToastContext = createContext<ToastContextType>({ showToast: () => {} });

let counter = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'warning' = 'success' ) => {
    const id = ++counter;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3500);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}