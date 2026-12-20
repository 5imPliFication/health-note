/* Supabase sync settings. Leave empty to run local-only.
   Use ONLY the Project URL and the publishable (anon) key. They are meant to be public;
   Row Level Security in supabase/schema.sql is what protects the data.
   NEVER put the service_role / secret key here. */
window.HN_CONFIG = {
  supabaseUrl: 'https://kyhiifiencdaipejpbci.supabase.co',      // e.g. 'https://abcdefgh.supabase.co'
  supabaseKey: 'sb_publishable_ob5NTBColv5qjjSaveHe4Q_AgJ1TmjT',      // publishable key: 'sb_publishable_…' (or the legacy anon key)
  turnstileSiteKey: '', // optional: Cloudflare Turnstile site key, if CAPTCHA is on in Supabase
  googleSignIn: false,  // set to true once the Google provider is turned on in Supabase
};
