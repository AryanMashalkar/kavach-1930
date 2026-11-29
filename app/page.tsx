import Link from "next/link";
import { ArrowIcon, LockIcon, ShieldIcon } from "@/components/icons";
import { AGENTS } from "@/lib/types";

export default function Home() {
  return (
    <>
      <section className="hero-bg text-white">
        <div className="mx-auto max-w-5xl px-4 pb-14 pt-12 sm:pt-20">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#ffc88a]">
            <ShieldIcon width={16} height={16} /> AI shield for Indian families
          </p>
          <h1 className="max-w-2xl text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
            Is that call a <span className="text-[#ffad5c]">digital arrest</span> scam?
          </h1>
          <p lang="hi" className="mt-3 max-w-2xl text-xl font-semibold text-[#ffd6ad]">
            कॉल या मैसेज असली है या ठगी? 20 सेकंड में जानें।
          </p>
          <p className="mt-5 max-w-xl text-base text-white/80 sm:text-lg">
            Give Kavach a suspicious call recording, chat or SMS. It returns a risk verdict, shows the exact sentences that give the scam away, explains it in Hindi or English, and drafts a complaint for helpline 1930.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/analyze" className="btn btn-primary text-lg">
              Check a call / message <ArrowIcon />
            </Link>
          </div>
          <p className="mt-5 flex items-center gap-2 text-sm text-white/70">
            <LockIcon width={16} height={16} /> Nothing you upload is stored.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12">
        <h2 className="text-2xl font-extrabold tracking-tight">Six agents, one verdict you can verify</h2>
        <p className="mt-2 max-w-2xl text-muted">
          Every check runs through a visible pipeline. Evidence quotes are checked word for word against the transcript, so the verdict never rests on invented proof.
        </p>
        <ol className="mt-6 grid gap-3 sm:grid-cols-2">
          {AGENTS.map((a, i) => (
            <li key={a.id} className="card flex items-start gap-3 p-4">
              <span className="num flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent font-extrabold text-accent-ink">{i + 1}</span>
              <div>
                <p className="font-bold">{a.name}</p>
                <p className="text-sm text-muted">{a.blurb}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
