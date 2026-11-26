"use client";

import { useId, useReducer, useState, useSyncExternalStore } from "react";
import type { Locale } from "../../../i18n/locales";
import { connectedSystemsCopy as copy, initialConnectionState, maxMessageLength, reduceConnection, type ClientId } from "./connected-systems";
import styles from "./ConnectedSystems.module.css";

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;
const clients = ["A", "B"] as const;

export function ConnectedSystems({ locale }: { locale: Locale }) {
  const [state, dispatch] = useReducer(reduceConnection, initialConnectionState);
  const [message, setMessage] = useState("Hello");
  const interactive = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const inputId = useId();
  const last = state.last;
  function send(from: ClientId) { dispatch({ type: "send", from, event: { type: "message:send", payload: { text: message } } }); }
  return (
    <div className={styles.lab}>
      <svg className={styles.diagram} viewBox="0 0 320 86" aria-hidden="true" focusable="false">
        <path d="M83 43H123" className={styles.line} strokeDasharray={state.connected.A ? undefined : "4 4"} />
        <path d="M197 43H237" className={styles.line} strokeDasharray={state.connected.B ? undefined : "4 4"} />
        {last?.status === "delivered" && <path className={styles.line} d={last.from === "A" ? "M112 38l6 5-6 5 M226 38l6 5-6 5" : "M94 38l-6 5 6 5 M208 38l-6 5 6 5"} />}
        <rect x="3" y="22" width="80" height="42" className={styles.node} />
        <rect x="123" y="22" width="74" height="42" className={styles.server} />
        <rect x="237" y="22" width="80" height="42" className={styles.node} />
        <text x="43" y="47" textAnchor="middle">{copy.client[locale]} A</text>
        <text x="160" y="47" textAnchor="middle" className={styles.serverText}>{copy.server[locale]}</text>
        <text x="277" y="47" textAnchor="middle">{copy.client[locale]} B</text>
      </svg>
      <div className={styles.clients}>
        {clients.map(client => <div className={styles.client} key={client}>
          <strong>{copy.client[locale]} {client}</strong>
          <span>{copy[state.connected[client] ? "online" : "offline"][locale]}</span>
          <span>{copy.received[locale]}: {state.received[client]}</span>
          <button type="button" disabled={!interactive} aria-label={`${copy[state.connected[client] ? "disconnect" : "connect"][locale]} ${copy.client[locale]} ${client}`} onClick={() => dispatch({ type: "toggle", client })}>{copy[state.connected[client] ? "disconnect" : "connect"][locale]}</button>
        </div>)}
      </div>
      <label htmlFor={inputId}>{copy.message[locale]}</label>
      <input id={inputId} type="text" value={message} disabled={!interactive} maxLength={maxMessageLength} onChange={event => setMessage(event.target.value)} />
      <div className={styles.actions}>
        {clients.map(client => <button key={client} type="button" disabled={!interactive} onClick={() => send(client)}>{copy.send[locale]} {client}</button>)}
        <button type="button" disabled={!interactive} onClick={() => { dispatch({ type: "reset" }); setMessage("Hello"); }}>{copy.reset[locale]}</button>
      </div>
      <div className={styles.outcome} role="status" aria-live="polite" aria-atomic="true">
        <strong>{last ? `${copy[last.status][locale]} · ${last.from} → ${last.to}` : copy.idle[locale]}</strong>
        {last && <pre>{JSON.stringify(last.event, null, 2)}</pre>}
      </div>
      <p className={styles.note}>{copy.principle[locale]}</p>
      <noscript><p className={styles.note}>{copy.noScript[locale]}</p></noscript>
    </div>
  );
}
