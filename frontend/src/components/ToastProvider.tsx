import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

type ToastType = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const CONTAINER_STYLE: React.CSSProperties = {
  position: "fixed",
  top: "24px",
  right: "24px",
  zIndex: 2000,
  display: "flex",
  flexDirection: "column",
  gap: "10px",
  maxWidth: "360px",
};

const baseToastStyle: React.CSSProperties = {
  padding: "12px 14px",
  borderRadius: "10px",
  border: "1px solid",
  boxShadow: "0 8px 20px rgba(0,0,0,0.1)",
  fontSize: "14px",
  lineHeight: 1.4,
};

const getToastStyle = (type: ToastType): React.CSSProperties => {
  if (type === "success") {
    return {
      ...baseToastStyle,
      background: "#ecfdf3",
      color: "#027a48",
      borderColor: "#a6f4c5",
    };
  }

  if (type === "error") {
    return {
      ...baseToastStyle,
      background: "#fef3f2",
      color: "#b42318",
      borderColor: "#fecdca",
    };
  }

  return {
    ...baseToastStyle,
    background: "#eff8ff",
    color: "#175cd3",
    borderColor: "#b2ddff",
  };
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, type: ToastType = "info") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, type }]);

    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 3000);
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div style={CONTAINER_STYLE}>
        {toasts.map((toast) => (
          <div key={toast.id} style={getToastStyle(toast.type)}>
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return context;
}
