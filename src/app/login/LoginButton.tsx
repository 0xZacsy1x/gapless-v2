'use client';

import { signIn } from 'next-auth/react';

export function LoginButton({ callbackUrl }: { callbackUrl: string }) {
  return (
    <button
      type="button"
      onClick={() => signIn('google', { callbackUrl })}
      className="mt-7 inline-flex min-h-[44px] w-full items-center justify-center bg-[#09090B] px-5 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] active:scale-[0.97]"
    >
      Masuk dengan Google
    </button>
  );
}
