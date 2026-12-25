"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUp, Heart, MessageCircle, RotateCcw, Sparkles, X } from "lucide-react";
import { useWishlist } from "@/components/wishlist-provider";
import { publicFetch } from "@/lib/api";
import { SUGGESTED_PROMPTS } from "@/lib/constants";
import { cn, formatPrice, conditionLabel, onImageError, resolveImage } from "@/lib/utils";

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function ListingMiniCard({ listing, onNavigate }) {
  const { isSaved, toggle } = useWishlist();
  const saved = isSaved(listing.id);

  return (
    <div className="flex items-center gap-2 rounded-[calc(var(--radius)-4px)] border border-border bg-card p-2 transition-colors hover:border-accent/60 hover:bg-secondary/40">
      <Link
        href={`/listings/${listing.id}`}
        onClick={onNavigate}
        className="flex min-w-0 flex-1 items-center gap-3"
      >
        <img
          src={resolveImage(listing.images?.[0])}
          alt={listing.title}
          onError={onImageError()}
          className="size-14 shrink-0 rounded-[calc(var(--radius)-7px)] bg-muted object-cover"
          loading="lazy"
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-foreground">{listing.title}</span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            {formatPrice(listing.price)} · {conditionLabel(listing.condition)}
            {listing.location ? ` · ${listing.location}` : ""}
          </span>
        </span>
      </Link>
      <button
        type="button"
        onClick={() => toggle(listing.id)}
        aria-label={saved ? `Remove ${listing.title} from wishlist` : `Save ${listing.title} to wishlist`}
        aria-pressed={saved}
        className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
      >
        <Heart className={cn("size-3.5", saved && "fill-destructive text-destructive")} aria-hidden="true" />
      </button>
    </div>
  );
}

export default function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const handleOpen = () => setOpen(true);
    window.addEventListener("open-assistant", handleOpen);
    return () => window.removeEventListener("open-assistant", handleOpen);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    const timer = setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      window.removeEventListener("keydown", handleKey);
      clearTimeout(timer);
    };
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, loading, open]);

  const requestAnswer = useCallback(async (text, history) => {
    setLoading(true);
    try {
      const data = await publicFetch("/api/ai/assistant", {
        method: "POST",
        body: { message: text, history },
      });
      setMessages((prev) => [
        ...prev,
        {
          id: newId(),
          role: "assistant",
          content: data.reply,
          listings: data.listings || [],
          categories: data.categories || [],
          suggestedSearch: data.suggestedSearch || "",
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: newId(),
          role: "assistant",
          content: error?.message || "The assistant could not answer right now. Please try again.",
          error: true,
          retryText: text,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, []);

  function send(text) {
    const trimmed = String(text || "").trim();
    if (!trimmed || loading) return;
    const history = messages
      .filter((message) => !message.error)
      .slice(-8)
      .map((message) => ({ role: message.role, content: message.content }));
    setMessages((prev) => [...prev, { id: newId(), role: "user", content: trimmed }]);
    setInput("");
    requestAnswer(trimmed, history);
  }

  function retry(message) {
    if (loading) return;
    const remaining = messages.filter((item) => item.id !== message.id);
    setMessages(remaining);
    const history = remaining
      .filter((item) => !item.error)
      .slice(-8)
      .map((item) => ({ role: item.role, content: item.content }));
    requestAnswer(message.retryText, history);
  }

  function handleSubmit(event) {
    event.preventDefault();
    send(input);
  }

  return (
    <>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Bechedaw AI shopping assistant"
          aria-expanded={false}
          className="no-print fixed bottom-5 right-4 z-40 inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-lift)] transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:right-6"
        >
          <Sparkles className="size-[18px]" aria-hidden="true" />
          Ask Bechedaw AI
        </button>
      ) : null}

      {open ? (
        <div
          role="dialog"
          aria-label="Bechedaw AI shopping assistant"
          className="no-print fixed inset-x-3 bottom-3 z-50 flex h-[min(38rem,calc(100dvh-1.5rem))] flex-col overflow-hidden rounded-[1.25rem] border border-border bg-card text-card-foreground shadow-[var(--shadow-lift)] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[25rem]"
        >
          <div className="flex items-center gap-3 border-b border-border bg-[var(--brand-ink)] px-4 py-3.5 text-[var(--brand-ink-foreground)]">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10">
              <Sparkles className="size-[18px]" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-base font-semibold leading-tight">Bechedaw Assistant</p>
              <p className="truncate text-xs text-[var(--brand-ink-muted)]">Answers only from real, approved listings</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4" aria-live="polite">
            <div className="flex gap-2.5">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft text-primary">
                <Sparkles className="size-3.5" aria-hidden="true" />
              </span>
              <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-secondary px-3.5 py-2.5 text-sm leading-relaxed text-secondary-foreground">
                Hi! I&apos;m your shopping assistant. Tell me what you&apos;re looking for and I&apos;ll check what&apos;s actually available on Bechedaw right now.
              </div>
            </div>

            {messages.length === 0 ? (
              <div className="space-y-2 pl-9">
                <p className="text-xs font-medium text-muted-foreground">Try asking:</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => send(prompt)}
                      className="cursor-pointer rounded-full border border-border bg-card px-3 py-1.5 text-left text-xs font-medium text-foreground transition-colors hover:border-accent/60 hover:bg-secondary"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {messages.map((message) =>
              message.role === "user" ? (
                <div key={message.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-md bg-primary px-3.5 py-2.5 text-sm leading-relaxed text-primary-foreground">
                    {message.content}
                  </div>
                </div>
              ) : (
                <div key={message.id} className="flex gap-2.5">
                  <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft text-primary">
                    <Sparkles className="size-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 max-w-[88%] space-y-2.5">
                    <div
                      className={cn(
                        "whitespace-pre-line rounded-2xl rounded-tl-md px-3.5 py-2.5 text-sm leading-relaxed",
                        message.error ? "border border-destructive/30 bg-destructive/10 text-foreground" : "bg-secondary text-secondary-foreground"
                      )}
                    >
                      {message.content}
                    </div>

                    {message.error ? (
                      <button
                        type="button"
                        onClick={() => retry(message)}
                        disabled={loading}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-secondary disabled:opacity-50"
                      >
                        <RotateCcw className="size-3.5" aria-hidden="true" />
                        Try again
                      </button>
                    ) : null}

                    {message.listings?.length ? (
                      <div className="space-y-2">
                        {message.listings.map((listing) => (
                          <ListingMiniCard key={listing.id} listing={listing} onNavigate={() => setOpen(false)} />
                        ))}
                      </div>
                    ) : null}

                    {message.categories?.length || message.suggestedSearch ? (
                      <div className="flex flex-wrap gap-1.5">
                        {message.suggestedSearch ? (
                          <Link
                            href={`/search?q=${encodeURIComponent(message.suggestedSearch)}`}
                            onClick={() => setOpen(false)}
                            className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-accent hover:text-white"
                          >
                            Search: {message.suggestedSearch}
                          </Link>
                        ) : null}
                        {(message.categories || []).map((name) => (
                          <Link
                            key={name}
                            href={`/search?q=${encodeURIComponent(name)}`}
                            onClick={() => setOpen(false)}
                            className="rounded-full border border-border px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                          >
                            {name}
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              )
            )}

            {loading ? (
              <div className="flex gap-2.5" role="status" aria-label="Assistant is thinking">
                <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft text-primary">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                </span>
                <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md bg-secondary px-4 py-3">
                  <span className="typing-dot size-1.5 rounded-full bg-muted-foreground" />
                  <span className="typing-dot size-1.5 rounded-full bg-muted-foreground" />
                  <span className="typing-dot size-1.5 rounded-full bg-muted-foreground" />
                  <span className="ml-1 text-xs text-muted-foreground">Checking listings…</span>
                </div>
              </div>
            ) : null}
          </div>

          <form onSubmit={handleSubmit} className="border-t border-border bg-card p-3">
            <div className="flex items-end gap-2 rounded-[calc(var(--radius)-2px)] border border-input bg-background p-1.5 pl-3.5 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25">
              <label htmlFor="assistant-input" className="sr-only">
                Ask the assistant
              </label>
              <input
                ref={inputRef}
                id="assistant-input"
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="e.g. a used camera under $300"
                maxLength={500}
                autoComplete="off"
                className="h-9 min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowUp className="size-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 flex items-center gap-1.5 px-1 text-[11px] text-muted-foreground">
              <MessageCircle className="size-3" aria-hidden="true" />
              Powered by Gemini. Only real listings are recommended.
            </p>
          </form>
        </div>
      ) : null}
    </>
  );
}
