"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@kryomrag/ui";

interface KryomLogoProps {
  size?: number;
  className?: string;
  priority?: boolean;
}

export function KryomLogo({
  size = 32,
  className,
  priority = false,
}: KryomLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        aria-label="KryomLabs logo"
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-full bg-black font-semibold text-white",
          className,
        )}
        style={{
          width: size,
          height: size,
          fontSize: Math.max(12, size * 0.4),
        }}
      >
        K
      </span>
    );
  }

  return (
    <Image
      alt="KryomLabs logo"
      className={cn("shrink-0 rounded-full object-cover", className)}
      height={size}
      onError={() => setFailed(true)}
      priority={priority}
      src="/logo.png"
      width={size}
    />
  );
}
