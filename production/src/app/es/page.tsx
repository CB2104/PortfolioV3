import { HomePage } from "../../features/home/HomePage";
import { homeMetadata, portfolioMetadata } from "@/lib/portfolio-seo";

export const metadata = portfolioMetadata("es", { kind: "home" }, homeMetadata.es);

export default function Home() {
  return <HomePage locale="es" />;
}
