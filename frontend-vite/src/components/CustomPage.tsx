import { useParams } from "react-router-dom";
import { ManagedShowcasePage } from "./ManagedShowcasePage";

export function CustomPage() {
  const { slug } = useParams();

  if (!slug) {
    return null;
  }

  return <ManagedShowcasePage eyebrow="Pagina" slug={slug} />;
}
