import { createFileRoute, Link } from "@tanstack/react-router";
import { BellRing, Camera, QrCode, ScanEye, ShieldCheck, Smartphone } from "lucide-react";

import heroImage from "@/assets/hero-forest.jpg";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/wildguard/Logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WildGuard AI — Protecting forest villages from wild animals" },
      {
        name: "description",
        content:
          "Turn spare phones into AI wildlife cameras. WildGuard AI spots elephants, tigers, leopards and more, then rings a long alarm on every village phone.",
      },
      { property: "og:title", content: "WildGuard AI — Protecting forest villages from wild animals" },
      {
        property: "og:description",
        content: "AI wildlife cameras and long alarms for villages near the forest.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const steps = [
  {
    icon: QrCode,
    title: "Scan to connect",
    text: "Open the dashboard and scan the QR code with any spare phone. It becomes a forest camera instantly.",
  },
  {
    icon: ScanEye,
    title: "AI watches the forest edge",
    text: "The camera phone takes a photo every few seconds. AI keeps only photos that show wild animals.",
  },
  {
    icon: BellRing,
    title: "Every home is warned",
    text: "Registered phones ring a long, loud alarm with the photo, so families can get to safety in time.",
  },
];

const animals = ["Elephant", "Tiger", "Leopard", "Sloth bear", "Wild boar", "Gaur", "Crocodile", "Cobra", "Hyena", "Wolf"];

function Home() {
  return (
    <div className="min-h-screen">
      <section className="relative isolate overflow-hidden">
        <img
          src={heroImage}
          alt="A wild elephant at the forest edge near a village at night"
          width={1920}
          height={1088}
          className="absolute inset-0 -z-20 h-full w-full object-cover object-right"
        />
        <div className="absolute inset-0 -z-10 bg-hero-overlay" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-fade-bottom" />

        <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <Logo />
          <Button variant="glass" asChild>
            <Link to="/dashboard">Dashboard</Link>
          </Button>
        </header>

        <div className="mx-auto max-w-6xl px-5 pb-28 pt-16 md:pb-40 md:pt-28">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-background/40 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-primary backdrop-blur">
            <span className="size-2 animate-alarm-pulse rounded-full bg-primary" /> Night & day forest watch
          </p>
          <h1 className="mt-6 max-w-2xl text-5xl font-extrabold leading-[1.02] md:text-7xl">
            Eyes on the forest edge. <span className="text-amber-gradient">Alarms for every home.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-foreground/80">
            WildGuard AI turns ordinary phones into smart wildlife cameras that spot elephants, tigers and leopards — and
            warn the whole village before they reach the fields.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button variant="hero" size="xl" asChild>
              <Link to="/dashboard">
                <ShieldCheck /> Open Dashboard
              </Link>
            </Button>
            <Button variant="glass" size="xl" asChild>
              <Link to="/alerts">
                <Smartphone /> Get alerts on this phone
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-3xl font-bold md:text-4xl">How WildGuard keeps your village safe</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {steps.map((s, i) => (
            <div key={s.title} className="relative rounded-3xl border bg-card p-7 shadow-card">
              <span className="absolute right-6 top-5 font-display text-5xl font-extrabold text-muted">0{i + 1}</span>
              <span className="grid size-12 place-items-center rounded-2xl bg-primary/15 text-primary">
                <s.icon className="size-6" />
              </span>
              <h3 className="mt-5 text-xl font-bold">{s.title}</h3>
              <p className="mt-2 text-muted-foreground">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="grid items-center gap-10 rounded-[2rem] border bg-card bg-grid-forest p-8 md:grid-cols-2 md:p-12">
          <div>
            <h2 className="text-3xl font-bold">Only animals. No false alarms from people or cattle.</h2>
            <p className="mt-4 text-muted-foreground">
              The AI ignores villagers, dogs, cows and goats. When a wild animal appears, the photo is saved, the danger
              level is rated, and a long siren rings on every registered phone.
            </p>
            <Button variant="hero" size="lg" className="mt-8" asChild>
              <Link to="/dashboard/connect">
                <Camera /> Connect a camera
              </Link>
            </Button>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {animals.map((a) => (
              <span key={a} className="rounded-full border border-primary/30 bg-background/60 px-4 py-2 text-sm font-semibold">
                {a}
              </span>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-sm text-muted-foreground sm:flex-row">
          <Logo />
          <p>Built to protect people and wildlife living side by side.</p>
        </div>
      </footer>
    </div>
  );
}
