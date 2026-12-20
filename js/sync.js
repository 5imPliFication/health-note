'use strict';
/* Optional Supabase sync. One row per user holds the whole state as JSON.
   With no config the app stays local-only. Conflicts: the copy with the newer updatedAt wins. */

const Sync = {
  client: null, user: null, state: 'off', lastAt: 0, lastPull: 0, timer: 0, captchaToken: '', email: '',

  cfg() { return window.HN_CONFIG || {}; },
  enabled() { const c = this.cfg(); return !!(c.supabaseUrl && c.supabaseKey); },
  set(st) { this.state = st; this.renderStatus(); },

  renderStatus() {
    const el = $('#sync-status');
    if (!el) return;
    if (!this.enabled()) { el.innerHTML = ''; return; }
    const label = t('sync.s.' + this.state);
    el.innerHTML = `<a href="#/settings" class="sync s-${this.state}" title="${esc(label)}"><i></i><span>${esc(label)}</span></a>`;
  },

  async init() {
    if (!this.enabled()) return;
    this.set('connecting');
    try {
      const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
      const c = this.cfg();
      this.client = createClient(c.supabaseUrl, c.supabaseKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      });
      this.client.auth.onAuthStateChange((event, session) => {
        const u = session?.user || null;
        const changed = (u && u.id) !== (this.user && this.user.id);
        this.user = u;
        if (!changed) return;
        if (u) {
          if ($('#modal').open && $('#modal [data-form="signin"]')) Modal.close();
          setTimeout(() => this.pull(), 0); // never await Supabase calls inside this callback
        } else this.set('signedOut');
        scheduleRender();
      });
      const { data } = await this.client.auth.getSession();
      if (!data.session) this.set('signedOut');
      if (/access_token|error_description/.test(location.hash)) history.replaceState(null, '', location.pathname + '#/week');
    } catch (err) {
      console.error(err);
      this.set(navigator.onLine ? 'error' : 'offline');
    }
    scheduleRender();
    window.addEventListener('online', () => this.user && this.pull());
    window.addEventListener('offline', () => this.user && this.set('offline'));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.user && Date.now() - this.lastPull > 30000) this.pull();
    });
  },

  async pull() {
    if (!this.client || !this.user) return;
    if (!navigator.onLine) { this.set('offline'); return; }
    this.set('syncing');
    this.lastPull = Date.now();
    const { data, error } = await this.client.from('user_data').select('data').eq('user_id', this.user.id).maybeSingle();
    if (error) { console.error(error); this.set('error'); return; }
    const remote = data ? data.data : null;
    const remoteAt = (remote && +remote.updatedAt) || 0;

    // First sign-in on this device: if both sides have data, let the person choose.
    if (localStorage.getItem(LINK_KEY) !== this.user.id) {
      localStorage.setItem(LINK_KEY, this.user.id);
      if (remote && hasData(S) && remoteAt !== S.updatedAt) return this.askWhich(remote);
    }
    if (remote && remoteAt > S.updatedAt) { replaceState(remote); scheduleRender(); toast(t('sync.pulled')); this.done(); }
    else if (!remote || remoteAt < S.updatedAt) await this.push();
    else this.done();
  },

  askWhich(remote) {
    this.set('pending');
    Modal.open(
      `<h2>${t('sync.choose')}</h2><p class="muted">${t('sync.chooseBody', { c: fmtDateTime(remote.updatedAt), d: fmtDateTime(S.updatedAt) })}</p>`,
      [
        { label: t('sync.useDevice'), fn: () => this.push(true) },
        { label: t('sync.useCloud'), cls: 'primary', fn: () => { replaceState(remote); scheduleRender(); this.done(); } },
      ]);
  },

  schedulePush() {
    if (!this.user) return;
    clearTimeout(this.timer);
    this.set('pending');
    this.timer = setTimeout(() => this.push(), 1500);
  },

  async push(force) {
    if (!this.client || !this.user) return;
    clearTimeout(this.timer);
    if (!navigator.onLine) { this.set('offline'); return; }
    if (force || !S.updatedAt) { S.updatedAt = Date.now(); saveLocal(); }
    this.set('syncing');
    const { error } = await this.client.from('user_data').upsert({
      user_id: this.user.id, data: S, updated_at: new Date(S.updatedAt).toISOString(),
    });
    if (error) {
      console.error(error);
      this.set('error');
      toast(/size|check|violat/i.test(error.message) ? t('sync.tooBig') : t('sync.failed'));
      return;
    }
    this.done();
  },

  done() { this.lastAt = Date.now(); this.set('synced'); },

  async signOut() {
    if (!this.client) return;
    await this.client.auth.signOut();
    localStorage.removeItem(LINK_KEY);
    this.user = null;
    this.set('signedOut');
    scheduleRender();
  },

  openSignIn() {
    if (!this.client) { toast(t('sync.notReady')); return; }
    Modal.open(`
      <h2>${t('sync.signinTitle')}</h2>
      <p class="muted">${t(this.cfg().googleSignIn ? 'sync.signinBodyGoogle' : 'sync.signinBody')}</p>
      ${this.cfg().googleSignIn ? `
      <button type="button" class="btn google" data-act="signin-google">
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        ${t('sync.google')}
      </button>
      <p class="divider small muted"><span>${t('sync.orEmail')}</span></p>` : ''}
      <form data-form="signin" class="stack">
        <input type="email" name="email" required autocomplete="email" placeholder="you@example.com" value="${esc(this.email)}" aria-label="${t('sync.email')}">
        <div id="captcha"></div>
        <button class="btn primary">${t('sync.send')}</button>
      </form>
      <form data-form="verify" class="stack" hidden>
        <label class="field"><span class="label">${t('sync.code')}</span>
          <input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" required></label>
        <button class="btn primary">${t('sync.verify')}</button>
      </form>
      <p id="signin-msg" class="small muted" role="status"></p>`);
    this.renderCaptcha();
  },

  /* Cloudflare Turnstile, only when a site key is set in config.js (pair it with CAPTCHA protection in Supabase). */
  renderCaptcha() {
    const key = this.cfg().turnstileSiteKey;
    if (!key) return;
    const mount = () => {
      const el = $('#captcha');
      if (!el || !window.turnstile) return;
      this.captchaToken = '';
      window.turnstile.render(el, { sitekey: key, theme: 'dark', callback: tok => { this.captchaToken = tok; } });
    };
    if (window.turnstile) return mount();
    let s = document.getElementById('ts-js');
    if (!s) {
      s = document.createElement('script');
      s.id = 'ts-js';
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true;
      document.head.appendChild(s);
    }
    s.addEventListener('load', mount, { once: true });
  },

  async sendLink(email, form) {
    const msg = $('#signin-msg'), btn = form.querySelector('button');
    if (this.cfg().turnstileSiteKey && !this.captchaToken) { msg.textContent = t('sync.captcha'); return; }
    this.email = email;
    btn.disabled = true;
    msg.textContent = t('sync.sending');
    const options = { emailRedirectTo: location.origin + location.pathname };
    if (this.captchaToken) options.captchaToken = this.captchaToken;
    const { error } = await this.client.auth.signInWithOtp({ email, options });
    btn.disabled = false;
    if (window.turnstile && this.cfg().turnstileSiteKey) { window.turnstile.reset(); this.captchaToken = ''; }
    if (error) { msg.textContent = error.message; return; }
    msg.textContent = t('sync.sent', { email });
    const v = $('#modal [data-form="verify"]');
    if (v) { v.hidden = false; v.querySelector('input').focus(); }
  },

  /* Google sign-in: leaves the page, then Supabase brings the person back here already signed in. */
  async signInGoogle(btn) {
    if (!this.client) { toast(t('sync.notReady')); return; }
    btn.disabled = true;
    const { error } = await this.client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: location.origin + location.pathname },
    });
    if (error) { btn.disabled = false; const msg = $('#signin-msg'); if (msg) msg.textContent = error.message; }
  },

  async verifyCode(code, form) {
    const msg = $('#signin-msg'), btn = form.querySelector('button');
    btn.disabled = true;
    const { error } = await this.client.auth.verifyOtp({ email: this.email, token: code, type: 'email' });
    btn.disabled = false;
    if (error) { msg.textContent = error.message; return; }
    Modal.close();
  },

  settingsHtml() {
    if (!this.enabled()) return `<p class="muted">${t('sync.offHelp')}</p>`;
    if (!this.client) return `<p class="muted">${t('sync.s.' + this.state)}</p>`;
    if (!this.user) return `<p class="muted">${t('sync.pitch')}</p><button class="btn primary" data-act="signin-open">${t('sync.signin')}</button>`;
    return `
      <p>${t('sync.as', { email: esc(this.user.email || '') })}</p>
      <p class="small muted">${t('sync.status', { s: t('sync.s.' + this.state), at: fmtDateTime(this.lastAt) })}</p>
      <div class="row wrap"><button class="btn" data-act="sync-now">${t('sync.now')}</button><button class="btn" data-act="signout">${t('sync.signout')}</button></div>`;
  },
};
