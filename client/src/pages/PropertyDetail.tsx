import { useParams, Link } from "wouter";
import { Check, ChevronRight, Heart, MapPin, MessageSquareText, Share2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import SiteHeader from "@/components/real-estate/SiteHeader";
import SiteFooter from "@/components/real-estate/SiteFooter";
import PropertyGallery from "@/components/real-estate/PropertyGallery";
import PropertyAside from "@/components/real-estate/PropertyAside";
import LeadInquiryForm from "@/components/real-estate/LeadInquiryForm";
import WhatsAppIcon from "@/components/real-estate/WhatsAppIcon";
import NotFound from "@/pages/NotFound";
import { usePublicProperties } from "@/lib/usePublicProperties";
import { toast } from "sonner";
import { createWhatsAppUrl } from "@/lib/contact";
import { propertyMetaDescription, propertyMetaImage, propertyPublicUrl, propertyShareText, PUBLIC_SITE_URL } from "@/lib/propertyMeta";
import { usePageMetadata } from "@/lib/usePageMetadata";

export default function PropertyDetail() {
  const { slug } = useParams();
  const { properties, loading, error } = usePublicProperties();
  const property = properties.find((item) => item.slug === (slug ?? ""));
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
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
            {!property.demo && (property.status === "sold" || property.status === "rented") && <div className="detail-badges">{property.status === "sold" ? <span className="property-status-sold">VENDIDO</span> : <span className="property-status-rented">ALQUILADO</span>}</div>}
            <h1>{property.title}</h1>
            <p className="detail-location"><MapPin size={17} aria-hidden="true" /> {property.location}, {property.region}</p>
          </div>
          <button className={`save-property ${saved ? "is-saved" : ""}`} type="button" aria-label={saved ? "Quitar de favoritos" : "Guardar propiedad"} aria-pressed={saved} onClick={() => { setSaved(!saved); toast.success(saved ? "Quitado de guardados" : "Guardado en este dispositivo"); }}><Heart size={19} fill={saved ? "currentColor" : "none"} /></button>
        </div>

        <div className="detail-layout" data-scroll-reveal>
          <div className="detail-main-column">
            <PropertyGallery images={property.images} title={property.title} coverFit={property.coverFit} coverPosition={property.coverPosition} />
            <section className="detail-content-card">
              <div className="content-card-header"><div><span className="eyebrow">DETALLES DE LA PROPIEDAD</span><h2>Una descripción clara del lugar.</h2></div><button className="text-share" type="button" onClick={share}><Share2 size={16} /> Compartir</button></div>
              <section className="description-block"><h3>Descripción</h3><p className="property-description">{property.description}</p></section>
              {property.features.length > 0 && <div className="feature-list">{property.features.map((feature) => <span key={feature}><Check size={15} /> {feature}</span>)}</div>}
              <section className="technical-sheet" aria-labelledby="technical-sheet-heading">
                <h3 id="technical-sheet-heading">Datos de la propiedad</h3>
                <dl>{technicalFacts.map(([label, value]) => <div className="technical-row" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
              </section>
            </section>
            {!property.demo && <LeadInquiryForm propertyId={property.id} propertyTitle={property.title} />}
          </div>
          <PropertyAside property={property} />
        </div>
      </main>
      <SiteFooter />
      <div className="property-mobile-cta">
        {property.demo ? <a className="button button-primary" href={inquiryUrl} target="_blank" rel="noopener noreferrer"><MessageSquareText size={17} /> Consultar</a> : <button className="button button-primary" type="button" onClick={scrollToInquiry}><MessageSquareText size={17} /> Consultar</button>}
        <a className="button button-whatsapp" href={inquiryUrl} target="_blank" rel="noopener noreferrer" aria-label="Consultar esta propiedad por WhatsApp"><WhatsAppIcon size={19} /></a>
      </div>
    </div>
  );
}
