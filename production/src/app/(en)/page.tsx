import { HomePage } from "../../features/home/HomePage";
import { homeMetadata, portfolioMetadata } from "@/lib/portfolio-seo";

export const metadata = portfolioMetadata("en", { kind: "home" }, homeMetadata.en);

export default function Home() {
  return <HomePage locale="en" />;
}
