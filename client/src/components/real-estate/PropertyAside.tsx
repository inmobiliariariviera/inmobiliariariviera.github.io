import { ArrowRight, MessageSquareText } from "lucide-react";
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
      <section className="price-card" aria-label="Precio y consulta de la propiedad">
        <div className="price-card-top">
          <span className="eyebrow">Precio {isRental ? "de alquiler" : "de venta"}</span>
          <span className="price-operation-pill">{property.operation}</span>
        </div>
        <p className="price-total">
          {formatPrice(property.price, property.currency)}
          {isRental && <span className="price-frequency">/ mes</span>}
        </p>
        {!property.demo && property.status === "sold" && <span className="price-status-pill property-status-sold">Vendido</span>}
        {!property.demo && property.status === "rented" && <span className="price-status-pill property-status-rented">Alquilado</span>}
        <div className="price-card-divider" aria-hidden="true" />
        <div className="price-card-action">
          <p className="price-card-support">Consultá disponibilidad o coordiná una visita.</p>
          {!property.demo ? (
            <button className="button button-primary property-inquiry-cta" type="button" onClick={scrollToInquiry}>
              <MessageSquareText size={17} aria-hidden="true" />
              <span>Consultar propiedad</span>
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          ) : (
            <a className="button button-primary property-inquiry-cta" href={createWhatsAppUrl(`Hola, me interesa consultar por ${property.title}.`)} target="_blank" rel="noopener noreferrer">
              <MessageSquareText size={17} aria-hidden="true" />
              <span>Consultar propiedad</span>
              <ArrowRight size={17} aria-hidden="true" />
            </a>
          )}
        </div>
      </section>
    </aside>
  );
}
