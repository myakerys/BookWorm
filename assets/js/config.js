// ==========================================================
//  Bookworm site settings — the ONLY file you need to edit
//  to connect the live database (see SETUP.md, step 3).
// ==========================================================
export const CONFIG = {
  // From Supabase → Project Settings → API ("Project URL").
  SUPABASE_URL: 'https://jddzjcayzifhigmvnpjd.supabase.co',

  // From Supabase → Project Settings → API → "anon public" key.
  // This key is meant to be public. NEVER paste the "service_role" key here.
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpkZHpqY2F5emlmaGlnbXZucGpkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzOTQ3MTIsImV4cCI6MjExMTk3MDcxMn0.2__d6gRXNrG9c0BudPlA5yhQbK_B7IfFed0MUplQQaM',

  // The public address of the shop (used for the QR code and share links).
  SITE_URL: 'https://bookworm.bookwormera.workers.dev/',

  // Public key for order notifications (safe to share). Its private twin lives
  // only in Supabase → Edge Functions → Secrets. Never put the private one here.
  VAPID_PUBLIC_KEY: 'BFwTyH_QV2MyBLnWbqLMErzWZDJPJMeTLAMcPfThdg90JIqTqLQaY01bW0GoYo4xebNG1hK8cv3Ak7igPY80Wfg',
};

export const IS_LIVE = Boolean(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);
