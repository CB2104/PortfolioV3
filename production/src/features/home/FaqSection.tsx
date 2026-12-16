import type { Locale } from "@/i18n";
import { FaqDisclosure } from "./FaqDisclosure";
import styles from "./FaqSection.module.css";

const content = {
  en: {
    title: "Frequently asked questions",
    items: [
      { question: "Are you open to remote roles?", answer: "Yes. I’m looking for my first professional opportunity in software development, with a focus on full-stack roles." },
      { question: "What do you work with?", answer: "I work with React, Next.js and TypeScript. In my NestJS projects, I’ve also built APIs and modeled data with PostgreSQL and TypeORM." },
      { question: "How do you collaborate remotely?", answer: "I like to share working versions early, explain what’s blocked and discuss the next steps with the team." },
      { question: "Can I contact you about a freelance project?", answer: "Yes. Share what you’re building and what you need, and we can discuss the scope." },
    ],
  },
  es: {
    title: "Preguntas frecuentes",
    items: [
      { question: "¿Buscas oportunidades remotas?", answer: "Sí. Busco mi primera oportunidad profesional en desarrollo de software, con foco en roles fullstack." },
      { question: "¿Con qué tecnologías trabajas?", answer: "Trabajo con React, Next.js y TypeScript. En mis proyectos con NestJS también he construido APIs y modelado datos con PostgreSQL y TypeORM." },
      { question: "¿Cómo colaboras en remoto?", answer: "Me gusta compartir pronto versiones que se puedan probar, explicar qué está bloqueado y conversar con el equipo sobre cómo seguir." },
      { question: "¿Puedo contactarte por un proyecto freelance?", answer: "Sí. Cuéntame qué estás construyendo y qué necesitas, y podemos conversar sobre el alcance." },
    ],
  },
} satisfies Record<Locale, { title: string; items: { question: string; answer: string }[] }>;

export function FaqSection({ locale }: { locale: Locale }) {
  const copy = content[locale];
  return (
    <section id="faq" aria-labelledby="faq-title" className={styles.section}>
      <header className={styles.header}><h2 id="faq-title">{copy.title}</h2></header>
      <div className={styles.list}>
        {copy.items.map((item, index) => (
          <FaqDisclosure key={item.question}>
            <summary className={styles.question}>
              <span>{item.question}</span><span className={styles.icon} aria-hidden="true" />
            </summary>
            <p className={styles.answer}>
              {item.answer}
              {index === copy.items.length - 1 && (
                <> <a className={styles.contactLink} href="#contact">{locale === "es" ? "Ir a contacto" : "Go to contact"}</a>.</>
              )}
            </p>
          </FaqDisclosure>
        ))}
      </div>
    </section>
  );
}
