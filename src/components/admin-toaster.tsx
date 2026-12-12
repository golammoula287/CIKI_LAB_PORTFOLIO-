"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type ToastTone = "success" | "error";
type ToastItem = { id: number; message: string; tone: ToastTone };
type ToastState = { success?: string; error?: string };
type ToastFunction = (tone: ToastTone, message: string) => void;

const ToastContext = createContext<ToastFunction>(() => {});

export function AdminToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const sequence = useRef(0);
  const notify = useCallback<ToastFunction>((tone, message) => {
    sequence.current += 1;
    const id = sequence.current;
    setItems((current) => [...current, { id, message, tone }]);
  }, []);

  useEffect(() => {
    if (!items.length) return;
    const firstId = items[0].id;
    const timer = window.setTimeout(() => {
      setItems((current) => current.filter((item) => item.id !== firstId));
    }, 4800);
    return () => window.clearTimeout(timer);
  }, [items]);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="admin-toast-stack" aria-label="Notifications">
        {items.map((item) => (
          <div
            className={`admin-toast ${item.tone}`}
            key={item.id}
            role={item.tone === "error" ? "alert" : "status"}
          >
            <span aria-hidden="true" className="admin-toast-mark">
              {item.tone === "error" ? "!" : "✓"}
            </span>
            <p>{item.message}</p>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() =>
                setItems((current) =>
                  current.filter((toast) => toast.id !== item.id),
                )
              }
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useAdminToast() {
  return useContext(ToastContext);
}

export function useActionToast(state: ToastState) {
  const notify = useAdminToast();
  useEffect(() => {
    if (state.error) notify("error", state.error);
    else if (state.success) notify("success", state.success);
  }, [state, notify]);
}

export function AdminToastTrigger({ message }: { message: string }) {
  const notify = useAdminToast();
  const lastMessage = useRef("");
  useEffect(() => {
    if (!message || lastMessage.current === message) return;
    lastMessage.current = message;
    notify("success", message);
  }, [message, notify]);
  return null;
}
