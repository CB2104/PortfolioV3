import type { LocalizedText } from "../../../content/types";

export type ClientId = "A" | "B";
export type DeliveryStatus = "sender-offline" | "invalid" | "recipient-offline" | "delivered";
export type DemoEvent = Readonly<{ type: "message:send"; payload: { text: string } }>;
export type ConnectionState = Readonly<{
  connected: Readonly<Record<ClientId, boolean>>;
  received: Readonly<Record<ClientId, number>>;
  last: Readonly<{ from: ClientId; to: ClientId; status: DeliveryStatus; event: DemoEvent }> | null;
}>;
export type ConnectionAction = { type: "toggle"; client: ClientId } | { type: "send"; from: ClientId; event: DemoEvent } | { type: "reset" };
export const maxMessageLength = 80;
export const initialConnectionState: ConnectionState = { connected: { A: false, B: false }, received: { A: 0, B: 0 }, last: null };

export function reduceConnection(state: ConnectionState, action: ConnectionAction): ConnectionState {
  if (action.type === "reset") return initialConnectionState;
  if (action.type === "toggle") return { ...state, connected: { ...state.connected, [action.client]: !state.connected[action.client] }, last: null };
  const from = action.from;
  const to: ClientId = from === "A" ? "B" : "A";
  const text = action.event.payload.text;
  const status: DeliveryStatus = !state.connected[from] ? "sender-offline"
    : !text.trim() || text.length > maxMessageLength ? "invalid"
    : !state.connected[to] ? "recipient-offline" : "delivered";
  return {
    ...state,
    received: status === "delivered" ? { ...state.received, [to]: state.received[to] + 1 } : state.received,
    last: { from, to, status, event: action.event },
  };
}

export const connectedSystemsCopy = {
  prototype: { en: "Conceptual simulation", es: "Simulación conceptual" },
  caption: { en: "A local simulation inspired by Socket.IO: two clients exchange a typed event through a conceptual server. No network connection, authentication or actual Socket.IO delivery is performed.", es: "Simulación local inspirada en Socket.IO: dos clientes intercambian un evento tipado mediante un servidor conceptual. No realiza conexiones de red, autenticación ni entregas reales mediante Socket.IO." },
  client: { en: "Client", es: "Cliente" }, server: { en: "Server", es: "Servidor" },
  online: { en: "Connected", es: "Conectado" }, offline: { en: "Disconnected", es: "Desconectado" },
  connect: { en: "Connect", es: "Conectar" }, disconnect: { en: "Disconnect", es: "Desconectar" },
  received: { en: "Received", es: "Recibidos" }, message: { en: "Message (max. 80 characters)", es: "Mensaje (máx. 80 caracteres)" },
  send: { en: "Send from", es: "Enviar desde" }, reset: { en: "Reset", es: "Restablecer" },
  idle: { en: "Connect both clients and send a message.", es: "Conecta ambos clientes y envía un mensaje." },
  "sender-offline": { en: "Sender disconnected. Event not sent.", es: "Emisor desconectado. Evento no enviado." },
  invalid: { en: "Invalid payload: enter 1–80 characters, not only whitespace.", es: "Payload inválido: introduce de 1 a 80 caracteres, no solo espacios." },
  "recipient-offline": { en: "Recipient disconnected. Event not delivered.", es: "Receptor desconectado. Evento no entregado." },
  delivered: { en: "Event delivered", es: "Evento entregado" },
  principle: { en: "This demo uses direct delivery and does not queue or replay missed events on reconnection. Real Socket.IO behavior depends on configuration and application logic.", es: "Esta demo usa entrega directa y no almacena ni reenvía eventos perdidos al reconectar. El comportamiento real de Socket.IO depende de la configuración y la lógica de la aplicación." },
  noScript: { en: "Enable JavaScript to operate the simulation. The diagram and explanation remain readable.", es: "Activa JavaScript para utilizar la simulación. El diagrama y la explicación siguen siendo legibles." },
} satisfies Record<string, LocalizedText>;
