"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { Locale } from "@/i18n";
import { homeHref } from "@/i18n/links";
import { MAX_CHAT_MESSAGE_LENGTH, type ChatQuestion, type ChatReply } from "./chat-contract";
import styles from "./ChatLauncher.module.css";

const copy = {
  en: {
    launch: "Ask about the portfolio",
    title: "Portfolio assistant",
    intro: "Ask about César’s background, SOKY, or Mojito.",
    label: "Your question",
    privacy: "Gemini processes your question. Leave out personal details.",
    send: "Send question",
    pending: "Looking for an answer…",
    close: "Close assistant",
    error: "The assistant is unavailable. Try again or contact César directly.",
    contact: "Contact César",
  },
  es: {
    launch: "Preguntar sobre el portafolio",
    title: "Asistente del portafolio",
    intro: "Pregunta sobre la trayectoria de César, SOKY o Mojito.",
    label: "Tu pregunta",
    privacy: "Gemini procesa tu pregunta. Evita incluir datos personales.",
    send: "Enviar pregunta",
    pending: "Buscando una respuesta…",
    close: "Cerrar asistente",
    error: "El asistente no está disponible. Inténtalo de nuevo o contacta a César directamente.",
    contact: "Contactar a César",
  },
};

type Result = { status: "idle" | "pending" | "error" } | { status: "answer"; reply: ChatReply };

export function ChatLauncher({ locale }: { locale: Locale }) {
  const labels = copy[locale];
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const requestRef = useRef<AbortController | null>(null);
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<Result>({ status: "idle" });

  useEffect(() => () => requestRef.current?.abort(), []);

  function handleClose() {
    requestRef.current?.abort();
    requestRef.current = null;
    setOpen(false);
    setQuestion("");
    setResult({ status: "idle" });
    triggerRef.current?.focus({ preventScroll: true });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = question.trim();
    if (!message || requestRef.current) return;

    const request = new AbortController();
    requestRef.current = request;
    setResult({ status: "pending" });

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(12_000)]),
        body: JSON.stringify({ locale, pathname: window.location.pathname, message } satisfies ChatQuestion),
      });
      if (!response.ok) throw new Error("Assistant unavailable");

      const reply: ChatReply = await response.json();
      if (!request.signal.aborted) {
        setResult({ status: "answer", reply });
        setQuestion("");
      }
    } catch {
      if (!request.signal.aborted) setResult({ status: "error" });
    } finally {
      if (requestRef.current === request) requestRef.current = null;
    }
  }

  const links = result.status === "answer"
    ? result.reply.links
    : result.status === "error"
      ? [{ label: labels.contact, href: `${homeHref(locale)}#contact` }]
      : [];

  return (
    <>
      <button
        type="button"
        ref={triggerRef}
        className={styles.launcher}
        aria-haspopup="dialog"
        aria-controls={id}
        aria-expanded={open}
        onClick={() => {
          dialogRef.current?.showModal();
          setOpen(true);
        }}
      >
        {labels.launch}
      </button>

      <dialog id={id} ref={dialogRef} className={styles.dialog} aria-labelledby={`${id}-title`} onClose={handleClose}>
        <div className={styles.header}>
          <h2 id={`${id}-title`}>{labels.title}</h2>
          <button
            type="button"
            className={styles.close}
            aria-label={labels.close}
            onClick={() => dialogRef.current?.close()}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        <div className={styles.body}>
          <p className={styles.intro}>{labels.intro}</p>

          <div className={styles.reply} role="status">
            {result.status === "pending" && labels.pending}
            {result.status === "error" && labels.error}
            {result.status === "answer" && result.reply.answer}
          </div>

          {links.length > 0 && (
            <ul className={styles.links}>
              {links.map(({ label, href }) => (
                <li key={href}>
                  <Link href={href} prefetch={false} onClick={() => dialogRef.current?.close()}>{label}</Link>
                </li>
              ))}
            </ul>
          )}

          <form className={styles.form} onSubmit={handleSubmit}>
            <label htmlFor={`${id}-question`}>{labels.label}</label>
            <textarea
              id={`${id}-question`}
              aria-describedby={`${id}-privacy`}
              rows={2}
              maxLength={MAX_CHAT_MESSAGE_LENGTH}
              value={question}
              onChange={(event) => setQuestion(event.currentTarget.value)}
              disabled={result.status === "pending"}
              required
            />
            <p className={styles.privacy} id={`${id}-privacy`}>{labels.privacy}</p>
            <button className={styles.send} type="submit" disabled={!question.trim() || result.status === "pending"}>
              {labels.send}
            </button>
          </form>
        </div>
      </dialog>
    </>
  );
}
