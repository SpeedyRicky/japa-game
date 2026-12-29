import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-200/80">404</p>
      <h1 className="text-2xl font-black text-white">This page don japa.</h1>
      <p className="text-sm leading-6 text-zinc-400">It isn&apos;t here. Your game is.</p>
      <Link href="/" className="rounded-full bg-amber-300 px-5 py-2 text-sm font-bold text-zinc-950">Back to the game</Link>
    </main>
  );
}
