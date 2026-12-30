import React, { createContext, useContext, useState, useCallback } from "react";
import { Alert } from "./Alert";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback(({ message, variant = "info", duration = 4000 }) => {
    const id = Date.now() + Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, variant }]);

    if (duration > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    }
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const success = useCallback((message, duration = 4000) => {
    addToast({ message, variant: "success", duration });
  }, [addToast]);

  const error = useCallback((message, duration = 5000) => {
    addToast({ message, variant: "error", duration });
  }, [addToast]);

  const info = useCallback((message, duration = 4000) => {
    addToast({ message, variant: "info", duration });
  }, [addToast]);

  const warning = useCallback((message, duration = 4500) => {
    addToast({ message, variant: "warning", duration });
  }, [addToast]);

  return (
    <ToastContext.Provider value={{ addToast, removeToast, success, error, info, warning }}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-50 flex flex-col space-y-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((toast) => (
          <div key={toast.id} className="pointer-events-auto shadow-lg animate-fade-in">
            <Alert
              variant={toast.variant}
              onClose={() => removeToast(toast.id)}
            >
              {toast.message}
            </Alert>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

