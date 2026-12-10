"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import styles from "./ProjectDialog.module.css";

export function ProjectDialog({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.showModal();
    return () => { dialog?.close(); document.body.style.overflow = oldOverflow; previous?.focus({ preventScroll: true }); };
  }, []);
  return <dialog ref={ref} data-project-dialog className={styles.dialog} aria-labelledby="project-detail-title" onCancel={(event) => { event.preventDefault(); router.back(); }}>
    <div className={styles.bar}><span>THE CESAR TIMES / PROJECT</span><button type="button" onClick={() => router.back()} aria-label={label}>×</button></div>
    {children}
  </dialog>;
}
