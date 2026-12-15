"use client";

import {
  createContext,
  useContext,
  type ReactNode,
} from "react";

import type { AuthUser } from "@/lib/types";

const AuthUserContext = createContext<AuthUser | null>(null);

export function AuthUserProvider({
  user,
  children,
}: {
  user: AuthUser | null;
  children: ReactNode;
}) {
  return (
    <AuthUserContext.Provider value={user}>
      {children}
    </AuthUserContext.Provider>
  );
}

export function useAuthUser(): AuthUser | null {
  return useContext(AuthUserContext);
}
