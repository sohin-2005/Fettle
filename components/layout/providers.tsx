"use client";

import { ThemeProvider } from "@/lib/state/theme";
import { ToastProvider } from "@/components/ui/toast";
import { AuthProvider } from "@/lib/state/auth";
import { AppProvider } from "@/lib/state/store";
import { AppShell } from "./shell";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <AppProvider>
            <AppShell>{children}</AppShell>
          </AppProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
