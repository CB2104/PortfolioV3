"use client";

import Link from "next/link";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import type { Locale } from "@/i18n";
import { homeHref } from "@/i18n/links";
import {
  MAX_CHAT_MESSAGE_LENGTH,
  type ChatHistoryItem,
  type ChatLink,
  type ChatQuestion,
  type ChatReply,
} from "./chat-contract";
import styles from "./ChatLauncher.module.css";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  links?: ChatLink[];
};

const copy = {
  en: {
    launch: "Ask AI about César",
    title: "César’s AI Assistant",
    subtitle: "Powered by Gemini · Projects, stack & hiring",
    welcome:
      "Hi! I’m César’s portfolio assistant. Ask me about his experience, technical stack, SOKY, or how to work together.",
    label: "Your question",
    placeholder: "Ask something…",
    privacy:
      "Gemini processes your question. Avoid sharing sensitive personal data.",
    send: "Send message",
    pending: "Gemini is typing",
    close: "Close assistant",
    error:
      "The assistant is temporarily unavailable. Try again or reach out directly.",
    contact: "Contact César",
    starterPrompts: [
      "Recruiter & interview summary",
      "What can you build for a client?",
      "Core tech stack",
    ],
  },
  es: {
    launch: "Preguntar a la IA",
    title: "Asistente de César",
    subtitle: "Con Gemini · Proyectos, stack y entrevistas",
    welcome:
      "¡Hola! Soy el asistente del portafolio de César. Pregúntame sobre su experiencia, stack técnico, SOKY o cómo colaborar.",
    label: "Tu pregunta",
    placeholder: "Escribe una pregunta…",
    privacy:
      "Gemini procesa tu consulta. Evita incluir datos personales sensibles.",
    send: "Enviar mensaje",
    pending: "Gemini está escribiendo",
    close: "Cerrar asistente",
    error:
      "El asistente no está disponible temporalmente. Intenta de nuevo o contáctalo directamente.",
    contact: "Contactar a César",
    starterPrompts: [
      "Resumen para entrevistas",
      "¿Qué construyes para clientes?",
      "Stack principal",
    ],
  },
} as const;

type RequestState = "idle" | "pending" | "error";

export function ChatLauncher({ locale }: { locale: Locale }) {
  const labels = copy[locale];
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<AbortController | null>(null);

  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [status, setStatus] = useState<RequestState>("idle");
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      role: "assistant",
      content: labels.welcome,
    },
  ]);

  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0]?.id === "welcome"
        ? [{ id: "welcome", role: "assistant", content: labels.welcome }]
        : prev,
    );
  }, [labels.welcome]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status, open]);

  useEffect(() => () => requestRef.current?.abort(), []);

  function handleClose() {
    requestRef.current?.abort();
    requestRef.current = null;
    setOpen(false);
    setStatus("idle");
    triggerRef.current?.focus({ preventScroll: true });
  }

  async function sendQuestion(rawText: string) {
    const message = rawText.trim();
    if (!message || requestRef.current) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: message,
    };

    const historyForApi: ChatHistoryItem[] = messages
      .filter((m) => m.id !== "welcome")
      .slice(-8)
      .map(({ role, content }) => ({ role, content }));

    const request = new AbortController();
    requestRef.current = request;

    setMessages((prev) => [...prev, userMessage]);
    setQuestion("");
    setStatus("pending");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(15_000)]),
        body: JSON.stringify({
          locale,
          pathname: window.location.pathname,
          message,
          history: historyForApi,
        } satisfies ChatQuestion),
      });

      const data = (await response.json().catch(() => null)) as
        | (Partial<ChatReply> & { reply?: string })
        | null;

      const textAnswer = data?.answer ?? data?.reply;

      if (!response.ok || !textAnswer) {
        throw new Error("Assistant unavailable");
      }

      if (!request.signal.aborted) {
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            content: textAnswer,
            links: data?.links,
          },
        ]);
        setStatus("idle");
      }
    } catch {
      if (!request.signal.aborted) {
        setStatus("error");
      }
    } finally {
      if (requestRef.current === request) {
        requestRef.current = null;
      }
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendQuestion(question);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendQuestion(question);
    }
  }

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
        <span className={styles.statusDot} aria-hidden="true" />
        <span>{labels.launch}</span>
      </button>

      <dialog
        id={id}
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby={`${id}-title`}
        onClose={handleClose}
      >
        <div className={styles.header}>
          <div className={styles.headerMeta}>
            <h2 id={`${id}-title`}>{labels.title}</h2>
            <span className={styles.headerSubtitle}>{labels.subtitle}</span>
          </div>
          <button
            type="button"
            className={styles.close}
            aria-label={labels.close}
            onClick={() => dialogRef.current?.close()}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        <div className={styles.messagesArea} role="log" aria-live="polite">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`${styles.messageRow} ${
                m.role === "user" ? styles.userRow : styles.assistantRow
              }`}
            >
              <div
                className={`${styles.bubble} ${
                  m.role === "user" ? styles.userBubble : styles.assistantBubble
                }`}
              >
                {m.content}
              </div>

              {m.links && m.links.length > 0 && (
                <ul className={styles.links}>
                  {m.links.map(({ label, href }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        prefetch={false}
                        onClick={() => dialogRef.current?.close()}
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}

          {status === "pending" && (
            <div className={`${styles.messageRow} ${styles.assistantRow}`}>
              <div className={styles.typingBubble} aria-label={labels.pending}>
                <span className={styles.typingDot} />
                <span className={styles.typingDot} />
                <span className={styles.typingDot} />
              </div>
            </div>
          )}

          {status === "error" && (
            <div className={`${styles.messageRow} ${styles.assistantRow}`}>
              <div
                className={`${styles.bubble} ${styles.errorBubble}`}
                role="alert"
              >
                {labels.error}
              </div>
              <ul className={styles.links}>
                <li>
                  <Link
                    href={`${homeHref(locale)}#contact`}
                    prefetch={false}
                    onClick={() => dialogRef.current?.close()}
                  >
                    {labels.contact}
                  </Link>
                </li>
              </ul>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {messages.length <= 2 && status !== "pending" && (
          <div className={styles.chipsWrap}>
            {labels.starterPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className={styles.chip}
                onClick={() => void sendQuestion(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        <form className={styles.composer} onSubmit={handleSubmit}>
          <div className={styles.inputRow}>
            <textarea
              id={`${id}-question`}
              className={styles.textarea}
              aria-label={labels.label}
              aria-describedby={`${id}-privacy`}
              rows={1}
              placeholder={labels.placeholder}
              maxLength={MAX_CHAT_MESSAGE_LENGTH}
              value={question}
              onChange={(event) => setQuestion(event.currentTarget.value)}
              onKeyDown={handleKeyDown}
              disabled={status === "pending"}
              required
            />
            <button
              className={styles.send}
              type="submit"
              aria-label={labels.send}
              disabled={!question.trim() || status === "pending"}
            >
              ↑
            </button>
          </div>
          <p className={styles.privacy} id={`${id}-privacy`}>
            {labels.privacy}
          </p>
        </form>
      </dialog>
    </>
  );
}
