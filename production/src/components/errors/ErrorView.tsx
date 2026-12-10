"use client";

import Link from "../layout/page-transition/TransitionLink";
import styles from "./NotFoundView.module.css";

type Locale = "en" | "es";

type ErrorViewProps = {
  locale: Locale;
  onRetry: () => void;
  globalFallback?: boolean;
};

const content = {
  en: {
    label: "SYSTEM NOTICE",
    title: "Something interrupted the story.",
    description:
      "This page couldn't load. You can try again or return to the front page.",
    retry: "Try again",
    home: "Return to home",
    footer: "END OF PAGE — NOT THE STORY",
  },
  es: {
    label: "AVISO DEL SISTEMA",
    title: "Algo interrumpió la historia.",
    description:
      "No pudimos cargar esta página. Puedes intentarlo de nuevo o regresar al inicio.",
    retry: "Reintentar",
    home: "Volver al inicio",
    footer: "FIN DE PÁGINA — NO DE LA HISTORIA",
  },
} as const;

export function ErrorView({
  locale,
  onRetry,
  globalFallback = false,
}: ErrorViewProps) {
  const copy = content[locale];
  const home = locale === "es" ? "/es" : "/";

  return (
    <main id="main-content" tabIndex={-1} className={styles.page} aria-labelledby="error-title">
      <header className={styles.masthead}>
        <Link href={home} className={styles.brand}>
          THE CESAR TIMES
        </Link>
        <span className={styles.edition}>ISSUE NO. 500</span>
      </header>

      <section className={styles.content}>
        <p className={styles.eyebrow}>
          <span className={styles.dot} aria-hidden="true" />
          {copy.label}
        </p>

        <div className={styles.number} aria-hidden="true">
          500
        </div>

        <div className={styles.details}>
          <div>
            <h1 id="error-title" className={styles.title}>
              {copy.title}
            </h1>

            <p className={styles.description}>{copy.description}</p>
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              className={`${styles.primaryAction} ${styles.retryButton}`}
              onClick={onRetry}
            >
              <span>{copy.retry}</span>
              <span aria-hidden="true">↻</span>
            </button>

            <Link href={home} className={styles.alternate}>
              {copy.home} ↗
            </Link>
          </div>
        </div>

        {globalFallback && (
          <p className={styles.globalNote}>
            ¿Ha ocurrido un error?{" "}
            <Link href="/es">Volver a la versión en español</Link>
          </p>
        )}
      </section>

      <footer className={styles.footer}>
        <span>CESAR BASTIDAS © 2026</span>
        <span>{copy.footer}</span>
      </footer>
    </main>
  );
}
