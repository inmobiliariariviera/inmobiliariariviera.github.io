import { Facebook, Instagram, Mail, Youtube } from "lucide-react";
import { Link } from "wouter";
import { BUSINESS_EMAIL, createWhatsAppUrl } from "@/lib/contact";
import { createFacebookShareUrl, INSTAGRAM_PROFILE_URL, YOUTUBE_CHANNEL_URL } from "@/lib/social";
import WhatsAppIcon from "@/components/real-estate/WhatsAppIcon";

export default function SiteFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="site-footer" data-scroll-reveal>
      <div className="footer-bottom footer-bottom-minimal">
        <Link href="/" className="footer-brand-lockup footer-minimal-brand" aria-label="RIVIERA — inicio">
          <span className="footer-logo-mark"><img src={`${import.meta.env.BASE_URL}riviera-brand-mark.png`} alt="" /></span>
          <span className="footer-brand"><strong>RIVIERA</strong></span>
        </Link>
        <a className="footer-email-link" href={`mailto:${BUSINESS_EMAIL}`} aria-label={`Enviar correo a ${BUSINESS_EMAIL}`}>
          <Mail size={15} aria-hidden="true" />
          <span>{BUSINESS_EMAIL}</span>
        </a>
        <nav className="footer-social-icons" aria-label="Redes sociales y contacto de RIVIERA">
          <a className="footer-social-icon" href={createWhatsAppUrl("Hola, quiero hacer una consulta inmobiliaria.")} target="_blank" rel="noopener noreferrer" aria-label="Escribir a RIVIERA por WhatsApp" title="WhatsApp">
            <WhatsAppIcon size={17} />
          </a>
          <a className="footer-social-icon" href={INSTAGRAM_PROFILE_URL} target="_blank" rel="noopener noreferrer" aria-label="Instagram de RIVIERA" title="Instagram">
            <Instagram size={17} aria-hidden="true" />
          </a>
          <a className="footer-social-icon" href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noopener noreferrer" aria-label="Canal de YouTube de RIVIERA" title="YouTube">
            <Youtube size={17} aria-hidden="true" />
          </a>
          <a className="footer-social-icon" href={createFacebookShareUrl()} target="_blank" rel="noopener noreferrer" aria-label="Compartir el sitio de RIVIERA en Facebook" title="Compartir en Facebook">
            <Facebook size={17} aria-hidden="true" />
          </a>
        </nav>
        <span className="footer-legal-cluster">
          <span className="footer-copyright" data-text={`© ${currentYear} RIVIERA`}>© {currentYear} RIVIERA</span>
          <span className="footer-cpi-registration" aria-label="Logo CPI, matrícula 2390324">
            <img
              className="footer-cpi-logo"
              src="https://cpicordoba.org.ar/wp-content/uploads/2023/08/logo-amarillo-1.png"
              alt="Logo CPI"
              loading="lazy"
              decoding="async"
            />
            <span>Mat. 2390324</span>
          </span>
        </span>
      </div>
    </footer>
  );
}
