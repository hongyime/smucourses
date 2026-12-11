"use client";

import { useState, useEffect } from "react";
import { Search, BookOpen, GraduationCap, Clock, Award } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, Variants } from "framer-motion";
import rawLatest from "@/data/updates_latest.json";
import { SyncEntry } from "@/lib/updates";

const phrases = [
  "Discover your courses.",
  "Master your curriculum.",
  "Bid with confidence.",
  "Explore historical syllabi.",
  "Avoid 100% final exams.",
];

export default function Home() {
  const latestSync = rawLatest as unknown as SyncEntry;
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/browse?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.15 }
    }
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  const [phraseIndex, setPhraseIndex] = useState(0);
  const [text, setText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);


  useEffect(() => {
    const currentPhrase = phrases[phraseIndex];
    let timeout: NodeJS.Timeout;

    if (!isDeleting && text === currentPhrase) {
      timeout = setTimeout(() => setIsDeleting(true), 2500);
    } else if (isDeleting && text === "") {
      timeout = setTimeout(() => {
        setIsDeleting(false);
        setPhraseIndex((previous) => (previous + 1) % phrases.length);
      }, 0);
    } else {
      const nextText = isDeleting 
        ? currentPhrase.substring(0, text.length - 1)
        : currentPhrase.substring(0, text.length + 1);
        
      timeout = setTimeout(() => setText(nextText), isDeleting ? 30 : 70);
    }

    return () => clearTimeout(timeout);
  }, [text, isDeleting, phraseIndex]);

  return (
    <div className="py-16 overflow-hidden">
      <div className="container mx-auto px-4 text-center max-w-[800px]">
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
        >
          <motion.h1 
            variants={itemVariants}
            className="font-display text-5xl md:text-7xl font-bold leading-tight mb-6 bg-gradient-to-r from-[var(--color-brand-primary)] via-amber-400 to-[var(--color-brand-primary)] bg-clip-text text-transparent animate-gradient min-h-[140px] md:min-h-[100px] text-center"
          >
            {text}
            <span className="animate-pulse ml-1 inline-block w-[3px] h-[50px] md:h-[70px] bg-amber-400 align-middle -mt-2"></span>
          </motion.h1>

          <motion.form variants={itemVariants} onSubmit={handleSearch} className="relative max-w-[600px] mx-auto mb-20 group">
            <div className="absolute top-1/2 -translate-y-1/2 left-6 text-neutral-400 z-10 pointer-events-none group-focus-within:text-[var(--color-brand-primary)] transition-colors">
              <Search size={22} />
            </div>
            <input 
              type="text" 
              className="w-full bg-white/80 dark:bg-white/5 border border-black/10 dark:border-white/10 text-neutral-900 dark:text-white rounded-full h-16 pl-16 pr-36 text-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-primary)]/50 transition-all placeholder:text-neutral-500 backdrop-blur-md shadow-2xl"
              placeholder="Search by code or area (e.g., ACCT101)" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button type="submit" className="absolute top-2 right-2 bottom-2 bg-[var(--color-brand-primary)] hover:bg-[#c28e00] text-[#050a14] rounded-full px-8 transition-colors font-semibold">
              Search
            </button>
          </motion.form>

          <motion.div variants={containerVariants} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
            {[
              { icon: BookOpen, title: "Syllabi", desc: "Access historical section-level PDFs", color: "#0ea5e9" },
              { icon: GraduationCap, title: "Requirements", desc: "Filter by AREA and TRCK easily", color: "#4f46e5" },
              { icon: Award, title: "Weightages", desc: "Know exactly what you're bidding for", color: "#f59e0b" },
              { icon: Clock, title: "Historical Data", desc: "See when courses are usually offered", color: "#10b981" }
            ].map((feature, i) => (
              <motion.div key={i} variants={itemVariants} className="glass-panel p-6 hover:border-black/20 dark:hover:border-white/20 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-black/5 dark:bg-white/5 flex items-center justify-center mb-4 border border-black/5 dark:border-white/5 shadow-inner" style={{ color: feature.color }}>
                  <feature.icon size={20} />
                </div>
                <h3 className="text-lg font-semibold mb-2 text-neutral-900 dark:text-white">{feature.title}</h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">{feature.desc}</p>
              </motion.div>
            ))}
          </motion.div>

          {latestSync && latestSync.changes.length > 0 && (
            <motion.div variants={itemVariants} className="glass-panel p-6 mt-6 text-left">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">
                  Latest catalog sync · {latestSync.date}
                </h3>
                <span className="text-sm text-neutral-500 dark:text-neutral-400">
                  {latestSync.totals.added} added · {latestSync.totals.removed} removed · {latestSync.totals.changed} changed
                </span>
              </div>
              <ul className="space-y-1.5 text-sm">
                {latestSync.changes.slice(0, 6).map((change) => (
                  <li key={change.code} className="flex items-baseline gap-2">
                    {change.type === "removed" ? (
                      <span className="font-mono font-semibold text-neutral-700 dark:text-neutral-300">{change.code}</span>
                    ) : (
                      <Link href={`/courses/${change.code}`} className="font-mono font-semibold text-indigo-500 hover:underline">
                        {change.code}
                      </Link>
                    )}
                    <span className="text-neutral-600 dark:text-neutral-400 truncate">{change.name}</span>
                    <span
                      className={`ml-auto shrink-0 px-2 py-0.5 rounded text-xs font-semibold ${
                        change.type === "added"
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : change.type === "removed"
                            ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                            : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      {change.type}
                    </span>
                  </li>
                ))}
              </ul>
              <Link href="/updates" className="inline-block mt-3 text-sm text-indigo-500 hover:underline">
                View full update history →
              </Link>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
