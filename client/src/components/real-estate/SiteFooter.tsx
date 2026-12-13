import { Mail } from "lucide-react";
import { Link } from "wouter";
import { BUSINESS_EMAIL } from "@/lib/contact";

export default function SiteFooter() {
  return (
    <footer className="site-footer" data-scroll-reveal>
      <div className="footer-bottom footer-bottom-minimal">
        <Link href="/" className="footer-brand-lockup footer-minimal-brand" aria-label="RIVIERA — inicio">
          <span className="footer-logo-mark"><img src={`${import.meta.env.BASE_URL}riviera-brand-mark.png`} alt="Isotipo de montaña de RIVIERA" /></span>
          <span className="footer-brand"><strong>RIVIERA</strong></span>
        </Link>
        <a className="footer-email-link" href={`mailto:${BUSINESS_EMAIL}`} aria-label={`Enviar correo a ${BUSINESS_EMAIL}`}>
          <Mail size={15} aria-hidden="true" />
          <span>Gmail: {BUSINESS_EMAIL}</span>
        </a>
        <div className="footer-cpi-registration">
          <span className="footer-cpi-label">MATRÍCULA PROFESIONAL</span>
          <a href="https://cpicordoba.org.ar/" target="_blank" rel="noopener noreferrer" aria-label="CPI Córdoba — Colegio Profesional de Inmobiliarios">
            <img
              className="footer-cpi-logo"
              src="https://cpicordoba.org.ar/wp-content/uploads/2023/08/logo-amarillo-1.png"
              alt="CPI Córdoba — Colegio Profesional de Inmobiliarios"
              loading="lazy"
              decoding="async"
            />
          </a>
        </div>
        <span className="footer-copyright" data-text="© 2026 RIVIERA">© 2026 RIVIERA</span>
      </div>
    </footer>
  );
}
