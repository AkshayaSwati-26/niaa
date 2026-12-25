"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import Frame from "@/components/Frame";
import { Head } from "@/components/UI";
import { timeline } from "@/data/timeline";

const values = [
  ["Made by hand", "No machines, no shortcuts. Every stitch is placed by an artisan."],
  ["Made for you", "A designer guides your fit and choices until delivery."],
  ["Rooted in tradition", "South Indian craft, shaped for how you live today."],
];
const steps = [
  ["Conversation", "We listen to the occasion, colours and embroidery you imagine."],
  ["Design", "A sketch, fabric and measurements, agreed with you."],
  ["Handcrafting", "Your outfit is embroidered and stitched by hand."],
  ["Delivery", "A final check, then it reaches you."],
];

export default function Story() {
  const reduced = useReducedMotion();
  return <Frame><main>
    <Head eyebrow="Our story" title="Where craft meets" em="grace" sub="The care behind each handmade piece, and the people who bring it to life." />
    <section className="grid items-center gap-12 px-6 py-10 md:grid-cols-2 md:gap-20 md:px-16 md:py-20">
      <div className="relative mx-auto aspect-[4/5] w-full max-w-md">
        <div className="absolute inset-0 overflow-hidden rounded-t-[999px] rounded-b-[2rem] border border-gold/35 bg-gradient-to-br from-peach via-orchid/60 to-plum shadow-[0_30px_80px_-42px_#3B1330]">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_35%_30%,rgba(255,255,255,.34),transparent_55%),linear-gradient(to_top,rgba(59,19,48,.3),transparent)]" />
          <span className="absolute inset-x-0 bottom-8 text-center text-[10px] uppercase tracking-[.22em] text-pearl/80">Founder photograph</span>
        </div>
        <div aria-hidden="true" className="absolute -bottom-4 -right-4 aspect-square w-[38%] rounded-full border-[8px] border-pearl bg-gradient-to-br from-rose to-wine shadow-lg md:-right-8" />
      </div>
      <motion.div initial={reduced ? false : { opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: .6 }}>
        <p className="text-xs uppercase tracking-[.25em] text-gold">Our promise</p>
        <h2 className="lux-heading mt-4 max-w-2xl font-serif text-5xl font-light leading-[1.04] md:text-7xl">No machines, <i>no shortcuts.</i></h2>
        <p className="mt-7 max-w-xl text-base leading-relaxed text-plum/80 md:text-lg">Replace this with the founder’s own story: how Niaa began, why Aari, and what you promise every customer. Every outfit is handcrafted, and every client has a designer by their side.</p>
        <p className="mt-5 text-[10px] uppercase tracking-[.18em] text-orchid">Founder story placeholder · replace with Niaa’s words</p>
      </motion.div>
    </section>

    <section className="bg-plum px-6 py-16 text-pearl md:px-16 md:py-20">
      <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-3">{values.map(([title, text], index) => <article key={title} className="border-t border-gold/50 pt-6">
        <p className="font-serif text-5xl text-gold">0{index + 1}</p><h2 className="mt-3 font-serif text-3xl">{title}</h2><p className="mt-3 max-w-sm text-sm leading-relaxed text-pearl/80">{text}</p>
      </article>)}</div>
    </section>

    <section className="px-6 py-20 md:px-16 md:py-28">
      <div className="mx-auto max-w-6xl">
        <p className="text-xs uppercase tracking-[.24em] text-gold">A simple timeline</p>
        <h2 className="lux-heading mt-3 font-serif text-4xl font-light md:text-6xl">A journey, <i>thread by thread.</i></h2>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-plum/70">The milestones below are placeholders. Replace the years and stories with Niaa’s real history.</p>
        <ol className="relative mt-12 grid gap-7 before:absolute before:bottom-8 before:left-[.48rem] before:top-8 before:w-px before:bg-gradient-to-b before:from-gold before:via-gold/55 before:to-transparent md:mt-16 md:gap-9">
          {timeline.map((item, index) => <motion.li key={index} initial={reduced ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .25 }} transition={{ duration: .45, delay: reduced ? 0 : index * .04 }} className="relative grid gap-4 pl-9 md:grid-cols-[9rem_1fr] md:gap-8 md:pl-10">
            <span aria-hidden="true" className="absolute left-0 top-2 h-4 w-4 rounded-full border-[3px] border-gold bg-pearl shadow-[0_0_0_4px_rgba(201,162,75,.14)]" />
            <p className="pt-1 text-sm font-medium uppercase tracking-[.18em] text-deepGold">{item.year}</p>
            <article className="rounded-2xl border border-gold/25 bg-white/45 p-5 shadow-[0_18px_40px_-32px_#3B1330] backdrop-blur-sm md:p-7">
              <h3 className="font-serif text-2xl text-plum md:text-3xl">{item.title}</h3><p className="mt-2 max-w-3xl text-sm leading-relaxed text-plum/75">{item.text}</p>
            </article>
          </motion.li>)}
        </ol>
      </div>
    </section>

    <section className="atelier-surface bg-[linear-gradient(135deg,#fbf6ee,#f5e2e3_55%,#eadfea)] px-6 py-20 md:px-16 md:py-24">
      <div className="mx-auto max-w-7xl"><h2 className="lux-heading font-serif text-4xl font-light md:text-6xl">How a Niaa outfit <i>is born.</i></h2><div className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">{steps.map(([title, text], index) => <article key={title} className="rounded-2xl border border-gold/25 bg-pearl/70 p-6"><p className="font-serif text-4xl text-orchid">0{index + 1}</p><h3 className="mt-3 font-serif text-2xl text-plum">{title}</h3><p className="mt-2 text-sm leading-relaxed text-plum/75">{text}</p></article>)}</div></div>
    </section>

    <section className="px-6 py-16 text-center md:py-20"><p className="font-serif text-3xl text-plum">Let’s make something personal.</p><div className="mt-7 flex flex-wrap justify-center gap-4"><Link href="/bridal" className="rounded-full bg-orchid px-8 py-3 text-xs uppercase tracking-widest text-pearl transition hover:bg-plum focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold">Begin your design</Link><Link href="/shop" className="rounded-full border border-gold px-8 py-3 text-xs uppercase tracking-widest text-plum transition hover:bg-peach/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold">Explore collections</Link></div></section>
  </main></Frame>;
}
