import { useParams, Link } from "wouter";
import { Bath, BedDouble, Check, ChevronRight, FileText, Heart, LayoutGrid, MapPin, MessageSquareText, Ruler, Share2, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import SiteHeader from "@/components/real-estate/SiteHeader";
import SiteFooter from "@/components/real-estate/SiteFooter";
import FloatingWhatsAppButton from "@/components/real-estate/FloatingWhatsAppButton";
import PropertyGallery from "@/components/real-estate/PropertyGallery";
import PropertyAside from "@/components/real-estate/PropertyAside";
import LeadInquiryForm from "@/components/real-estate/LeadInquiryForm";
import WhatsAppIcon from "@/components/real-estate/WhatsAppIcon";
import NotFound from "@/pages/NotFound";
import { usePublicProperties } from "@/lib/usePublicProperties";
import { toast } from "sonner";
import { createWhatsAppUrl } from "@/lib/contact";
import { isPlaceholderText, propertyMetaDescription, propertyMetaImage, propertyPublicUrl, propertyShareText, PUBLIC_SITE_URL } from "@/lib/propertyMeta";
import { usePageMetadata } from "@/lib/usePageMetadata";

const technicalFactIcon = (label: string) => {
  if (label.startsWith("Superficie")) return Ruler;
  if (label === "Ambientes") return LayoutGrid;
  if (label === "Dormitorios") return BedDouble;
  if (label === "Baños") return Bath;
  return FileText;
};

const technicalFactTone = (label: string) => {
  if (label === "Superficie cubierta") return "teal";
  if (label.startsWith("Superficie")) return "blue";
  if (label === "Ambientes") return "violet";
  if (label === "Dormitorios") return "amber";
  if (label === "Baños") return "rose";
  return "green";
};

export default function PropertyDetail() {
  const { slug } = useParams();
  const { properties, loading, error } = usePublicProperties();
  const property = properties.find((item) => item.slug === (slug ?? ""));
  const [saved, setSaved] = useState(false);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    setDescriptionExpanded(false);
  }, [slug]);

  const pageMetadata = useMemo(() => {
    if (!property) return {
      title: "Propiedad | RIVIERA Inmobiliaria",
      description: "Consultá propiedades en Traslasierra con RIVIERA Inmobiliaria.",
      url: `${PUBLIC_SITE_URL}/propiedad/${encodeURIComponent(slug ?? "")}/`,
      robots: "noindex,follow",
    };
    const url = propertyPublicUrl(property);
    const image = propertyMetaImage(property);
    return {
      title: `${property.title} | RIVIERA Inmobiliaria`,
      description: propertyMetaDescription(property),
      url,
      image,
      robots: property.demo ? "noindex,follow" : "index,follow",
      jsonLd: property.demo ? undefined : {
        "@context": "https://schema.org",
        "@type": "RealEstateListing",
        name: property.title,
        description: propertyMetaDescription(property),
        url,
        image,
        offers: {
          "@type": "Offer",
          price: property.price,
          priceCurrency: property.currency,
          availability: property.status === "published" ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
          url,
        },
        provider: { "@type": "RealEstateAgent", name: "RIVIERA Inmobiliaria", url: PUBLIC_SITE_URL },
      },
    };
  }, [property, slug]);
  usePageMetadata(pageMetadata);

  if (loading) return <div className="app-shell property-detail-shell"><SiteHeader /><main className="detail-page"><div className="empty-state" role="status"><p>Cargando propiedad…</p></div></main><SiteFooter /></div>;
  if (error) return <div className="app-shell property-detail-shell"><SiteHeader /><main className="detail-page"><div className="empty-state"><h2>No pudimos cargar esta propiedad.</h2><p>Revisá la conexión con Supabase e intentá nuevamente.</p><Link href="/">Volver al catálogo</Link></div></main><SiteFooter /></div>;
  if (!property) return <NotFound />;

  const technicalFacts: [string, string][] = [
    ["Superficie", `${property.surface.toLocaleString("es-AR")} ${property.surfaceUnit === "ha" ? "ha" : "m²"}`],
    ...(property.coveredSurface && property.coveredSurface > 0 ? [["Superficie cubierta", `${property.coveredSurface.toLocaleString("es-AR")} m²`] as [string, string]] : []),
    ...(property.rooms ? [["Ambientes", String(property.rooms)] as [string, string]] : []),
    ...(property.bedrooms ? [["Dormitorios", String(property.bedrooms)] as [string, string]] : []),
    ...(property.bathrooms ? [["Baños", String(property.bathrooms)] as [string, string]] : []),
    ...(property.legalStatus.trim() && property.legalStatus.trim().toLowerCase() !== "a confirmar" ? [["Documentación", property.legalStatus.trim()] as [string, string]] : []),
  ];
  const descriptionParagraphs = property.description.split(/\r?\n+/).map((paragraph) => paragraph.trim()).filter((paragraph) => paragraph && !isPlaceholderText(paragraph));
  const visibleFeatures = property.features.filter((feature) => feature.trim() && !isPlaceholderText(feature));
  const descriptionText = descriptionParagraphs.join(" ");
  const isDescriptionLong = descriptionText.length > 260;
  const shareUrl = propertyPublicUrl(property);
  const shareText = propertyShareText(property, shareUrl);
  const inquiryUrl = createWhatsAppUrl(`Hola, me interesa consultar por ${property.title}.`);
  const scrollToInquiry = () => {
    const inquiry = document.getElementById("property-inquiry-form");
    if (!inquiry) { window.open(inquiryUrl, "_blank", "noopener,noreferrer"); return; }
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    inquiry.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    window.setTimeout(() => document.getElementById("lead-name")?.focus({ preventScroll: true }), reducedMotion ? 0 : 500);
  };
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: property.title, text: shareText, url: shareUrl });
      else { await navigator.clipboard.writeText(shareUrl); toast.success("Enlace de la propiedad copiado."); }
    } catch (shareError) {
      if (shareError instanceof Error && shareError.name !== "AbortError") toast.error("No se pudo compartir la publicación.");
    }
  };

  return (
    <div className="app-shell property-detail-shell">
      <SiteHeader />
      <main className="detail-page">
        <nav className="breadcrumbs" aria-label="Ruta de navegación">
          <Link href="/">Inicio</Link><ChevronRight size={14} aria-hidden="true" /><span>{property.region.split(",")[0]}</span><ChevronRight size={14} aria-hidden="true" /><span>{property.location.split(",").at(-1)?.trim()}</span><ChevronRight size={14} aria-hidden="true" /><strong>{property.category}</strong>
        </nav>
        <div className="detail-title-row" data-scroll-reveal>
          <div>
            <div className="detail-kicker"><span className="detail-operation-pill">{property.operation}</span><span className="detail-category-label">{property.category}</span>{!property.demo && (property.status === "sold" || property.status === "rented") && <span className={property.status === "sold" ? "property-status-sold" : "property-status-rented"}>{property.status === "sold" ? "VENDIDO" : "ALQUILADO"}</span>}</div>
            <h1>{property.title}</h1>
            <div className="detail-location-row">
              <p className="detail-location"><span className="detail-location-icon"><MapPin size={17} aria-hidden="true" /></span><span className="detail-location-copy"><strong>{property.location}</strong><small>{property.region}</small></span></p>
              <div className="property-cpi-mark" aria-label="Logo CPI">
              <img
                src="https://cpicordoba.org.ar/wp-content/uploads/2023/08/logo-amarillo-1.png"
                alt="Logo CPI"
                loading="lazy"
                decoding="async"
              />
              </div>
            </div>
          </div>
          <button className={`save-property ${saved ? "is-saved" : ""}`} type="button" aria-label={saved ? "Quitar de favoritos" : "Guardar propiedad"} aria-pressed={saved} onClick={() => { setSaved(!saved); toast.success(saved ? "Quitado de guardados" : "Guardado en este dispositivo"); }}><Heart size={19} fill={saved ? "currentColor" : "none"} /></button>
        </div>

        <div className="detail-layout" data-scroll-reveal>
          <div className="detail-main-column">
            <PropertyGallery images={property.images} title={property.title} coverFit={property.coverFit} coverPosition={property.coverPosition} />
            <section className="detail-content-card" aria-labelledby="detail-content-heading">
              <div className="content-card-header">
                <div className="detail-heading-copy">
                  <span className="detail-heading-mark" aria-hidden="true"><Sparkles size={18} /></span>
                  <h2 id="detail-content-heading">Información de la propiedad</h2>
                </div>
                <button className="text-share" type="button" aria-label="Compartir esta propiedad" onClick={share}>
                  <Share2 size={16} aria-hidden="true" /><span>Compartir</span>
                </button>
              </div>
              {descriptionText
                ? <section className="description-block" aria-labelledby="property-description-heading">
                    <div className="detail-section-heading">
                      <span className="detail-section-icon" aria-hidden="true"><FileText size={16} /></span>
                      <h3 id="property-description-heading">Descripción</h3>
                    </div>
                    <p className={`property-description${isDescriptionLong && !descriptionExpanded ? " is-collapsed" : ""}`}>{descriptionText}</p>
                    {isDescriptionLong && <button className="description-toggle" type="button" aria-expanded={descriptionExpanded} onClick={() => setDescriptionExpanded(!descriptionExpanded)}>{descriptionExpanded ? "Ver menos" : "Leer más"}</button>}
                  </section>
                : <div className="description-pending" role="status"><span className="description-pending-icon" aria-hidden="true"><FileText size={15} /></span><span>Descripción no disponible</span></div>}
              {visibleFeatures.length > 0 && (
                <section className="detail-highlights" aria-labelledby="property-highlights-heading">
                  <div className="detail-section-heading">
                    <span className="detail-section-icon detail-section-icon-highlight" aria-hidden="true"><Sparkles size={17} /></span>
                    <h3 id="property-highlights-heading">Lo que destaca</h3>
                  </div>
                  <div className="feature-list">{visibleFeatures.map((feature, index) => <span key={`${feature}-${index}`}><Check size={15} aria-hidden="true" /> {feature}</span>)}</div>
                </section>
              )}
              <section className="technical-sheet" aria-labelledby="technical-sheet-heading">
                <div className="technical-sheet-header">
                  <h3 id="technical-sheet-heading">Datos clave</h3>
                </div>
                <dl className="technical-grid">
                  {technicalFacts.map(([label, value]) => {
                    const FactIcon = technicalFactIcon(label);
                    return <div className={`technical-fact technical-fact--${technicalFactTone(label)}`} key={label}><dt><span className="technical-fact-icon" aria-hidden="true"><FactIcon size={16} /></span>{label}</dt><dd>{value}</dd></div>;
                  })}
                </dl>
              </section>
            </section>
            {!property.demo && <LeadInquiryForm propertyId={property.id} propertyTitle={property.title} />}
          </div>
          <PropertyAside property={property} />
        </div>
      </main>
      <SiteFooter />
      <FloatingWhatsAppButton message={`Hola, me interesa consultar por ${property.title}.`} />
      <div className="property-mobile-cta">
        {property.demo ? <a className="button button-primary" href={inquiryUrl} target="_blank" rel="noopener noreferrer"><MessageSquareText size={17} /> Consultar</a> : <button className="button button-primary" type="button" onClick={scrollToInquiry}><MessageSquareText size={17} /> Consultar</button>}
        <a className="button button-whatsapp" href={inquiryUrl} target="_blank" rel="noopener noreferrer" aria-label="Consultar esta propiedad por WhatsApp"><WhatsAppIcon size={19} /></a>
      </div>
    </div>
  );
}
