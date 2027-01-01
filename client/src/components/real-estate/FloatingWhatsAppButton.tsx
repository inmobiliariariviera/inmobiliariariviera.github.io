import { createWhatsAppUrl } from "@/lib/contact";
import WhatsAppIcon from "@/components/real-estate/WhatsAppIcon";

type FloatingWhatsAppButtonProps = {
  message?: string;
};

export default function FloatingWhatsAppButton({ message = "Hola, quiero hacer una consulta inmobiliaria." }: FloatingWhatsAppButtonProps) {
  return (
    <a
      className="floating-whatsapp-button"
      href={createWhatsAppUrl(message)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribir a RIVIERA Inmobiliaria por WhatsApp"
      title="Escribir por WhatsApp"
    >
      <WhatsAppIcon size={22} />
      <span>Escribinos por WhatsApp</span>
    </a>
  );
}
