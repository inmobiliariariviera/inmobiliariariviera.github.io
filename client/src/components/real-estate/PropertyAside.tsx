import { MessageSquareText } from "lucide-react";
import type { Property } from "@/data/properties";
import { formatPrice } from "@/data/properties";
import { createWhatsAppUrl } from "@/lib/contact";

export default function PropertyAside({ property }: { property: Property }) {
  const isRental = property.operation === "Alquiler";
  const scrollToInquiry = () => {
    const inquiry = document.getElementById("property-inquiry-form");
    if (!inquiry) {
      window.open(createWhatsAppUrl(`Hola, me interesa consultar por ${property.title}.`), "_blank", "noopener,noreferrer");
      return;
    }
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    inquiry.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    window.setTimeout(() => document.getElementById("lead-name")?.focus({ preventScroll: true }), reducedMotion ? 0 : 500);
  };

  return (
    <aside className="property-aside">
      <section className="price-card">
        <div className="price-card-top"><span className="eyebrow">Precio {isRental ? "de alquiler" : "de venta"}</span></div>
        <p className="price-total">{formatPrice(property.price, property.currency)}{isRental && <span style={{ fontSize: 12, fontWeight: 500, letterSpacing: 0 }}> / mes</span>}</p>
        <div className="price-badges"><span>{property.operation}</span>{!property.demo && property.status === "sold" && <span className="property-status-sold">Vendido</span>}{!property.demo && property.status === "rented" && <span className="property-status-rented">Alquilado</span>}</div>
        {!property.demo ? <button className="button button-primary property-inquiry-cta" type="button" onClick={scrollToInquiry}><MessageSquareText size={17} /> Consultar propiedad</button> : <a className="button button-primary property-inquiry-cta" href={createWhatsAppUrl(`Hola, me interesa consultar por ${property.title}.`)} target="_blank" rel="noopener noreferrer"><MessageSquareText size={17} /> Consultar propiedad</a>}
      </section>
    </aside>
  );
}
