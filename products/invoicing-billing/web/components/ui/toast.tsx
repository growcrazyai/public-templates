"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { Button } from "./button";
import { Icon } from "./icon";

type ToastMessage = { id: number; title: string; description?: string };
const ToastContext = createContext<{
  toast: (message: Omit<ToastMessage, "id">) => void;
} | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<ToastMessage[]>([]);
  const toast = useCallback((message: Omit<ToastMessage, "id">) => {
    const id = Date.now();
    setMessages((current) => [...current, { ...message, id }]);
    window.setTimeout(
      () => setMessages((current) => current.filter((item) => item.id !== id)),
      4_500,
    );
  }, []);
  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-relevant="additions"
        className="fixed right-4 bottom-4 z-50 grid w-[min(24rem,calc(100vw-2rem))] gap-2"
      >
        {messages.map((message) => (
          <div
            key={message.id}
            className="border-border bg-surface text-foreground shadow-dialog flex gap-3 rounded-xl border p-4"
          >
            <Icon
              name="check"
              className="text-success mt-0.5 size-5 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{message.title}</p>
              {message.description ? (
                <p className="text-muted-foreground mt-1 text-sm">
                  {message.description}
                </p>
              ) : null}
            </div>
            <Button
              aria-label="Dismiss notification"
              className="-m-2"
              onClick={() =>
                setMessages((current) =>
                  current.filter((item) => item.id !== message.id),
                )
              }
              size="icon"
              variant="ghost"
            >
              <Icon name="x" className="size-4" />
            </Button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within ToastProvider");
  return context.toast;
}
