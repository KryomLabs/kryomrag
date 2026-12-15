"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Input, LoadingDots } from "@kryomrag/ui";

import { login } from "@/lib/api";
import { setStoredUser, setToken } from "@/lib/auth";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await login({ email, password });
      setToken(response.token);
      setStoredUser(response.user);
      router.push("/");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Login failed.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="space-y-3" onSubmit={submit}>
      <label className="block">
        <span className="mb-1 block text-[11px] font-medium text-muted">
          Email
        </span>
        <Input
          autoComplete="email"
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          required
          type="email"
          value={email}
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-[11px] font-medium text-muted">
          Password
        </span>
        <Input
          autoComplete="current-password"
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Your password"
          required
          type="password"
          value={password}
        />
      </label>

      {error ? <p className="text-[11px] text-danger">{error}</p> : null}

      <Button className="w-full" disabled={loading} type="submit">
        {loading ? <LoadingDots /> : null}
        {loading ? "Signing in..." : "Sign in"}
      </Button>

      <p className="text-center text-[11px] text-muted">
        No account yet?{" "}
        <Link
          className="font-medium text-accent underline underline-offset-2"
          href="/signup"
        >
          Create one
        </Link>
      </p>
    </form>
  );
}
