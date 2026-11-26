import type { LocalizedText } from "../../../content/types";

export type DemoProduct = Readonly<{
  id: string;
  unitPriceCents: number;
  currency: "USD";
}>;

export const demoProduct: DemoProduct = {
  id: "demo-product",
  unitPriceCents: 1200,
  currency: "USD",
};

export const initialQuantity = 2;
export const maxQuantity = 9;

export function changeQuantity(quantity: number, step: -1 | 1): number {
  return Math.min(maxQuantity, Math.max(0, quantity + step));
}

export function deriveSubtotalCents(quantity: number, product: DemoProduct): number {
  return quantity * product.unitPriceCents;
}

export const anatomyCopy = {
  prototype: { en: "Conceptual demo", es: "Demo conceptual" },
  caption: {
    en: "A small React example: a typed product supplies the unit price, a user action updates quantity, and the subtotal is derived from those inputs. Illustrative values, not project data.",
    es: "Un ejemplo pequeño de React: un producto tipado aporta el precio unitario, una acción actualiza la cantidad y el subtotal se deriva de esos datos. Valores ilustrativos, no datos de un proyecto.",
  },
  cart: { en: "Cart control", es: "Control del carrito" },
  product: { en: "Demo product", es: "Producto de ejemplo" },
  unitPrice: { en: "Unit price", es: "Precio unitario" },
  quantity: { en: "Quantity", es: "Cantidad" },
  decrease: { en: "Decrease quantity", es: "Reducir cantidad" },
  increase: { en: "Increase quantity", es: "Aumentar cantidad" },
  reset: { en: "Reset", es: "Restablecer" },
  subtotal: { en: "Subtotal (derived)", es: "Subtotal (derivado)" },
  contract: { en: "Typed data", es: "Datos tipados" },
  action: { en: "User action", es: "Acción del usuario" },
  actionDetail: { en: "Quantity controls", es: "Controles de cantidad" },
  state: { en: "Application state", es: "Estado de aplicación" },
  derived: { en: "Derived output", es: "Resultado derivado" },
  view: { en: "Rendered interface", es: "Interfaz renderizada" },
  principle: {
    en: "Store quantity, not a second subtotal. Compute the result from the current inputs on each render.",
    es: "Guardar la cantidad, no un segundo subtotal. Calcular el resultado a partir de los datos actuales en cada render.",
  },
  noScript: { en: "Enable JavaScript to change the illustrative quantity. The example and its calculation remain readable.", es: "Activa JavaScript para cambiar la cantidad ilustrativa. El ejemplo y su cálculo siguen disponibles." },
} satisfies Record<string, LocalizedText>;
