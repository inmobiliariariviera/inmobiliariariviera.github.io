import { ExternalLink, Star } from "lucide-react";

// Reemplazar por el enlace "Pedir reseñas" del Perfil de Empresa de Google.
export const GOOGLE_REVIEW_URL = "https://www.google.com/maps/search/?api=1&query=Inmobiliaria%20Riviera%20Traslasierra";

export default function ReviewsSection() {
  return (
    <section className="reviews-section reviews-google-only" id="resenas" aria-labelledby="resenas-heading" data-scroll-reveal>
      <div className="reviews-google-copy">
        <span className="eyebrow">RESEÑAS RIVIERA</span>
        <h2 id="resenas-heading">Tu experiencia puede ayudar a otros.</h2>
        <p>Si ya trabajaste con nosotros, dejá tu opinión directamente en Google Maps.</p>
      </div>
      <a className="button button-primary reviews-google-button" href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer">
        <Star size={16} /> Dejar reseña en Google Maps <ExternalLink size={14} />
      </a>
    </section>
  );
}
