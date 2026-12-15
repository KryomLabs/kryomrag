"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button, Input, LoadingDots } from "@kryomrag/ui";

import { acceptInvite, signup } from "@/lib/api";
import { setStoredUser, setToken } from "@/lib/auth";

export function SignupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteToken, setInviteToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("invite");
    setInviteToken(token ?? "");
  }, []);

  const acceptingInvite = Boolean(inviteToken);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = acceptingInvite
        ? await acceptInvite({
            token: inviteToken,
            name,
            password,
          })
        : await signup({
            email,
            name,
            password,
          });

      setToken(response.token);
      setStoredUser(response.user);
      router.push("/");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Signup failed.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="space-y-3" onSubmit={submit}>
      {acceptingInvite ? (
        <div className="rounded-lg border border-accent bg-accent-soft px-3 py-2 text-[11px] leading-relaxed text-accent">
          You are accepting an invite. Your email and role come from the
          invitation.
        </div>
      ) : null}

      <label className="block">
        <span className="mb-1 block text-[11px] font-medium text-muted">
          Name
        </span>
        <Input
          autoComplete="name"
          onChange={(event) => setName(event.target.value)}
          placeholder="Ada Lovelace"
          required
          value={name}
        />
      </label>

      {!acceptingInvite ? (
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
      ) : null}

      <label className="block">
        <span className="mb-1 block text-[11px] font-medium text-muted">
          Password
        </span>
        <Input
          autoComplete="new-password"
          minLength={8}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="At least 8 characters"
          required
          type="password"
          value={password}
        />
      </label>

      {error ? <p className="text-[11px] text-danger">{error}</p> : null}

      <Button className="w-full" disabled={loading} type="submit">
        {loading ? <LoadingDots /> : null}
        {loading
          ? "Creating workspace..."
          : acceptingInvite
            ? "Accept invite"
            : "Create account"}
      </Button>

      {!acceptingInvite ? (
        <p className="text-center text-[10px] leading-relaxed text-subtle">
          The first account becomes the workspace Owner. Additional accounts
          need an invite.
        </p>
      ) : null}

      <p className="text-center text-[11px] text-muted">
        Already have an account?{" "}
        <Link
          className="font-medium text-accent underline underline-offset-2"
          href="/login"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
