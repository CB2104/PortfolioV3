"use client";

import { useState, useSyncExternalStore } from "react";
import type { Locale } from "../../../i18n/locales";
import { anatomyCopy, changeQuantity, demoProduct, deriveSubtotalCents, initialQuantity, maxQuantity } from "./interface-anatomy";
import styles from "./InterfaceAnatomy.module.css";

// The server snapshot keeps controls disabled until hydration, without hiding the example.
const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function InterfaceAnatomy({ locale }: { locale: Locale }) {
  const [quantity, setQuantity] = useState(initialQuantity);
  const interactive = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const subtotalCents = deriveSubtotalCents(quantity, demoProduct);
  const copy = anatomyCopy;
  const format = (cents: number) => new Intl.NumberFormat(locale === "es" ? "es-ES" : "en-US", {
    style: "currency", currency: demoProduct.currency, currencyDisplay: "code",
  }).format(cents / 100);
  const subtotal = format(subtotalCents);

  return (
    <div className={styles.lab}>
      <div className={styles.cart}>
        <div className={styles.cartTop}>
          <span className={styles.label}>{copy.cart[locale]}</span>
          <button type="button" className={styles.reset} disabled={!interactive} onClick={() => setQuantity(initialQuantity)}>{copy.reset[locale]}</button>
        </div>
        <div className={styles.productRow}>
          <div className={styles.product}>
            <strong>{copy.product[locale]}</strong>
            <span>{copy.unitPrice[locale]} · {format(demoProduct.unitPriceCents)}</span>
          </div>
          <div className={styles.quantityControl} role="group" aria-label={copy.quantity[locale]}>
            <button type="button" disabled={!interactive} aria-disabled={quantity === 0} aria-label={copy.decrease[locale]} onClick={() => setQuantity(q => changeQuantity(q, -1))}>−</button>
            <span className={styles.quantity}>{quantity}</span>
            <button type="button" disabled={!interactive} aria-disabled={quantity === maxQuantity} aria-label={copy.increase[locale]} onClick={() => setQuantity(q => changeQuantity(q, 1))}>+</button>
          </div>
        </div>
        <div className={styles.totalRow}>
          <span>{copy.subtotal[locale]}</span>
          <output className={styles.total} aria-live="polite" aria-atomic="true">{subtotal}</output>
        </div>
      </div>
      <div className={styles.flow}>
        <div className={styles.inputs}>
          <div className={styles.stateLane}>
            <div className={styles.node}>
              <span className={styles.label}>01 / {copy.action[locale]}</span>
              <span>{copy.actionDetail[locale]}</span>
            </div>
            <div className={styles.connection} aria-hidden="true" />
            <div className={styles.node}>
              <span className={styles.label}>02 / {copy.state[locale]}</span>
              <code>quantity: {quantity}</code>
            </div>
          </div>
          <div className={styles.node}>
            <span className={styles.label}>03 / {copy.contract[locale]}</span>
            <code>unitPriceCents: {demoProduct.unitPriceCents}</code>
          </div>
        </div>
        <div className={styles.merge} aria-hidden="true" />
        <div className={styles.connection} aria-hidden="true" />
        <div className={`${styles.node} ${styles.result}`}>
          <span className={styles.label}>04 / {copy.derived[locale]}</span>
          <code>subtotalCents = quantity * unitPriceCents</code>
          <code>{quantity} × {demoProduct.unitPriceCents} = {subtotalCents}</code>
        </div>
        <div className={styles.connection} aria-hidden="true" />
        <div className={styles.node}>
          <span className={styles.label}>05 / {copy.view[locale]}</span>
          <span>{copy.subtotal[locale]}: <strong>{subtotal}</strong></span>
        </div>
      </div>
      <p className={styles.principle}>{copy.principle[locale]}</p>
      <noscript><p className={styles.principle}>{copy.noScript[locale]}</p></noscript>
    </div>
  );
}
