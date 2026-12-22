"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { ArrowRight, ArrowUpRight, Search } from "lucide-react";
import ApproachConstellation from "./ApproachConstellation";

gsap.registerPlugin(ScrollTrigger);

const SOURCES_MARQUEE = [
  "OpenAlex · 250M+ Works",
  "arXiv Preprints",
  "Semantic Scholar Graph",
  "Crossref DOI Registry",
  "Hugging Face Datasets",
  "OpenML Benchmarks",
  "Zenodo Scientific Archives",
  "Figshare Public API",
  "Harvard Dataverse",
  "Google Scholar Link-Out",
];

const SHOWCASE_DOMAINS = [
  {
    id: "det",
    label: "Object Detection",
    query: "object detection",
    summary: "Real-time detectors, region-based backbones, attention sets, and multi-stage ensembles separated automatically from retrieved abstracts.",
    buckets: [
      { idx: "01", name: "YOLO & Single-Stage Detectors", desc: "Anchor-free and real-time one-stage architectures tuned for throughput.", tag: "Real-time", color: "#E06A4B" },
      { idx: "02", name: "CNN & Two-Stage Backbones", desc: "Faster R-CNN, ResNet, and feature-pyramid convolutional extractors.", tag: "Region-based", color: "#5CC4A8" },
      { idx: "03", name: "Transformer & DETR Families", desc: "End-to-end set-prediction models leveraging self-attention.", tag: "Attention", color: "#80A6D6" },
      { idx: "04", name: "Hybrid & Multi-Modal Fusion", desc: "Combined LiDAR-RGB pipelines, ensembles, and distillation stacks.", tag: "Composite", color: "#DFA958" },
    ],
  },
  {
    id: "cool",
    label: "Battery Cooling",
    query: "battery cooling",
    summary: "Thermal management literature organized by physical heat-transfer mechanism rather than publisher or year.",
    buckets: [
      { idx: "01", name: "Liquid & Immersion Cooling", desc: "Cold plates, microchannel arrays, nanofluids, and dielectric immersion.", tag: "Active", color: "#80A6D6" },
      { idx: "02", name: "Phase Change Materials (PCM)", desc: "Latent-heat paraffin matrices and expanded-graphite composites.", tag: "Passive", color: "#E06A4B" },
      { idx: "03", name: "Air & Ducted Ventilation", desc: "Forced convection channels, spacing layouts, and passive finned sinks.", tag: "Convection", color: "#5CC4A8" },
      { idx: "04", name: "Heat Pipes & Two-Phase Loops", desc: "Vapor chambers, thermosiphons, and hotspot spreading assemblies.", tag: "Two-phase", color: "#DFA958" },
    ],
  },
  {
    id: "med",
    label: "Medical Imaging",
    query: "medical image classification",
    summary: "Clinical diagnostics research segmented by model family, pretraining paradigm, and validation design.",
    buckets: [
      { idx: "01", name: "CNN & Convolutional Backbones", desc: "DenseNet, ResNet, EfficientNet, and U-Net radiographic encoders.", tag: "Spatial", color: "#5CC4A8" },
      { idx: "02", name: "Vision Transformers", desc: "ViT, Swin, and hybrid patch-attention architectures for CT/MRI scans.", tag: "Global context", color: "#80A6D6" },
      { idx: "03", name: "Transfer Learning & Few-Shot", desc: "Domain adaptation and self-supervised pretraining for scarce labels.", tag: "Low-label", color: "#E06A4B" },
      { idx: "04", name: "Ensemble & Multi-View Models", desc: "Multi-plane clinical fusion combining frontal, lateral, and tabular cues.", tag: "Fusion", color: "#DFA958" },
    ],
  },
];

const QUICK_TOPICS = [
  "object detection",
  "battery cooling",
  "solar car",
  "wireless charging",
  "medical image classification",
];

const TOOLKIT_LEDGER = [
  {
    num: "01",
    title: "Side-by-Side Comparison Matrix",
    desc: "Pin up to four papers into the floating comparison tray to inspect authors, venues, citation counts, approach labels, and abstracts in one aligned table.",
    href: "/research?q=object+detection",
  },
  {
    num: "02",
    title: "Instant Citation Export",
    desc: "Format any paper—or an entire compared batch—into BibTeX, APA 7th, IEEE, MLA 9th, or RIS with one click and download ready-to-paste files.",
    href: "/research?q=battery+cooling",
  },
  {
    num: "03",
    title: "Collections & Reading Notes",
    desc: "Group saved papers into custom named collections and keep private, persistent notes linked directly to each paper detail folio.",
    href: "/library",
  },
  {
    num: "04",
    title: "Publication Timeline & Insights",
    desc: "Visualize publication velocity, open-access share, and recurring concepts computed directly from your live search batch.",
    href: "/research?q=solar+car",
  },
  {
    num: "05",
    title: "Cached 14-Section Explanations",
    desc: "Structured student-friendly breakdowns strictly grounded in available text—never inventing missing metrics—cached locally for instant recall.",
    href: "/about#summaries",
  },
];

const DATASET_ARCHIVES = [
  { code: "HF", name: "Hugging Face Datasets", scope: "NLP, Vision, Audio, Multimodal", href: "/datasets?q=bone+fracture" },
  { code: "OM", name: "OpenML", scope: "Reproducible Tabular Benchmarks", href: "/datasets?q=diabetes" },
  { code: "ZN", name: "Zenodo", scope: "CERN OpenAIRE Scientific Archives", href: "/datasets?q=battery" },
  { code: "FG", name: "Figshare", scope: "DOI-Backed Supplementary Data", href: "/datasets?q=solar" },
  { code: "HD", name: "Harvard Dataverse", scope: "University Research Repositories", href: "/datasets?q=climate" },
];

export default function LandingPageClient() {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const [query, setQuery] = useState("");
  const [activeDomainIdx, setActiveDomainIdx] = useState(0);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim() || "object detection";
    router.push(`/research?q=${encodeURIComponent(q)}`);
  };

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    // Refined damped smooth scrolling strictly on the editorial landing page
    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      // Top scroll progress hairline
      if (progressRef.current) {
        gsap.fromTo(
          progressRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              trigger: rootRef.current,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.25,
            },
          }
        );
      }

      // Hero entrance choreography (never permanently hidden)
      gsap.from(".pb-hero-line", {
        yPercent: 28,
        opacity: 0,
        duration: 0.9,
        stagger: 0.09,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });

      gsap.from(".pb-hero-side", {
        y: 26,
        opacity: 0,
        duration: 0.95,
        delay: 0.22,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });

      // Scroll reveals for chapter headings
      gsap.utils.toArray<HTMLElement>(".pb-reveal").forEach((el) => {
        gsap.from(el, {
          y: 28,
          opacity: 0,
          duration: 0.78,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 86%",
            once: true,
          },
        });
      });

      // SVG editorial schematic stroke draws
      gsap.utils.toArray<SVGGeometryElement>(".pb-draw-path").forEach((path) => {
        const len = path.getTotalLength?.() || 220;
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(path, {
          strokeDashoffset: 0,
          duration: 1.25,
          ease: "power2.out",
          scrollTrigger: {
            trigger: path,
            start: "top 88%",
            once: true,
          },
        });
      });

      // Staggered toolkit ledger rows
      gsap.from(".pb-ledger-row", {
        y: 20,
        opacity: 0,
        duration: 0.65,
        stagger: 0.07,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".pb-ledger-list",
          start: "top 82%",
          once: true,
        },
      });
    }, rootRef);

    // Refresh after web fonts settle
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  const activeDomain = SHOWCASE_DOMAINS[activeDomainIdx];

  return (
    <div ref={rootRef} className="relative bg-paper text-ink">
      {/* Scroll progress hairline */}
      <div
        ref={progressRef}
        aria-hidden="true"
        className="fixed left-0 top-16 z-50 h-[2px] w-full origin-left bg-vermilion"
        style={{ transform: "scaleX(0)" }}
      />

      {/* ==================== HERO: ASYMMETRIC EDITORIAL MONOGRAPH ==================== */}
      <section className="relative border-b border-ink">
        <div className="mx-auto grid max-w-editorial grid-cols-1 gap-10 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-10 lg:py-20">
          {/* Left Typographic Composition */}
          <div className="lg:col-span-7">
            <div className="pb-hero-line mb-6 flex flex-wrap items-center gap-3">
              <span className="meta-label border border-ink bg-plate px-2.5 py-1 text-ink">
                Open Scientific Workspace
              </span>
              <span className="meta-label text-ink-muted">
                04 Paper Indices · 05 Dataset Archives
              </span>
            </div>

            <h1 className="display-hero text-ink">
              <span className="pb-hero-line block">Every topic,</span>
              <span className="pb-hero-line block">
                sorted into its <em className="italic text-vermilion">real</em>
              </span>
              <span className="pb-hero-line block">approaches.</span>
            </h1>

            <p className="pb-hero-line measure mt-7 text-[15px] leading-relaxed text-ink-muted sm:text-[17px]">
              PaperBuckets queries OpenAlex, arXiv, Semantic Scholar, and Crossref in parallel,
              deduplicates results, segregates papers into dynamic sub-approach buckets, and pairs
              literature with real machine learning datasets.
            </p>

            {/* Primary Live Search Form */}
            <form
              onSubmit={handleSearch}
              className="pb-hero-line mt-9 flex flex-col border border-ink bg-plate sm:flex-row"
            >
              <label htmlFor="hero-search" className="sr-only">
                Search any research topic
              </label>
              <div className="relative flex flex-1 items-center">
                <Search className="pointer-events-none ml-4 h-4 w-4 shrink-0 text-ink-muted" />
                <input
                  id="hero-search"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search a topic (e.g. battery cooling)…"
                  className="w-full bg-transparent px-3 py-4 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none sm:text-[15px]"
                />
              </div>
              <button
                type="submit"
                className="btn-wipe flex items-center justify-center gap-2 border-t border-ink bg-ink px-7 py-4 text-xs font-semibold uppercase tracking-widest text-paper transition sm:border-l sm:border-t-0"
              >
                Explore
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>

            {/* Quick topic chips */}
            <div className="pb-hero-line mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="meta-label text-[10px] text-ink-muted">Try live:</span>
              {QUICK_TOPICS.map((topic) => (
                <Link
                  key={topic}
                  href={`/research?q=${encodeURIComponent(topic)}`}
                  className="link-ink font-mono text-[11px] text-ink transition hover:text-vermilion"
                >
                  {topic}
                </Link>
              ))}
            </div>
          </div>

          {/* Right Signature Interactive Centerpiece */}
          <div className="pb-hero-side lg:col-span-5">
            <ApproachConstellation
              onSelectQuery={(q) => router.push(`/research?q=${encodeURIComponent(q)}`)}
            />
          </div>
        </div>
      </section>

      {/* ==================== SOURCES INDEX MARQUEE ==================== */}
      <div
        className="pb-marquee-wrap overflow-hidden border-b border-rule bg-ledger py-3.5"
        aria-label="Integrated open academic and dataset sources"
      >
        <div className="pb-marquee-track flex items-center gap-10">
          {[...SOURCES_MARQUEE, ...SOURCES_MARQUEE].map((src, i) => (
            <span
              key={i}
              className="meta-label flex shrink-0 items-center gap-3 text-ink-muted"
            >
              <span className="h-1 w-1 bg-vermilion" aria-hidden="true" />
              {src}
            </span>
          ))}
        </div>
      </div>

      {/* ==================== CHAPTER I: OBSIDIAN INK — APPROACH SEGREGATION ==================== */}
      <section className="border-b border-ink bg-obsidian text-paper">
        <div className="mx-auto max-w-editorial px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
            <div className="pb-reveal lg:col-span-7">
              <span className="meta-label text-[#e06a4b]">Chapter I · Dynamic Taxonomy</span>
              <h2 className="display-chapter mt-3 text-paper">
                A flat list hides the <em className="italic">method.</em> We surface the structure.
              </h2>
            </div>
            <div className="pb-reveal lg:col-span-5">
              <p className="measure text-sm leading-relaxed text-paper/70 sm:text-[15px]">
                Instead of fixed subject folders, PaperBuckets inspects retrieved titles,
                abstracts, and concepts to form orthogonal sub-approach buckets—letting one paper
                live in multiple buckets and routing uncertain matches to an explicit fallback.
              </p>
            </div>
          </div>

          {/* Interactive Domain Switcher */}
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-y border-[#2d312e] py-4">
            <div className="flex flex-wrap gap-2">
              {SHOWCASE_DOMAINS.map((d, i) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setActiveDomainIdx(i)}
                  className={`border px-4 py-2 font-mono text-[11px] uppercase tracking-wider transition ${
                    i === activeDomainIdx
                      ? "border-[#e06a4b] bg-[#e06a4b] text-white"
                      : "border-[#383d39] text-paper/75 hover:border-paper/60 hover:text-paper"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
            <Link
              href={`/research?q=${encodeURIComponent(activeDomain.query)}`}
              className="link-ink meta-label text-[#e06a4b]"
            >
              Search “{activeDomain.label}” live <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <p className="mt-6 max-w-2xl text-xs text-paper/55 font-mono">
            {activeDomain.summary}
          </p>

          {/* Editorial Horizontal Index Plates (NO repetitive rounded icon boxes!) */}
          <div className="mt-8 grid grid-cols-1 divide-y divide-[#2d312e] border-y border-[#2d312e] md:grid-cols-2 md:divide-y-0">
            {activeDomain.buckets.map((b, i) => (
              <Link
                key={`${activeDomain.id}-${b.idx}`}
                href={`/research?q=${encodeURIComponent(activeDomain.query)}`}
                className={`group flex flex-col justify-between p-6 transition-colors hover:bg-[#191c1a] sm:p-8 ${
                  i % 2 === 1 ? "md:border-l md:border-[#2d312e]" : ""
                } ${i >= 2 ? "md:border-t md:border-[#2d312e]" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs" style={{ color: b.color }}>
                    BUCKET {b.idx}
                  </span>
                  <span className="meta-label border border-[#383d39] px-2 py-0.5 text-[10px] text-paper/70">
                    {b.tag}
                  </span>
                </div>
                <div className="mt-8">
                  <h3 className="font-display text-2xl text-paper transition-colors group-hover:text-[#f5c8bb] sm:text-3xl">
                    {b.name}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-paper/65">{b.desc}</p>
                </div>
                <div className="mt-6 flex items-center justify-between text-xs text-paper/50">
                  <span className="font-mono">Illustrative approach cluster</span>
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#e06a4b]" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== CHAPTER II: THREE MODES OF READING ==================== */}
      <section className="border-b border-ink bg-paper">
        <div className="mx-auto max-w-editorial px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
          <div className="pb-reveal grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-6">
              <span className="meta-label text-vermilion">Chapter II · Reading Architecture</span>
              <h2 className="display-chapter mt-3">
                Three ways to inspect every paper.
              </h2>
            </div>
            <div className="lg:col-span-6 lg:text-right">
              <p className="ml-auto max-w-md text-sm leading-relaxed text-ink-muted">
                No dead links, no paywall workarounds, no invented conclusions—just honest source
                handling calibrated to what each publisher legally exposes.
              </p>
            </div>
          </div>

          <div className="mt-12 divide-y divide-rule border-y border-ink">
            {/* Row 01 */}
            <div className="pb-reveal grid grid-cols-1 items-center gap-8 py-10 md:grid-cols-12">
              <div className="md:col-span-1">
                <span className="font-display text-4xl text-vermilion">01</span>
              </div>
              <div className="md:col-span-6">
                <h3 className="display-sub">View Paper on Web</h3>
                <p className="measure mt-2 text-sm leading-relaxed text-ink-muted">
                  Direct, transparent link to the authoritative DOI resolver, arXiv landing page,
                  or publisher portal in a new tab—preserving original attribution at all times.
                </p>
              </div>
              <div className="md:col-span-5 flex justify-start md:justify-end">
                <svg viewBox="0 0 260 88" className="h-20 w-full max-w-[260px]" aria-hidden="true">
                  <rect className="pb-draw-path" x="6" y="14" width="96" height="60" fill="none" stroke="#141615" strokeWidth="1.2" />
                  <line className="pb-draw-path" x1="18" y1="32" x2="86" y2="32" stroke="#52554f" strokeWidth="1" />
                  <line className="pb-draw-path" x1="18" y1="46" x2="72" y2="46" stroke="#52554f" strokeWidth="1" />
                  <line className="pb-draw-path" x1="102" y1="44" x2="162" y2="44" stroke="#C44323" strokeWidth="1.5" />
                  <polyline className="pb-draw-path" points="154,36 164,44 154,52" fill="none" stroke="#C44323" strokeWidth="1.5" />
                  <rect className="pb-draw-path" x="166" y="14" width="88" height="60" fill="none" stroke="#1B5E52" strokeWidth="1.2" />
                  <text x="210" y="48" textAnchor="middle" fill="#1B5E52" fontSize="10" fontFamily="monospace">DOI / WEB</text>
                </svg>
              </div>
            </div>

            {/* Row 02 */}
            <div className="pb-reveal grid grid-cols-1 items-center gap-8 py-10 md:grid-cols-12">
              <div className="md:col-span-1">
                <span className="font-display text-4xl text-teal">02</span>
              </div>
              <div className="md:col-span-6">
                <h3 className="display-sub">Read Inside PaperBuckets</h3>
                <p className="measure mt-2 text-sm leading-relaxed text-ink-muted">
                  A dedicated paper detail folio with complete bibliographic metadata, SSRF-safe
                  page inspection, related works, linked datasets, personal notes, and an embedded
                  open-access PDF viewer whenever a legal PDF exists.
                </p>
              </div>
              <div className="md:col-span-5 flex justify-start md:justify-end">
                <svg viewBox="0 0 260 88" className="h-20 w-full max-w-[260px]" aria-hidden="true">
                  <rect className="pb-draw-path" x="6" y="10" width="248" height="68" fill="none" stroke="#141615" strokeWidth="1.2" />
                  <line className="pb-draw-path" x1="88" y1="10" x2="88" y2="78" stroke="#D8D1C4" strokeWidth="1.2" />
                  <line className="pb-draw-path" x1="20" y1="28" x2="72" y2="28" stroke="#1B5E52" strokeWidth="2" />
                  <line className="pb-draw-path" x1="20" y1="42" x2="66" y2="42" stroke="#52554f" strokeWidth="1" />
                  <line className="pb-draw-path" x1="20" y1="54" x2="58" y2="54" stroke="#52554f" strokeWidth="1" />
                  <rect className="pb-draw-path" x="104" y="22" width="134" height="44" fill="none" stroke="#1B5E52" strokeWidth="1.2" />
                  <text x="171" y="48" textAnchor="middle" fill="#141615" fontSize="9.5" fontFamily="monospace">OPEN-ACCESS PDF</text>
                </svg>
              </div>
            </div>

            {/* Row 03 */}
            <div className="pb-reveal grid grid-cols-1 items-center gap-8 py-10 md:grid-cols-12">
              <div className="md:col-span-1">
                <span className="font-display text-4xl text-cobalt">03</span>
              </div>
              <div className="md:col-span-6">
                <h3 className="display-sub">14-Section Grounded Summary</h3>
                <p className="measure mt-2 text-sm leading-relaxed text-ink-muted">
                  Expandable chapters covering background, problem, objectives, methodology, tools,
                  results, limitations, and final takeaway—explicitly labeling whether generated via
                  AI or our zero-cost extractive engine and cached in SQLite for instant repeat opens.
                </p>
              </div>
              <div className="md:col-span-5 flex justify-start md:justify-end">
                <svg viewBox="0 0 260 88" className="h-20 w-full max-w-[260px]" aria-hidden="true">
                  {[0, 1, 2, 3].map((row) => (
                    <g key={row}>
                      <line className="pb-draw-path" x1="12" y1={16 + row * 18} x2="28" y2={16 + row * 18} stroke="#C44323" strokeWidth="2.5" />
                      <line className="pb-draw-path" x1="38" y1={16 + row * 18} x2={210 - row * 22} y2={16 + row * 18} stroke="#141615" strokeWidth="1.2" />
                      <circle className="pb-draw-path" cx="240" cy={16 + row * 18} r="4" fill="none" stroke="#274C77" strokeWidth="1.2" />
                    </g>
                  ))}
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== CHAPTER III: DATASET OBSERVATORY ==================== */}
      <section className="border-b border-ink bg-ledger">
        <div className="mx-auto grid max-w-editorial grid-cols-1 gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-10 lg:py-24">
          <div className="pb-reveal lg:col-span-5">
            <span className="meta-label text-teal">Chapter III · Real Archives</span>
            <h2 className="display-chapter mt-3">
              From literature directly to training data.
            </h2>
            <p className="measure mt-5 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
              PaperBuckets queries five public dataset repositories in parallel—surfacing verified
              sizes, licenses, formats, and download links while clearly separating source facts
              from suggested ML suitability notes.
            </p>
            <div className="mt-8">
              <Link
                href="/datasets"
                className="btn-wipe inline-flex items-center gap-2 border border-ink bg-ink px-6 py-3 text-xs font-semibold uppercase tracking-widest text-paper transition"
              >
                Open Dataset Observatory
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="border-t border-ink">
              {DATASET_ARCHIVES.map((a) => (
                <Link
                  key={a.code}
                  href={a.href}
                  className="group flex items-center justify-between gap-4 border-b border-rule py-5 transition-colors hover:bg-plate hover:px-4"
                >
                  <div className="flex items-center gap-5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-ink font-mono text-xs font-semibold text-ink transition-colors group-hover:bg-ink group-hover:text-paper">
                      {a.code}
                    </span>
                    <div>
                      <h3 className="font-display text-2xl leading-none text-ink">{a.name}</h3>
                      <p className="mt-1 text-xs text-ink-muted">{a.scope}</p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-muted transition group-hover:text-vermilion" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== CHAPTER IV: RESEARCH TOOLKIT LEDGER ==================== */}
      <section className="border-b border-ink bg-paper">
        <div className="mx-auto max-w-editorial px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
          <div className="pb-reveal mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="meta-label text-vermilion">Chapter IV · Workspace Capabilities</span>
              <h2 className="display-chapter mt-2">Built for serious literature reviews.</h2>
            </div>
            <Link href="/library" className="link-ink meta-label text-ink">
              Open personal library <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="pb-ledger-list border-t border-ink">
            {TOOLKIT_LEDGER.map((item) => (
              <Link
                key={item.num}
                href={item.href}
                className="pb-ledger-row group grid grid-cols-1 gap-3 border-b border-rule py-6 transition-colors hover:bg-[#ede8dd]/80 hover:px-3 md:grid-cols-12 md:items-baseline"
              >
                <span className="font-mono text-xs text-vermilion md:col-span-1">{item.num}</span>
                <h3 className="font-display text-2xl text-ink md:col-span-4">{item.title}</h3>
                <p className="text-sm leading-relaxed text-ink-muted md:col-span-6">{item.desc}</p>
                <div className="flex md:col-span-1 md:justify-end">
                  <ArrowUpRight className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-vermilion" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== CLOSING EDITORIAL CTA ==================== */}
      <section className="bg-vermilion text-white">
        <div className="mx-auto flex max-w-editorial flex-col items-start justify-between gap-8 px-4 py-16 sm:px-6 lg:flex-row lg:items-end lg:px-10 lg:py-20">
          <div>
            <span className="meta-label text-white/80">Start exploring free</span>
            <h2 className="display-chapter mt-3 text-white">
              Map your next literature review in seconds.
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/research"
              className="inline-flex items-center gap-2 border border-white bg-white px-6 py-3.5 text-xs font-semibold uppercase tracking-widest text-ink transition hover:bg-obsidian hover:text-white hover:border-obsidian"
            >
              Search Papers
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/datasets"
              className="inline-flex items-center gap-2 border border-white px-6 py-3.5 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-white hover:text-ink"
            >
              Browse Datasets
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
