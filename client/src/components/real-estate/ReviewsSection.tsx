import { ExternalLink, Star } from "lucide-react";

// Búsqueda genérica hasta que exista la ficha oficial y su enlace de reseñas.
export const GOOGLE_REVIEW_URL = "https://www.google.com/maps/search/?api=1&query=Inmobiliaria%20Riviera%20Traslasierra";

export default function ReviewsSection() {
  return (
    <section className="reviews-section reviews-google-only" id="resenas" aria-labelledby="resenas-heading" data-scroll-reveal>
      <div className="reviews-google-copy">
        <span className="eyebrow">RESEÑAS RIVIERA</span>
        <h2 id="resenas-heading">Tu experiencia puede ayudar a otros.</h2>
        <p>Aún no contamos con una ficha pública. Por ahora, esta es solo una vista previa de cómo se verán las estrellas.</p>
        <div className="google-rating-preview" role="img" aria-label="Valoración ilustrativa de cinco estrellas; ficha aún no publicada en Google Maps">
          <div className="google-rating-score">
            <strong>5,0</strong>
            <span className="google-rating-stars" aria-hidden="true">
              {Array.from({ length: 5 }, (_, index) => <Star key={index} size={16} fill="currentColor" className="google-rating-star" />)}
            </span>
          </div>
          <span className="google-rating-meta"><strong>Valoración de ejemplo</strong><small>Sin ficha activa en Google Maps</small></span>
        </div>
      </div>
      <a className="button button-primary reviews-google-button" href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer">
        <Star size={16} /> Buscar en Google Maps <ExternalLink size={14} />
      </a>
    </section>
  );
}
