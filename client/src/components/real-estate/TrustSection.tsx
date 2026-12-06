import { FileCheck2, MapPinned, MessageCircle, UserRoundCheck } from "lucide-react";
import type { Property } from "@/data/properties";

const servicePrinciples = [
  {
    icon: UserRoundCheck,
    title: "Atención personalizada",
    description: "Un trato cercano para conversar cada búsqueda y cada operación.",
  },
  {
    icon: MapPinned,
    title: "Conocimiento de Traslasierra",
    description: "Acompañamiento con mirada local sobre la zona y sus localidades.",
  },
  {
    icon: FileCheck2,
    title: "Acompañamiento documental",
    description: "Orientación durante la revisión de la documentación de cada propiedad.",
  },
  {
    icon: MessageCircle,
    title: "Contacto directo",
    description: "Podés escribirle al equipo de RIVIERA por WhatsApp.",
  },
];

type FeaturedProperty = Pick<Property, "title" | "location" | "images">;

export default function TrustSection({ featuredProperties = [] }: { featuredProperties?: FeaturedProperty[] }) {
  const featured = featuredProperties.slice(0, 2).filter((property) => property.images[0]);

  return (
    <section className="trust-section" id="confianza" aria-labelledby="trust-heading" data-scroll-reveal>
      <div className="trust-intro-layout">
        <div className="trust-intro">
          <span className="eyebrow">UNA ATENCIÓN CERCANA</span>
          <h2 id="trust-heading">Acompañamiento claro, de principio a fin.</h2>
          <p>Conocé cómo trabajamos antes de dar el próximo paso.</p>
        </div>
        <div className="trust-photo-grid" aria-label="Imágenes de propiedades publicadas">
          {featured.length ? featured.map((property) => (
            <figure className="trust-photo-card" key={`${property.title}-${property.images[0]}`}>
              <img
                src={property.images[0]}
                alt={`${property.title}, en ${property.location}`}
                loading="lazy"
                onError={(event) => { event.currentTarget.hidden = true; }}
              />
              <figcaption><strong>{property.title}</strong><span>{property.location}</span></figcaption>
            </figure>
          )) : (
            <div className="trust-photo-placeholder" role="img" aria-label="Ilustración de las sierras de Traslasierra">
              <span className="trust-placeholder-sun" />
              <span className="trust-placeholder-ridge trust-placeholder-ridge-back" />
              <span className="trust-placeholder-ridge trust-placeholder-ridge-front" />
              <strong>Traslasierra, Córdoba</strong>
            </div>
          )}
        </div>
      </div>
      <div className="trust-principles">
        {servicePrinciples.map(({ icon: Icon, title, description }) => (
          <article className="trust-principle" key={title}>
            <span className="trust-icon"><Icon size={19} aria-hidden="true" /></span>
            <h3>{title}</h3>
            <p>{description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
