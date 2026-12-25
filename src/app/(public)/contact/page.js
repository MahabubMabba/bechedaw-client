"use client";

import { useState } from "react";
import { Clock, Mail, MapPin, MessageSquare, Send } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { publicFetch } from "@/lib/api";

const INITIAL = { name: "", email: "", subject: "", message: "" };

export default function ContactPage() {
  const { user, isAuthenticated } = useAuth();
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  }

  function validate() {
    const next = {};
    const name = form.name.trim() || (isAuthenticated ? user?.name || "" : "");
    const email = form.email.trim() || (isAuthenticated ? user?.email || "" : "");
    if (name.length < 2) next.name = "Please enter your name (at least 2 characters)";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = "Enter a valid email address";
    if (form.subject.trim().length < 3) next.subject = "Add a short subject";
    if (form.message.trim().length < 10) next.message = "Tell us a little more (at least 10 characters)";
    setErrors(next);
    return Object.keys(next).length === 0 ? { name, email } : null;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const resolved = validate();
    if (!resolved) return;
    setSubmitting(true);
    try {
      await publicFetch("/api/contact", {
        method: "POST",
        body: {
          name: resolved.name,
          email: resolved.email,
          subject: form.subject.trim(),
          message: form.message.trim(),
        },
      });
      toast.success("Message sent", { description: "Our team will get back to you by email." });
      setForm(INITIAL);
      setSent(true);
    } catch (error) {
      toast.error(error?.message || "Could not send your message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const effectiveName = form.name || (isAuthenticated ? user?.name || "" : "");
  const effectiveEmail = form.email || (isAuthenticated ? user?.email || "" : "");

  return (
    <div className="shell py-10 sm:py-14">
      <header className="max-w-2xl">
        <p className="eyebrow">Contact</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl lg:text-[2.75rem]">Talk to a real person</h1>
        <p className="mt-3 text-base text-muted-foreground text-pretty">
          Questions about an order, a seller application or a listing under review? Send us a note and our team will reply by email.
        </p>
      </header>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.15fr] lg:items-start">
        <div className="space-y-4">
          {[
            { icon: Mail, title: "Email", text: "hello@bechedaw.com", hint: "Best for order and account questions." },
            { icon: MapPin, title: "Where we are", text: "Dhaka, Bangladesh", hint: "Bechedaw is operated remotely by a small team." },
            { icon: Clock, title: "Response time", text: "Within 1–2 business days", hint: "Messages arrive in the admin dashboard as notifications." },
          ].map((item) => (
            <Card key={item.title}>
              <CardContent className="flex items-start gap-4 p-5">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-primary">
                  <item.icon className="size-[18px]" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">{item.title}</p>
                  <p className="mt-1 font-display text-lg font-semibold">{item.text}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{item.hint}</p>
                </div>
              </CardContent>
            </Card>
          ))}

          <div className="surface grain p-5">
            <p className="flex items-center gap-2 font-display text-lg font-semibold">
              <MessageSquare className="size-4 text-primary" aria-hidden="true" /> Looking for quick answers?
            </p>
            <p className="mt-2 text-sm text-muted-foreground text-pretty">
              The Bechedaw AI assistant can explain how checkout, order statuses and reviews work — and help you find a listing. Look for the
              <span className="font-semibold text-foreground"> Ask Bechedaw AI </span> button in the bottom-right corner.
            </p>
          </div>
        </div>

        <Card>
          <form onSubmit={handleSubmit} noValidate className="space-y-5 p-5 sm:p-7">
            <div>
              <h2 className="font-display text-2xl font-semibold">Send a message</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {isAuthenticated ? "We've prefilled your name and email from your account." : "We only use your email to reply to this message."}
              </p>
            </div>

            {sent ? (
              <div role="status" className="rounded-[calc(var(--radius)-2px)] border border-success/30 bg-success-soft px-4 py-3 text-sm font-medium text-success">
                Your message was sent. We&apos;ll reply to the email you provided.
              </div>
            ) : null}

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Your name" htmlFor="contact-name" error={errors.name} required>
                <Input
                  id="contact-name"
                  value={effectiveName}
                  onChange={(event) => update("name", event.target.value)}
                  placeholder="Ayesha Rahman"
                  autoComplete="name"
                  aria-invalid={Boolean(errors.name)}
                />
              </Field>
              <Field label="Email address" htmlFor="contact-email" error={errors.email} required>
                <Input
                  id="contact-email"
                  type="email"
                  value={effectiveEmail}
                  onChange={(event) => update("email", event.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                />
              </Field>
            </div>

            <Field label="Subject" htmlFor="contact-subject" error={errors.subject} required>
              <Input
                id="contact-subject"
                value={form.subject}
                onChange={(event) => update("subject", event.target.value)}
                placeholder="Question about my order"
                maxLength={120}
                aria-invalid={Boolean(errors.subject)}
              />
            </Field>

            <Field label="Message" htmlFor="contact-message" error={errors.message} hint={`${form.message.length}/2000 characters`} required>
              <Textarea
                id="contact-message"
                value={form.message}
                onChange={(event) => update("message", event.target.value)}
                placeholder="Tell us what happened, including an order number if you have one."
                rows={6}
                maxLength={2000}
                aria-invalid={Boolean(errors.message)}
              />
            </Field>

            <Button type="submit" size="lg" disabled={submitting} className="w-full sm:w-auto">
              {submitting ? "Sending…" : "Send message"}
              <Send aria-hidden="true" />
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
