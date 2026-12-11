export const COMPANY = {
  name: "Lenoo AI",
  domain: "lenooai.com",
  phone: "+971 50 195 1590",
  phoneTel: "+971501951590",
  whatsapp: "971501951590",
  email: "info@lenooai.com",
  address: "Dubai, UAE",
  hours: "Sun–Thu · 9:00 am–6:00 pm GST",
  linkedinSlug: "lenoo-ai-dubai",
  // Fallback used when integration.calendly_url isn't set in admin settings (Settings →
  // Integrations → Scheduling & CRM) — that field overrides this at render time.
  // Point it at the event, not the profile, or visitors get an extra "pick a meeting" screen.
  calendlyUrl: "https://calendly.com/chadihossam1/30min",
  twitter: "",
  instagram: "",
  facebook: "",
  youtube: "",
  tiktok: "",
} as const;
