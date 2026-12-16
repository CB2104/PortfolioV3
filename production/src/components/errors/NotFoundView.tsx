import Link from "../layout/page-transition/TransitionLink";
import styles from "./NotFoundView.module.css";

type Locale = "en" | "es";

type Props = {
  locale: Locale;
  globalFallback?: boolean;
};

const content = {
  en: {
    label: "PAGE NOT FOUND",
    title: "This page is missing.",
    description:
      "The address may have changed, or this page may never have existed. The rest of the story is still here.",
    action: "Return to home",
    alternate: "Versión en español",
    footer: "END OF PAGE — NOT THE STORY",
  },
  es: {
    label: "PÁGINA NO ENCONTRADA",
    title: "Esta página no aparece.",
    description:
      "Puede que la dirección haya cambiado o que esta página nunca haya existido. La historia continúa.",
    action: "Volver al inicio",
    alternate: "English version",
    footer: "FIN DE PÁGINA — NO DE LA HISTORIA",
  },
} as const;

export function NotFoundView({
  locale,
  globalFallback = false,
}: Props) {
  const copy = content[locale];
  const home = locale === "es" ? "/es" : "/";
  const alternate = locale === "es" ? "/" : "/es";

  return (
    <main id="main-content" tabIndex={-1} className={styles.page} aria-labelledby="not-found-title">
      <header className={styles.masthead}>
        <Link href={home} className={styles.brand}>
          THE CESAR TIMES
        </Link>
        <span className={styles.edition}>ISSUE NO. 404</span>
      </header>

      <section className={styles.content}>
        <p className={styles.eyebrow}>
          <span className={styles.dot} aria-hidden="true" />
          {copy.label}
        </p>

        <h1 id="not-found-title" className={styles.number}>
          404
        </h1>

        <div className={styles.details}>
          <div>
            <h2 className={styles.title}>{copy.title}</h2>
            <p className={styles.description}>
              {copy.description}
            </p>
          </div>

          <div className={styles.actions}>
            <Link href={home} className={styles.primaryAction}>
              <span>{copy.action}</span>
              <span aria-hidden="true">↗</span>
            </Link>
            <Link href={alternate} className={styles.alternate}>
              {copy.alternate}
            </Link>
          </div>
        </div>

        {globalFallback && (
          <p className={styles.globalNote}>
            Page not found / Página no encontrada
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
