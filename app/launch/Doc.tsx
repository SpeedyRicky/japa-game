import Link from "next/link";

/** The layout of the Privacy and Terms pages. */
export function Doc({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main className="doc mx-auto w-full max-w-2xl px-5 py-10 text-[15px] leading-7 text-zinc-300">
      <Link href="/" className="text-sm font-semibold text-amber-200 hover:underline">← Back to the game</Link>
      <h1 className="mt-6 text-3xl font-black text-white">{title}</h1>
      <p className="mt-1 text-xs text-zinc-400">Last updated {updated}</p>
      <div className="mt-6 space-y-4 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-white [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_a]:text-amber-200 [&_a]:underline">
        {children}
      </div>
    </main>
  );
}
