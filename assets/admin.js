  if (typeof gsap !== 'undefined' && typeof Flip !== 'undefined') {
    gsap.registerPlugin(Flip);
  }

  // SUPABASE CONFIG
  const supabaseUrl = "https://lujsstahllhcrkfgjmcw.supabase.co";
  const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx1anNzdGFobGxoY3JrZmdqbWN3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ4OTk2NzMsImV4cCI6MjEwMDQ3NTY3M30.Hz5792fPykt248SHcQBhxKb0yxfZsBLxXUKvXNKuppc";
  const supabaseClient = window.supabase ? window.supabase.createClient(supabaseUrl, supabaseKey) : null;

  function escapeHtml(value) {
    if (!value) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ICONS
  const LINK_ICONS = {
    agenda: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M16 2.5v4M8 2.5v4M3 10h18"/><path d="M9 15.5l2 2 4-4"/></svg>`,
    instagram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5.5"/><circle cx="12" cy="12" r="3.8"/><circle cx="17.3" cy="6.7" r="0.6" fill="currentColor" stroke="none"/></svg>`,
    tiktok: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 3v10.5a3.5 3.5 0 1 1-3-3.46V3z"/><path d="M14 6.4c1.4 1.6 3 2.2 5 2.2V5c-2 0-3.6-.7-5-1.8"/></svg>`,
    shopee: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 8h12l-1 12H7L6 8z"/><path d="M9 8a3 3 0 0 1 6 0"/></svg>`,
    whatsapp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
    pix: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.001 2.25c-.32 0-.64.12-.89.37L5.59 8.14a1.25 1.25 0 0 0 0 1.77l5.52 5.52c.25.25.57.37.89.37s.64-.12.89-.37l5.52-5.52a1.25 1.25 0 0 0 0-1.77l-5.52-5.52a1.25 1.25 0 0 0-.89-.37z"/><path d="M17.52 13.66l-5.52 5.52c-.25.25-.57.37-.89.37s-.64-.12-.89-.37l-5.52-5.52a1.25 1.25 0 0 0-1.77 1.77l5.52 5.52c.74.74 1.7.11 2.66.11s1.92.63 2.66-.11l5.52-5.52a1.25 1.25 0 0 0-1.77-1.77z"/></svg>`,
    horario: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    vcard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2.5"/><line x1="15" y1="8" x2="19" y2="8"/><line x1="15" y1="12" x2="19" y2="12"/><path d="M5 18c0-2 2-3 4-3s4 1 4 3"/></svg>`,
    vagas: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path><path d="M2 12h20"></path></svg>`,
    threads: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 11.5c0 3-1.5 5.5-4 5.5s-4-2.5-4-5.5 1.5-5.5 4-5.5c2.2 0 3.7 1.8 3.9 4.3.2 2.6-1.4 5.2-4.4 5.2-3.6 0-6.5-2.9-6.5-6.5S7.9 2.5 11.5 2.5s6.5 2.9 6.5 6.5c0 4.5-3.5 8-8 8-4.5 0-8-3.5-8-8S5.5 1 10 1"/></svg>`,
    telegram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>`,
    pinterest: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><path d="M8 21a10 10 0 0 1-2-6c0-3.3 2.7-6 6-6 3 0 5 2 5 4.5 0 3-1.7 5.5-4 5.5-1 0-1.8-.6-2-1.3l-.8 3.3"/></svg>`,
    kwai: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="4"/><polygon points="10 8 16 12 10 16 10 8" fill="currentColor" stroke="none"/></svg>`,
    google_review: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    mapa: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
    comida: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 2v4M12 2v4M20 2v4M16 6a4 4 0 0 1-8 0V2M12 10v12M20 2v10M20 12h-4M20 12v10"/></svg>`,
    ifood: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M8.428 1.67c-4.65 0-7.184 4.149-7.184 6.998 0 2.294 2.2 3.299 4.25 3.299l-.006-.006c4.244 0 7.184-3.854 7.184-6.998 0-2.29-2.175-3.293-4.244-3.293zm11.328 0c-4.65 0-7.184 4.149-7.184 6.998 0 2.294 2.2 3.299 4.25 3.299l-.006-.006C21.061 11.96 24 8.107 24 4.963c0-2.29-2.18-3.293-4.244-3.293zM14.172 14.52l2.435 1.834c-2.17 2.07-6.124 3.525-9.353 3.17A8.913 8.913 0 01.23 14.541H0a9.598 9.598 0 008.828 7.758c3.814.24 7.323-.905 9.947-3.13l-.004.007 1.08 2.988 1.555-7.623-7.234-.02Z"/></svg>`,
    coleta: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line><path d="M12 8V2M12 2l-3 3M12 2l3 3"/></svg>`,
    descarga: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>`,
    catalago: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>`,
    catalago_web: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path><circle cx="12" cy="8" r="3" stroke-width="1.2"></circle><line x1="12" y1="5" x2="12" y2="11" stroke-width="1.2"></line><path d="M9.5 8h5" stroke-width="1.2"></path></svg>`,
    retirada: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="21 8 21 21 3 21 3 8"></polyline><rect x="1" y="3" width="22" height="5"></rect><line x1="10" y1="12" x2="14" y2="12"></line><path d="M9 17l2 2 4-4"/></svg>`,
    web: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>`,
    email: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>`,
    telefone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>`,
    facebook: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>`,
    youtube: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2a29 29 0 0 0-.46 5.33 29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"></path><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"></polygon></svg>`,
    linkedin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect x="2" y="9" width="4" height="12"></rect><circle cx="4" cy="4" r="2"></circle></svg>`,
    construcao: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 22h18 M9 22V5 M12 22V5 M9 17h3 M9 12h3 M9 7h3 M9 22l3-5 M12 22l-3-5 M9 17l3-5 M12 17l-3-5 M9 12l3-5 M12 12l-3-5 M2 5h20 M19 5v8 M17 13a2 2 0 0 0 4 0"/><rect x="9" y="2" width="4" height="3" rx="0.5" fill="currentColor" fill-opacity="0.1"/></svg>`,
    custom: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
    carousel: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="6" width="14" height="14" rx="2"/><path d="M7 3h11a2 2 0 0 1 2 2v11"/></svg>`,
    fallback: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>`
  };

  // STATE
  let currentUser = null; // { id: '...', role: 'admin'|'store' }
  let activeStore = "";
  let allStoresList = []; // Used in Admin view
  let currentUserPasswordCache = null; // logged-in user's password kept in memory only (never persisted) — required by the password-gated write RPCs (save, create/delete store, change password)

  // All writes to the `stores` table go through SECURITY DEFINER RPCs that
  // re-check a password server-side (see supabase_security_hardening.sql) —
  // the anon key alone is no longer enough to write. We keep the password
  // used at login in memory to pass along automatically; if a page refresh
  // restored the session without a fresh login, this asks for it once.
  async function ensureCurrentPassword(title, msg) {
    if (currentUserPasswordCache) return currentUserPasswordCache;
    const typed = await showPrompt(title || "Confirmar Identidade", msg || "Sua sessão foi restaurada. Digite sua senha para continuar:", "Sua senha", true);
    if (typed === null) return null;
    const pwd = typed.trim();
    if (!pwd) return null;
    currentUserPasswordCache = pwd;
    return pwd;
  }
  // Upload protegido: pede um token assinado para /api/upload-url (que valida a senha)
  // e envia o arquivo direto para o Storage. Mantém o retorno { data, error } do supabase-js.
  async function uploadToLogos(fileName, file) {
    const pwd = await ensureCurrentPassword("Confirmar Identidade", "Digite sua senha para enviar o arquivo:");
    if (!pwd) return { data: null, error: new Error("Senha não informada") };
    try {
      const resp = await fetch('/api/upload-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storeId: activeStore, password: pwd, fileName })
      });
      const info = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        if (resp.status === 401) currentUserPasswordCache = null;
        return { data: null, error: new Error(info.error || ('Falha no upload (' + resp.status + ')')) };
      }
      return await supabaseClient.storage.from('logos')
        .uploadToSignedUrl(info.path, info.token, file, { cacheControl: '3600', contentType: file.type || undefined });
    } catch (e) {
      return { data: null, error: e };
    }
  }
  // Traduz a falha do upload em algo que diga a causa real (antes sempre culpava o bucket).
  function uploadErrorText(e, what) {
    const msg = String((e && e.message) || e || '');
    const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
    if (local && /\((404|405|501)\)|Failed to fetch|NetworkError/i.test(msg))
      return `No servidor local (Live Server) não dá para enviar ${what}: o envio passa pela Vercel. Teste no site publicado.`;
    if (/não configurado no servidor/i.test(msg))
      return `O servidor ainda não tem a chave SUPABASE_SERVICE_ROLE_KEY. Cadastre-a em Vercel → Settings → Environment Variables e faça um novo deploy.`;
    if (/Senha não informada/i.test(msg)) return `Envio cancelado: a senha não foi informada.`;
    if (/senha|401|não autorizado|unauthori/i.test(msg))
      return `A senha não confere. Tente de novo com a senha da loja.`;
    return `Não foi possível enviar ${what}.` + (msg ? ` Detalhe: ${msg}` : '');
  }
  let storeConfig = {
    logoUrl: "",
    pillText: "",
    title: "",
    description: "",
    ctaTitle: "",
    subText: "",
    links: [],
    bgType: "solid",
    bgGradient: "",
    bgImageUrl: "",
    bgBlur: 0,
    bgOverlay: 0,
    bgSize: "cover",
    bgZoom: 100,
    bgPositionX: 50,
    bgPositionY: 50,
    bgRepeat: false,
    btnOpacity: 100,
    btnBorderRadius: "30px",
    bgParallax: false,
    showLiveStatus: true,
    stats: { views: 0, clicks: {} }
  };
  let selectedIconType = "fallback";
  let currentCarouselImages = []; // photos attached to the link currently open in the link modal (photo carousel)

  document.addEventListener('DOMContentLoaded', () => {
    buildSideStoreChip();

    // Domain setting setup
    if (!localStorage.getItem('linksvi_domain')) {
      localStorage.setItem('linksvi_domain', window.location.origin);
    }
    
    // Check session
    const sessionUser = sessionStorage.getItem('linksvi_user');
    if (sessionUser) {
      currentUser = JSON.parse(sessionUser);
      enterDashboard();
    }

    // Initialize drag & drop for logo, custom icon and background image
    initDropzone();
    initCustomIconDropzone();
    initBgImageDropzone();

    // Bind preview iframe load listeners to inject the config as soon as they render
    const desktopIframe = document.getElementById('live-preview-iframe');
    if (desktopIframe) {
      desktopIframe.addEventListener('load', sendConfigToPreview);
    }
    const mobileIframe = document.getElementById('mobile-preview-iframe');
    if (mobileIframe) {
      mobileIframe.addEventListener('load', sendConfigToPreview);
    }

    // Listen for messages from preview iframe (e.g. click on share button)
    window.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'shareClick') {
        const storeId = event.data.storeId || activeStore;
        if (!storeId) return;
        const domain = localStorage.getItem('linksvi_domain') || window.location.origin;
        const cleanDomain = domain.replace(/\/$/, '');
        const storeUrl = `${cleanDomain}/${storeId}`;

        const shareData = {
          title: storeId,
          text: `Confira os links de ${storeId}!`,
          url: storeUrl
        };

        if (navigator.share) {
          navigator.share(shareData).catch(err => {
            if (err.name !== 'AbortError') {
              copyToClipboard(storeUrl);
            }
          });
        } else {
          copyToClipboard(storeUrl);
        }
      }
    });

    function copyToClipboard(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          showToast("Link da loja copiado para a área de transferência!");
        }).catch(() => {
          fallbackCopy(text);
        });
      } else {
        fallbackCopy(text);
      }
    }

    function fallbackCopy(text) {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.opacity = "0";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      if (successful) {
        showToast("Link da loja copiado para a área de transferência!");
      } else {
        showToast("Não foi possível copiar o link.", "error");
      }
    }

    // Restore whichever top-level tab (Aparência / Links / Estatísticas)
    // the user was on last.
    switchMainTab(localStorage.getItem('linksvi_admin_tab') || 'links');

    // Fit the phone-mockup iframes to their frame right away, and again on
    // resize (the sticky desktop preview's frame size doesn't change, but
    // this keeps it correct if the layout shifts for any reason).
    scaleDevicePreviewIframes();
    window.addEventListener('resize', () => {
      clearTimeout(scaleDevicePreviewIframes._timer);
      scaleDevicePreviewIframes._timer = setTimeout(scaleDevicePreviewIframes, 120);
    });

    // Avisar antes de fechar a aba se estiver salvando
    window.addEventListener('beforeunload', (e) => {
      const text = document.getElementById('save-status-text');
      if (text && text.textContent === 'Salvando...') {
        e.preventDefault();
        e.returnValue = '';
      }
    });
  });

  const THEME_PRESETS = {
    dark_luxe: {
      bgType: 'solid',
      bgColor: '#0B0F19',
      textColor: '#F8FAFC',
      themeColor: '#F59E0B',
      btnColor: '#1E293B',
      btnTextColor: '#F8FAFC',
      btnBorderRadius: '12px',
      btnOpacity: 100
    },
    clean_slate: {
      bgType: 'solid',
      bgColor: '#FFFFFF',
      textColor: '#0F172A',
      themeColor: '#5E17EB',
      btnColor: '#EEF2FF',
      btnTextColor: '#0F172A',
      btnBorderRadius: '30px',
      btnOpacity: 100
    },
    violet_glass: {
      bgType: 'gradient',
      bgGradient: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
      textColor: '#FFFFFF',
      themeColor: '#FDE047',
      btnColor: '#FFFFFF',
      btnTextColor: '#FFFFFF',
      btnBorderRadius: '16px',
      btnOpacity: 15
    },
    emerald_luxe: {
      bgType: 'solid',
      bgColor: '#064E3B',
      textColor: '#ECFDF5',
      themeColor: '#34D399',
      btnColor: '#065F46',
      btnTextColor: '#ECFDF5',
      btnBorderRadius: '10px',
      btnOpacity: 90
    },
    sunset_glow: {
      bgType: 'gradient',
      bgGradient: 'linear-gradient(135deg, #f97316 0%, #ec4899 100%)',
      textColor: '#FFFFFF',
      themeColor: '#FEF08A',
      btnColor: '#FFFFFF',
      btnTextColor: '#1E293B',
      btnBorderRadius: '30px',
      btnOpacity: 95
    }
  };

  async function applyThemePreset(presetId, presetName) {
    const preset = THEME_PRESETS[presetId];
    if (!preset || !storeConfig) return;

    const displayName = presetName || presetId;
    const confirmed = await showConfirm(
      `Aplicar Tema "${displayName}"?`,
      "As cores atuais, estilo de fundo e formato dos botões da sua página serão substituídos por este tema pronto. Deseja continuar?",
      "Aplicar Tema",
      "Cancelar"
    );

    if (!confirmed) return;

    if (preset.bgType === 'solid') {
      document.getElementById('store-bg-color').value = preset.bgColor;
      document.getElementById('store-bg-color-hex').value = preset.bgColor.toUpperCase();
      storeConfig.bgColor = preset.bgColor;
      switchBgTab('solid');
    } else if (preset.bgType === 'gradient') {
      document.getElementById('store-bg-gradient').value = preset.bgGradient;
      storeConfig.bgGradient = preset.bgGradient;
      switchBgTab('gradient');
    }

    document.getElementById('store-theme-color').value = preset.themeColor;
    document.getElementById('store-theme-color-hex').value = preset.themeColor.toUpperCase();
    storeConfig.themeColor = preset.themeColor;

    document.getElementById('store-text-color').value = preset.textColor;
    document.getElementById('store-text-color-hex').value = preset.textColor.toUpperCase();
    storeConfig.textColor = preset.textColor;

    document.getElementById('store-btn-color').value = preset.btnColor;
    document.getElementById('store-btn-color-hex').value = preset.btnColor.toUpperCase();
    storeConfig.btnColor = preset.btnColor;

    document.getElementById('store-btn-text-color').value = preset.btnTextColor;
    document.getElementById('store-btn-text-color-hex').value = preset.btnTextColor.toUpperCase();
    storeConfig.btnTextColor = preset.btnTextColor;

    document.getElementById('store-btn-radius').value = preset.btnBorderRadius;
    storeConfig.btnBorderRadius = preset.btnBorderRadius;

    document.getElementById('store-btn-opacity').value = preset.btnOpacity;
    document.getElementById('store-btn-opacity-val').textContent = preset.btnOpacity + '%';
    storeConfig.btnOpacity = preset.btnOpacity;

    checkThemeContrast();
    triggerAutosave();
    showToast(`Tema "${displayName}" aplicado com sucesso!`);
  }

  function checkThemeContrast() {
    const textColor = document.getElementById('store-text-color')?.value || '#0f172a';
    const bgColor = document.getElementById('store-bg-color')?.value || '#ffffff';
    const isSolid = (activeBgTab === 'solid');
    const warningEl = document.getElementById('contrast-warning-badge');
    if (!warningEl) return;
    
    if (!isSolid) {
      warningEl.style.display = 'none';
      return;
    }
    
    function getLuminance(hex) {
      if (!hex || !hex.startsWith('#')) return 0.5;
      const cleanHex = hex.replace('#', '');
      if (cleanHex.length !== 6) return 0.5;
      const rgb = parseInt(cleanHex, 16);
      const r = ((rgb >> 16) & 0xff) / 255;
      const g = ((rgb >> 8) & 0xff) / 255;
      const b = (rgb & 0xff) / 255;
      const [lr, lg, lb] = [r, g, b].map(c => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
      return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
    }
    
    try {
      const lumText = getLuminance(textColor);
      const lumBg = getLuminance(bgColor);
      const ratio = (Math.max(lumText, lumBg) + 0.05) / (Math.min(lumText, lumBg) + 0.05);
      if (ratio < 2.5) {
        warningEl.style.display = 'flex';
      } else {
        warningEl.style.display = 'none';
      }
    } catch(e) {
      warningEl.style.display = 'none';
    }
  }

  function setMockupDevice(device) {
    const isAndroid = device === 'android';
    document.querySelectorAll('.device-smartphone').forEach(el => {
      el.classList.toggle('mode-android', isAndroid);
    });
    const btnIphone = document.getElementById('mockup-btn-iphone');
    const btnAndroid = document.getElementById('mockup-btn-android');
    if (btnIphone && btnAndroid) {
      btnIphone.classList.toggle('active', !isAndroid);
      btnIphone.style.background = !isAndroid ? 'var(--panel-white)' : 'transparent';
      btnIphone.style.color = !isAndroid ? 'var(--brand-purple)' : 'var(--text-muted)';
      btnAndroid.classList.toggle('active', isAndroid);
      btnAndroid.style.background = isAndroid ? 'var(--panel-white)' : 'transparent';
      btnAndroid.style.color = isAndroid ? 'var(--brand-purple)' : 'var(--text-muted)';
    }
  }

  // Scales each phone-mockup iframe to exactly fill its frame, based on the
  // frame's real measured size rather than a hardcoded constant. The
  // iframes always render their document at a fixed 375x781 "design"
  // resolution (so cliente.html looks like a true phone regardless of the
  // mockup's on-screen size), then get visually shrunk to fit whatever
  // physical size the frame actually ends up being.
  function scaleDevicePreviewIframes() {
    document.querySelectorAll('.device-screen iframe').forEach((iframe) => {
      const frame = iframe.parentElement;
      if (!frame || !frame.clientWidth) return; // frame is hidden (e.g. modal closed) — skip, no size to measure
      const scale = frame.clientWidth / 375;
      iframe.style.transform = `scale(${scale})`;
      // Altura calculada pela proporção real da moldura: sem isso sobrava
      // uma faixa branca no pé do celular quando ele não tinha 375x781.
      if (frame.clientHeight) iframe.style.height = `${Math.ceil(frame.clientHeight / scale)}px`;
    });
  }

  // Re-measure the sliding tab highlight after web fonts finish loading
  // (they can reflow the button widths slightly) and on window resize.
  window.addEventListener('load', () => updateTabsClipPosition(getActiveMainTabBtn()));
  let tabsResizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(tabsResizeTimer);
    tabsResizeTimer = setTimeout(() => {
      updateTabsClipPosition(getActiveMainTabBtn());
      updatePreviewIframe(false); // carrega/descarrega a prévia ao trocar de layout
    }, 120);
  });

  function getActiveMainTabBtn() {
    return document.querySelector('.main-tabs-bar > .main-tab-btn.active');
  }

  // Top-level tabs: "Aparência" (identity/colors/background), "Links"
  // (link list) and "Estatísticas" — only one is shown at a time so each
  // screen stays focused; the live phone preview stays visible either way.
  function switchMainTab(tab) {
    const panels = ['agenda', 'appearance', 'links', 'stats'];
    if (!document.getElementById(`tab-panel-${tab}`)) tab = 'links';
    panels.forEach((t) => {
      const panel = document.getElementById(`tab-panel-${t}`);
      const btn = document.getElementById(`main-tab-btn-${t}`);
      const isTarget = t === tab;
      if (!panel || !btn) return;

      if (isTarget) {
        panel.classList.remove('tab-panel-hidden');
        if (typeof gsap !== 'undefined') {
          gsap.fromTo(panel, 
            { opacity: 0, y: 12 }, 
            { opacity: 1, y: 0, duration: 0.32, ease: 'power2.out', clearProps: 'transform' }
          );
        }
        if (t === 'stats') {
          loadAnalyticsData();
        }
        if (t === 'agenda' && typeof agendaOnShow === 'function') {
          agendaOnShow();
        }
      } else {
        panel.classList.add('tab-panel-hidden');
      }
      btn.classList.toggle('active', isTarget);
    });
    localStorage.setItem('linksvi_admin_tab', tab);
    updateTabsClipPosition(document.getElementById(`main-tab-btn-${tab}`));
  }

  // Moves the filled "pill" highlight layer to sit exactly behind the given
  // real tab button, via an animated CSS clip-path inset
  function updateTabsClipPosition(activeBtn) {
    moveTubelightLamp(activeBtn);
    const clip = document.getElementById('main-tabs-clip');
    if (!clip || !activeBtn) return;
    const clipRect = clip.getBoundingClientRect();
    if (clipRect.width <= 0) return;
    const btnRect = activeBtn.getBoundingClientRect();
    const left = btnRect.left - clipRect.left;
    const right = btnRect.right - clipRect.left;
    const insetLeft = Math.max(0, (left / clipRect.width) * 100);
    const insetRight = Math.max(0, 100 - (right / clipRect.width) * 100);
    clip.style.clipPath = `inset(0 ${insetRight.toFixed(2)}% 0 ${insetLeft.toFixed(2)}% round 999px)`;
  }

  // "Tubelight": a luz do item ativo desliza até a aba escolhida.
  // Posiciona o fundo + a luz usando a posição real do botão dentro do menu.
  function moveTubelightLamp(activeBtn) {
    const lamp = document.getElementById('tl-lamp');
    if (!lamp || !activeBtn || !activeBtn.offsetWidth) return;
    lamp.style.width = activeBtn.offsetWidth + 'px';
    lamp.style.height = activeBtn.offsetHeight + 'px';
    lamp.style.transform = `translate(${activeBtn.offsetLeft}px, ${activeBtn.offsetTop}px)`;
    lamp.classList.add('is-on');
    if (lamp.classList.contains('is-instant')) {
      requestAnimationFrame(() => requestAnimationFrame(() => lamp.classList.remove('is-instant')));
    }
  }

  // TOAST with GSAP
  function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.className = `toast ${type}`;

    if (typeof gsap !== 'undefined') {
      gsap.killTweensOf(toast);
      toast.style.display = 'block';
      toast.classList.add('show');
      gsap.fromTo(toast, 
        { y: 20, opacity: 0, scale: 0.92 }, 
        { y: 0, opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(1.6)' }
      );
      
      clearTimeout(showToast._timer);
      showToast._timer = setTimeout(() => {
        gsap.to(toast, {
          y: 12,
          opacity: 0,
          scale: 0.95,
          duration: 0.25,
          ease: 'power2.in',
          onComplete: () => {
            toast.classList.remove('show');
            toast.style.display = 'none';
          }
        });
      }, 3000);
    } else {
      toast.classList.add('show');
      clearTimeout(showToast._timer);
      showToast._timer = setTimeout(() => { toast.classList.remove('show'); }, 3000);
    }
  }

  // MODAL GSAP HELPERS
  function openModalWithGsap(backdropId) {
    const backdrop = document.getElementById(backdropId);
    if (!backdrop) return;
    backdrop.classList.add('open');
    if (typeof gsap !== 'undefined') {
      gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.22, ease: 'power2.out' });
      const modal = backdrop.querySelector('.modal');
      if (modal) {
        const isMobile = window.innerWidth <= 640;
        if (isMobile) {
          gsap.fromTo(modal, { y: '100%', opacity: 1 }, { y: '0%', opacity: 1, duration: 0.32, ease: 'power3.out', clearProps: 'transform' });
        } else {
          gsap.fromTo(modal, { scale: 0.94, y: 15, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: 0.28, ease: 'power2.out', clearProps: 'transform' });
        }
      }
    }
  }

  function closeModalWithGsap(backdropId, onDone) {
    const backdrop = document.getElementById(backdropId);
    if (!backdrop) return;
    if (typeof gsap !== 'undefined') {
      const modal = backdrop.querySelector('.modal');
      const isMobile = window.innerWidth <= 640;
      if (modal) {
        if (isMobile) {
          gsap.to(modal, { y: '100%', duration: 0.22, ease: 'power3.in' });
        } else {
          gsap.to(modal, { scale: 0.95, y: 10, opacity: 0, duration: 0.18, ease: 'power2.in' });
        }
      }
      gsap.to(backdrop, {
        opacity: 0,
        duration: 0.2,
        ease: 'power2.in',
        onComplete: () => {
          backdrop.classList.remove('open');
          backdrop.style.opacity = '';
          if (modal) {
            modal.style.opacity = '';
            modal.style.transform = '';
          }
          if (onDone) onDone();
        }
      });
    } else {
      backdrop.classList.remove('open');
      if (onDone) onDone();
    }
  }

  // CUSTOM DIALOGS (Alert, Confirm, Prompt) with GSAP
  function showAlert(title, message, buttonText = "Entendido") {
    return new Promise((resolve) => {
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop open';
      backdrop.style.zIndex = '9999';
      
      const modal = document.createElement('div');
      modal.className = 'modal';
      modal.style.maxWidth = '380px';
      modal.style.padding = '24px';
      
      modal.innerHTML = `
        <div style="text-align: center; display: flex; flex-direction: column; align-items: center; gap: 16px;">
          <div style="width: 48px; height: 48px; border-radius: 50%; background-color: rgba(94, 23, 235, 0.08); display: flex; align-items: center; justify-content: center; color: var(--brand-purple);">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
          </div>
          <div style="display: flex; flex-direction: column; gap: 6px;">
            <h3 style="font-family: var(--font-display); font-size: 16px; font-weight: 700; letter-spacing: -0.01em; color: var(--text-main); margin: 0;">${title}</h3>
            <p style="font-size: 13px; color: var(--text-muted); line-height: 1.5; margin: 0;">${message}</p>
          </div>
          <button class="btn-primary-modal" style="width: 100%; padding: 11px; font-size: 13.5px; font-weight: 600; border: none; border-radius: 6px; cursor: pointer; margin-top: 8px;" id="alert-btn-close">${buttonText}</button>
        </div>
      `;
      
      backdrop.appendChild(modal);
      document.body.appendChild(backdrop);

      if (typeof gsap !== 'undefined') {
        gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power2.out' });
        gsap.fromTo(modal, { scale: 0.9, y: 15, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: 0.28, ease: 'back.out(1.5)' });
      }

      const dismiss = () => {
        if (typeof gsap !== 'undefined') {
          gsap.to(modal, { scale: 0.94, opacity: 0, y: 8, duration: 0.16, ease: 'power2.in' });
          gsap.to(backdrop, { opacity: 0, duration: 0.16, ease: 'power2.in', onComplete: () => { backdrop.remove(); resolve(); } });
        } else {
          backdrop.remove();
          resolve();
        }
      };
      
      modal.querySelector('#alert-btn-close').addEventListener('click', dismiss);
    });
  }

  function showConfirm(title, message, confirmText = "Confirmar", cancelText = "Cancelar", isDanger = false) {
    return new Promise((resolve) => {
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop open';
      backdrop.style.zIndex = '9999';
      
      const modal = document.createElement('div');
      modal.className = 'modal';
      modal.style.maxWidth = '400px';
      modal.style.padding = '24px';
      
      modal.innerHTML = `
        <div style="text-align: center; display: flex; flex-direction: column; align-items: center; gap: 16px;">
          <div style="width: 48px; height: 48px; border-radius: 50%; background-color: ${isDanger ? 'rgba(239, 68, 68, 0.08)' : 'rgba(94, 23, 235, 0.08)'}; display: flex; align-items: center; justify-content: center; color: ${isDanger ? '#ef4444' : 'var(--brand-purple)'};">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
              <line x1="12" y1="9" x2="12" y2="13"></line>
              <line x1="12" y1="17" x2="12.01" y2="17"></line>
            </svg>
          </div>
          <div style="display: flex; flex-direction: column; gap: 6px;">
            <h3 style="font-family: var(--font-display); font-size: 16px; font-weight: 700; letter-spacing: -0.01em; color: var(--text-main); margin: 0;">${title}</h3>
            <p style="font-size: 13px; color: var(--text-muted); line-height: 1.5; margin: 0;">${message}</p>
          </div>
          <div style="display: flex; gap: 10px; width: 100%; margin-top: 8px;">
            <button class="btn-secondary" style="flex: 1; padding: 10px; font-size: 13px; font-weight: 600;" id="confirm-btn-cancel">${cancelText}</button>
            <button class="btn-primary-modal" style="flex: 1; padding: 10px; font-size: 13px; font-weight: 600; background-color: ${isDanger ? '#ef4444' : 'var(--brand-purple)'}; color: white; border: none; border-radius: 6px; cursor: pointer;" id="confirm-btn-ok">${confirmText}</button>
          </div>
        </div>
      `;
      
      backdrop.appendChild(modal);
      document.body.appendChild(backdrop);

      if (typeof gsap !== 'undefined') {
        gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power2.out' });
        gsap.fromTo(modal, { scale: 0.9, y: 15, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: 0.28, ease: 'back.out(1.5)' });
      }

      const dismiss = (result) => {
        if (typeof gsap !== 'undefined') {
          gsap.to(modal, { scale: 0.94, opacity: 0, y: 8, duration: 0.16, ease: 'power2.in' });
          gsap.to(backdrop, { opacity: 0, duration: 0.16, ease: 'power2.in', onComplete: () => { backdrop.remove(); resolve(result); } });
        } else {
          backdrop.remove();
          resolve(result);
        }
      };
      
      modal.querySelector('#confirm-btn-cancel').addEventListener('click', () => dismiss(false));
      modal.querySelector('#confirm-btn-ok').addEventListener('click', () => dismiss(true));
    });
  }

  function showPrompt(title, message, placeholder = "", isPassword = false, defaultValue = "", previewImageUrl = "") {
    return new Promise((resolve) => {
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop open';
      backdrop.style.zIndex = '9999';

      const modal = document.createElement('div');
      modal.className = 'modal';
      modal.style.maxWidth = '380px';
      modal.style.padding = '24px';

      modal.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 14px;">
          ${previewImageUrl ? `<img src="${previewImageUrl}" alt="" style="width: 100%; max-height: 220px; object-fit: cover; border-radius: 8px; border: 1px solid var(--border-color);">` : ''}
          <div style="display: flex; flex-direction: column; gap: 4px;">
            <h3 style="font-family: var(--font-display); font-size: 16px; font-weight: 700; letter-spacing: -0.01em; color: var(--text-main); margin: 0;">${title}</h3>
            <p style="font-size: 12.5px; color: var(--text-muted); line-height: 1.4; margin: 0;">${message}</p>
          </div>
          <div class="form-group">
            <input type="${isPassword ? 'password' : 'text'}" id="prompt-input-field" placeholder="${placeholder}" value="${defaultValue.replace(/"/g, '&quot;')}" style="width: 100%; padding: 10px 12px; border: 1.4px solid #cbd5e1; border-radius: 6px; font-size: 13.5px; outline: none; transition: border-color 0.15s;" autofocus>
          </div>
          <div style="display: flex; gap: 10px; width: 100%; margin-top: 4px;">
            <button class="btn-secondary" style="flex: 1; padding: 10px; font-size: 13px; font-weight: 600;" id="prompt-btn-cancel">Cancelar</button>
            <button class="btn-primary-modal" style="flex: 1; padding: 10px; font-size: 13px; font-weight: 600; color: white; border: none; border-radius: 6px; cursor: pointer;" id="prompt-btn-ok">Confirmar</button>
          </div>
        </div>
      `;

      backdrop.appendChild(modal);
      document.body.appendChild(backdrop);

      if (typeof gsap !== 'undefined') {
        gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power2.out' });
        gsap.fromTo(modal, { scale: 0.9, y: 15, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: 0.28, ease: 'back.out(1.5)' });
      }
      
      const input = modal.querySelector('#prompt-input-field');
      input.focus();

      const dismiss = (result) => {
        if (typeof gsap !== 'undefined') {
          gsap.to(modal, { scale: 0.94, opacity: 0, y: 8, duration: 0.16, ease: 'power2.in' });
          gsap.to(backdrop, { opacity: 0, duration: 0.16, ease: 'power2.in', onComplete: () => { backdrop.remove(); resolve(result); } });
        } else {
          backdrop.remove();
          resolve(result);
        }
      };
      
      input.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') {
          dismiss(input.value);
        }
      });
      
      modal.querySelector('#prompt-btn-cancel').addEventListener('click', () => dismiss(null));
      modal.querySelector('#prompt-btn-ok').addEventListener('click', () => dismiss(input.value));
    });
  }

  // LOADER
  function toggleLoader(show, title, subtitle) {
    const loader = document.getElementById('main-loader');
    const titleEl = document.getElementById('main-loader-title');
    const subEl = document.getElementById('main-loader-sub');
    if (show) {
      if (titleEl) titleEl.textContent = title || 'Processando...';
      if (subEl) {
        subEl.textContent = subtitle || '';
        subEl.style.display = subtitle ? 'block' : 'none';
      }
    }
    loader.style.display = show ? 'flex' : 'none';
  }

  // LOGIN PROCESS
  async function handleLogin() {
    let usernameInput = document.getElementById('login-username').value.trim().toLowerCase();
    const passwordInput = document.getElementById('login-password').value.trim();

    if (!usernameInput || !passwordInput) {
      showAlert("Campos Incompletos", "Por favor, preencha todos os campos do formulário.");
      return;
    }

    // Map "admin" username to the master email
    if (usernameInput === 'admin') {
      usernameInput = 'contato@linksvi.com.br';
    }

    toggleLoader(true);

    try {
      // Login goes through the login_store() database function instead of a raw
      // SELECT with the password as a filter — the password value never travels
      // back to the browser this way, and it can't be bulk-read via the public API.
      const { data, error } = await supabaseClient
        .rpc('login_store', { p_username: usernameInput, p_password: passwordInput })
        .maybeSingle();

      if (error || !data) {
        if (error && (error.message.includes("relation") || error.message.includes("does not exist") || error.message.includes("function"))) {
          document.getElementById('sql-setup-backdrop').classList.add('open');
          throw error;
        }
        showToast("Identificador ou Senha incorretos.", "error");
        toggleLoader(false);
        return;
      }

      // Login success
      currentUser = {
        id: data.id,
        role: (data.id === 'contato@linksvi.com.br' || data.id === 'contato@linkvi.com.br') ? 'admin' : 'store'
      };

      currentUserPasswordCache = passwordInput; // kept in memory only, powers the password-gated write RPCs for the rest of this session
      sessionStorage.setItem('linksvi_user', JSON.stringify(currentUser));
      enterDashboard();
      showToast("Acesso concedido!");
    } catch (e) {
      console.error(e);
      toggleLoader(false);
    }
  }

  // ENTER DASHBOARD STATE
  async function enterDashboard() {
    document.getElementById('login-container').style.display = 'none';
    document.getElementById('app-container').style.display = 'flex';
    // The device-mockup frames and the tab bar were invisible (0 size) until
    // now, so the measurements taken at page load were skipped — redo them
    // now that everything actually has a size.
    scaleDevicePreviewIframes();
    updateTabsClipPosition(getActiveMainTabBtn());
    if (currentUser.role === 'admin') {
      document.getElementById('welcome-badge').textContent = 'Admin';
    } else {
      document.getElementById('welcome-badge').textContent = currentUser.id;
    }

    if (currentUser.role === 'admin') {
      document.getElementById('admin-selector-area').style.display = 'flex';
      await loadStoresForAdmin();
    } else {
      document.getElementById('admin-selector-area').style.display = 'none';
      activeStore = currentUser.id;
      await loadStoreConfig(activeStore);
    }
    toggleLoader(false);
  }

  // LOGOUT
  function handleLogout() {
    sessionStorage.removeItem('linksvi_user');
    currentUser = null;
    currentUserPasswordCache = null;
    activeStore = "";
    document.getElementById('app-container').style.display = 'none';
    document.getElementById('login-container').style.display = 'flex';
    document.getElementById('login-password').value = "";
  }

  // ADMIN: Load all stores for the selector dropdown
  async function loadStoresForAdmin() {
    toggleLoader(true);
    try {
      const { data, error } = await supabaseClient
        .from("stores")
        .select("id, title:config->>title, logoUrl:config->>logoUrl");

      if (error) throw error;

      allStoresList = data || [];
      const dropdown = document.getElementById('store-select');
      dropdown.innerHTML = "";

      const stores = allStoresList.filter(s => s.id !== 'contato@linksvi.com.br' && s.id !== 'contato@linkvi.com.br');

      if (stores.length > 0) {
        stores.forEach(store => {
          const option = document.createElement('option');
          option.value = store.id;
          option.textContent = (store.title && store.title.trim()) ? store.title.trim() : store.id;
          option.title = store.id;
          dropdown.appendChild(option);
        });

        const savedStore = localStorage.getItem('linksvi_active_store');
        if (savedStore && stores.find(s => s.id === savedStore)) {
          activeStore = savedStore;
        } else if (!activeStore || !stores.find(s => s.id === activeStore)) {
          activeStore = stores[0].id;
          localStorage.setItem('linksvi_active_store', activeStore);
        }
        dropdown.value = activeStore;
        await loadStoreConfig(activeStore);
      } else {
        dropdown.innerHTML = `<option value="">Nenhuma loja criada</option>`;
        activeStore = "";
        clearDashboardForm();
        openAdminManageModal();
      }
    } catch (e) {
      console.error(e);
      showToast("Erro ao carregar lojas.", "error");
    } finally {
      toggleLoader(false);
    }
  }

  function clearDashboardForm() {
    document.getElementById('store-id-display').value = "";
    document.getElementById('store-logo-url').value = "";
    document.getElementById('store-logo-size').value = "medium";
    setTitleSizeControl("large");
    document.getElementById('store-theme-color').value = "#7c3aed";
    document.getElementById('store-theme-color-hex').value = "#7C3AED";
    document.getElementById('store-text-color').value = "#0f172a";
    document.getElementById('store-text-color-hex').value = "#0F172A";
    document.getElementById('store-bg-color').value = "#ffffff";
    document.getElementById('store-bg-color-hex').value = "#FFFFFF";
    document.getElementById('store-btn-color').value = "#ffffff";
    document.getElementById('store-btn-color-hex').value = "#FFFFFF";
    document.getElementById('store-btn-text-color').value = "#0f172a";
    document.getElementById('store-btn-text-color-hex').value = "#0F172A";
    document.getElementById('store-pill-text').value = "";
    document.getElementById('store-title-text').value = "";
    document.getElementById('store-desc-text').value = "";
    document.getElementById('store-cta-text').value = "";
    document.getElementById('store-sub-text').value = "";
    document.getElementById('social-instagram').value = "";
    document.getElementById('social-whatsapp').value = "";
    document.getElementById('social-tiktok').value = "";
    document.getElementById('social-youtube').value = "";
    document.getElementById('social-facebook').value = "";
    document.getElementById('social-threads').value = "";
    if (document.getElementById('tracking-meta-pixel')) document.getElementById('tracking-meta-pixel').value = "";
    if (document.getElementById('tracking-google-id')) document.getElementById('tracking-google-id').value = "";
    document.getElementById('store-social-position').value = "top";
    if (document.getElementById('store-show-live-status')) {
      document.getElementById('store-show-live-status').checked = true;
    }
    if (typeof initStoreScheduleContainer === 'function') {
      initStoreScheduleContainer(null);
    }
    document.getElementById('links-container').innerHTML = "";
    document.getElementById('links-empty-state').style.display = 'block';
    updatePublicLinkDisplay();
    previewLogo();
  }

  // SELECTOR CHANGE
  let isSwitchingStore = false;
  const STORE_SWITCH_MIN_MS = 1300; // tempo mínimo do aviso de troca de loja

  // Aviso de troca de loja: logo + título principal da loja de destino.
  function showStoreSwitchOverlay(storeId) {
    const overlay = document.getElementById('store-switch-overlay');
    if (!overlay) return;
    const info = (allStoresList || []).find(s => s.id === storeId) || {};
    const title = (info.title || '').trim() || storeId;

    const nameEl = document.getElementById('store-switch-name');
    const idEl = document.getElementById('store-switch-id');
    const logoEl = document.getElementById('store-switch-logo');
    nameEl.textContent = title;
    idEl.textContent = '/' + storeId;
    idEl.style.display = title === storeId ? 'none' : 'block';

    logoEl.innerHTML = '';
    const initial = document.createElement('span');
    initial.className = 'ssw-initial';
    initial.textContent = title.charAt(0).toUpperCase();
    if (info.logoUrl) {
      const img = document.createElement('img');
      img.alt = '';
      img.src = info.logoUrl;
      img.onerror = () => { img.remove(); logoEl.appendChild(initial); };
      logoEl.appendChild(img);
    } else {
      logoEl.appendChild(initial);
    }

    // Barra avança até 85% durante o carregamento e completa ao terminar
    const bar = document.getElementById('store-switch-bar');
    if (bar) {
      bar.style.transition = 'none';
      bar.style.width = '0%';
    }

    overlay.classList.remove('is-leaving');
    overlay.style.display = 'flex';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      overlay.classList.add('is-visible');
      if (bar) {
        bar.style.transition = `width ${STORE_SWITCH_MIN_MS}ms cubic-bezier(0.25, 0.8, 0.3, 1)`;
        bar.style.width = '85%';
      }
    }));
  }

  async function hideStoreSwitchOverlay() {
    const overlay = document.getElementById('store-switch-overlay');
    if (!overlay) return;
    const bar = document.getElementById('store-switch-bar');
    if (bar) {
      bar.style.transition = 'width 0.3s ease-out';
      bar.style.width = '100%';
      await new Promise(r => setTimeout(r, 340));
    }
    overlay.classList.remove('is-visible');
    overlay.classList.add('is-leaving');
    setTimeout(() => {
      if (overlay.classList.contains('is-leaving')) {
        overlay.style.display = 'none';
        overlay.classList.remove('is-leaving');
      }
    }, 300);
  }


  async function onStoreSelectChange() {
    const dropdown = document.getElementById('store-select');
    const target = dropdown.value;
    if (!target || target === activeStore || isSwitchingStore) return;

    const previousStore = activeStore;
    const startedAt = Date.now();
    dropdown.disabled = true;
    showStoreSwitchOverlay(target);

    try {
      // Grava antes de trocar qualquer edição ainda pendente da loja atual.
      // Sem isso, o autosave (800 ms) disparava depois da troca e gravava
      // os dados da loja anterior por cima da nova.
      if (autosaveTimeout) {
        clearTimeout(autosaveTimeout);
        autosaveTimeout = null;
        await saveAllToSupabase();
      }

      // Mantém título/logo da loja que está saindo atualizados na lista,
      // para o aviso mostrar o nome novo se o admin voltar para ela.
      const prevInfo = (allStoresList || []).find(s => s.id === previousStore);
      if (prevInfo) {
        prevInfo.title = storeConfig.title || prevInfo.title;
        prevInfo.logoUrl = storeConfig.logoUrl || prevInfo.logoUrl;
      }

      isSwitchingStore = true;
      activeStore = target;
      localStorage.setItem('linksvi_active_store', activeStore);
      await loadStoreConfig(activeStore, { keepLoader: true });
    } catch (e) {
      console.error(e);
      activeStore = previousStore;
      dropdown.value = previousStore;
      showToast("Não foi possível trocar de loja.", "error");
    } finally {
      isSwitchingStore = false;
      // Tempo mínimo na tela para o aviso não virar só um piscar.
      const remaining = STORE_SWITCH_MIN_MS - (Date.now() - startedAt);
      if (remaining > 0) await new Promise(r => setTimeout(r, remaining));
      await hideStoreSwitchOverlay();
      dropdown.disabled = false;
      dropdown.blur();
    }
  }

  // LOAD STORE DATA
  async function loadStoreConfig(storeKey, opts = {}) {
    if (!opts.keepLoader) toggleLoader(true);
    try {
      const { data, error } = await supabaseClient
        .from("stores")
        .select("id, config")
        .eq("id", storeKey)
        .single();

      if (error) throw error;

      if (data) {
        let parsed = data.config;
        if (typeof parsed === 'string') {
          try {
            parsed = JSON.parse(parsed);
          } catch(e) {
            parsed = {};
          }
        }

        let linksList = parsed.links || [];
        if (Array.isArray(linksList)) {
          linksList.forEach((l, idx) => {
            if (!l.id) {
              l.id = 'lnk_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 4) + '_' + idx;
            }
          });
        }

        storeConfig = {
          logoUrl: parsed.logoUrl || "",
          logoSize: parsed.logoSize || "medium",
          titleSize: parsed.titleSize || "large",
          themeColor: parsed.themeColor || "#7c3aed",
          textColor: parsed.textColor || "#0f172a",
          bgColor: parsed.bgColor || "#ffffff",
          btnColor: parsed.btnColor || "#ffffff",
          btnTextColor: parsed.btnTextColor || "#0f172a",
          btnBorderRadius: parsed.btnBorderRadius || "30px",
          pillText: parsed.pillText || "",
          title: parsed.title || "",
          description: parsed.description || "",
          ctaTitle: parsed.ctaTitle || "",
          subText: parsed.subText || "",
          links: linksList,
          tracking: parsed.tracking || {},
          bgType: parsed.bgType || "solid",
          bgGradient: parsed.bgGradient || "",
          bgImageUrl: parsed.bgImageUrl || "",
          bgBlur: parsed.bgBlur || 0,
          bgOverlay: parsed.bgOverlay || 0,
          bgSize: parsed.bgSize || "cover",
          bgZoom: parsed.bgZoom !== undefined ? parsed.bgZoom : 100,
          bgPositionX: parsed.bgPositionX !== undefined ? parsed.bgPositionX : 50,
          bgPositionY: parsed.bgPositionY !== undefined ? parsed.bgPositionY : 50,
          bgRepeat: parsed.bgRepeat || false,
          btnOpacity: parsed.btnOpacity !== undefined ? parsed.btnOpacity : 100,
          bgParallax: parsed.bgParallax || false,
          showLiveStatus: parsed.showLiveStatus !== false,
          scheduleData: parsed.scheduleData || null,
          socialPosition: parsed.socialPosition || "top",
          socialLinks: parsed.socialLinks || {},
          booking: parsed.booking || null, // agenda online (profissionais, serviços, horários)
          stats: parsed.stats || { views: 0, clicks: {} }
        };

        populateFormFromConfig();
        previewLogo();
        checkThemeContrast();
        updatePublicLinkDisplay();
        renderLinksList();
        updatePreviewIframe();
        // Atualiza logo do topo e palco já, sem depender da prévia carregar
        // (no celular a prévia só carrega ao tocar no olho).
        sendConfigToPreview();
        loadAnalyticsData();
      }
    } catch(e) {
      console.error(e);
      showToast("Erro ao ler dados da loja.", "error");
    } finally {
      if (!opts.keepLoader) toggleLoader(false);
    }
  }

  function populateFormFromConfig() {
    if (!storeConfig) return;

    // Populate fields
    document.getElementById('store-id-display').value = activeStore;
    document.getElementById('store-logo-url').value = storeConfig.logoUrl || "";
    document.getElementById('store-logo-size').value = storeConfig.logoSize || "medium";
    setTitleSizeControl(storeConfig.titleSize || "large");
    document.getElementById('store-theme-color').value = storeConfig.themeColor || "#7c3aed";
    document.getElementById('store-theme-color-hex').value = (storeConfig.themeColor || "#7c3aed").toUpperCase();
    document.getElementById('store-text-color').value = storeConfig.textColor || "#0f172a";
    document.getElementById('store-text-color-hex').value = (storeConfig.textColor || "#0f172a").toUpperCase();
    const bgColor = storeConfig.bgColor || "#ffffff";
    document.getElementById('store-bg-color').value = bgColor;
    document.getElementById('store-bg-color-hex').value = bgColor.toUpperCase();
    
    // Gradient loading
    const bgGradient = storeConfig.bgGradient || "";
    document.getElementById('store-bg-gradient').value = bgGradient;
    
    // Preset borders reset
    document.querySelectorAll('.gradient-preset-option').forEach(preset => {
      if (bgGradient && preset.getAttribute('onclick').includes(bgGradient)) {
        preset.style.borderColor = 'var(--border-focus)';
      } else {
        preset.style.borderColor = 'transparent';
      }
    });

    // Image URL loading
    const bgImageUrl = storeConfig.bgImageUrl || "";
    document.getElementById('store-bg-image-url').value = bgImageUrl;
    const bgPreviewImg = document.getElementById('bg-image-preview-img');
    const bgPreviewPlaceholder = document.getElementById('bg-image-preview-placeholder');
    if (bgImageUrl) {
      bgPreviewImg.src = bgImageUrl;
      bgPreviewImg.style.display = 'block';
      bgPreviewPlaceholder.style.display = 'none';
    } else {
      bgPreviewImg.style.display = 'none';
      bgPreviewPlaceholder.style.display = 'block';
    }
    
    // Blur range loading
    const bgBlur = storeConfig.bgBlur || 0;
    document.getElementById('store-bg-blur').value = bgBlur;
    document.getElementById('store-bg-blur-val').textContent = bgBlur + 'px';
    
    // Overlay range loading
    const bgOverlay = storeConfig.bgOverlay || 0;
    document.getElementById('store-bg-overlay').value = bgOverlay;
    document.getElementById('store-bg-overlay-val').textContent = Math.round(bgOverlay * 100) + '%';

    // Size loading
    const bgSize = storeConfig.bgSize || "cover";
    document.getElementById('store-bg-size').value = bgSize;
    const zoomContainer = document.getElementById('bg-zoom-container');
    if (zoomContainer) {
      zoomContainer.style.display = bgSize === 'custom' ? 'block' : 'none';
    }

    // Zoom/Scale loading
    const bgZoom = storeConfig.bgZoom !== undefined ? storeConfig.bgZoom : 100;
    document.getElementById('store-bg-zoom').value = bgZoom;
    document.getElementById('store-bg-zoom-val').textContent = bgZoom + '%';

    // Position loading
    const bgPositionX = storeConfig.bgPositionX !== undefined ? storeConfig.bgPositionX : 50;
    document.getElementById('store-bg-position-x').value = bgPositionX;
    document.getElementById('store-bg-position-x-val').textContent = bgPositionX + '%';

    const bgPositionY = storeConfig.bgPositionY !== undefined ? storeConfig.bgPositionY : 50;
    document.getElementById('store-bg-position-y').value = bgPositionY;
    document.getElementById('store-bg-position-y-val').textContent = bgPositionY + '%';

    // Repeat and Parallax loading
    const bgRepeat = storeConfig.bgRepeat || false;
    document.getElementById('store-bg-repeat').checked = bgRepeat;

    const bgParallax = storeConfig.bgParallax || false;
    document.getElementById('store-bg-parallax').checked = bgParallax;

    // Button opacity loading
    const btnOpacity = storeConfig.btnOpacity !== undefined ? storeConfig.btnOpacity : 100;
    document.getElementById('store-btn-opacity').value = btnOpacity;
    document.getElementById('store-btn-opacity-val').textContent = btnOpacity + '%';

    // Button radius loading
    document.getElementById('store-btn-radius').value = storeConfig.btnBorderRadius || "30px";

    // Switch to the correct tab silently
    const bgType = storeConfig.bgType || 'solid';
    switchBgTab(bgType, true);
    document.getElementById('store-btn-color').value = storeConfig.btnColor || "#ffffff";
    document.getElementById('store-btn-color-hex').value = (storeConfig.btnColor || "#ffffff").toUpperCase();
    document.getElementById('store-btn-text-color').value = storeConfig.btnTextColor || "#0f172a";
    document.getElementById('store-btn-text-color-hex').value = (storeConfig.btnTextColor || "#0f172a").toUpperCase();
    document.getElementById('store-pill-text').value = storeConfig.pillText || "";
    document.getElementById('store-title-text').value = storeConfig.title || "";
    document.getElementById('store-desc-text').value = storeConfig.description || "";
    document.getElementById('store-cta-text').value = storeConfig.ctaTitle || "";
    document.getElementById('store-sub-text').value = storeConfig.subText || "";

    const social = storeConfig.socialLinks || {};
    document.getElementById('social-instagram').value = social.instagram || "";
    document.getElementById('social-whatsapp').value = social.whatsapp || "";
    document.getElementById('social-tiktok').value = social.tiktok || "";
    document.getElementById('social-youtube').value = social.youtube || "";
    document.getElementById('social-facebook').value = social.facebook || "";
    document.getElementById('social-threads').value = social.threads || "";
    const tracking = storeConfig.tracking || {};
    if (document.getElementById('tracking-meta-pixel')) document.getElementById('tracking-meta-pixel').value = tracking.metaPixelId || "";
    if (document.getElementById('tracking-google-id')) document.getElementById('tracking-google-id').value = tracking.googleId || "";
    validateTrackingInputs();
    document.getElementById('store-social-position').value = storeConfig.socialPosition || "top";
    if (document.getElementById('store-show-live-status')) {
      document.getElementById('store-show-live-status').checked = storeConfig.showLiveStatus !== false;
    }
    if (typeof initStoreScheduleContainer === 'function') {
      initStoreScheduleContainer(storeConfig.scheduleData || null);
    }
  }

  // Endereço público da tela de agendamento da loja ativa
  function getBookingPublicUrl() {
    const domain = localStorage.getItem('linksvi_domain') || window.location.origin;
    const isLocal = domain.includes("127.0.0.1") || domain.includes("localhost") || window.location.hostname.includes("127.0.0.1") || window.location.hostname.includes("localhost");
    if (!activeStore) return '';
    if (isLocal) {
      const basePath = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/')) || '';
      return `${window.location.origin}${basePath}/agendar.html?store=${encodeURIComponent(activeStore)}`;
    }
    return `${domain}/${encodeURIComponent(activeStore)}/agendar`;
  }

  // CONFIG PUBLIC LINK DISPLAY
  function updatePublicLinkDisplay() {
    const domain = localStorage.getItem('linksvi_domain') || window.location.origin;
    const urlInput = document.getElementById('public-link-url');
    if (!activeStore) {
      urlInput.value = "";
      updateStoreQrCode("");
      return;
    }

    // Check if it's local development (e.g. 127.0.0.1 or localhost)
    const isLocal = domain.includes("127.0.0.1") || domain.includes("localhost") || window.location.hostname.includes("127.0.0.1") || window.location.hostname.includes("localhost");

    if (isLocal) {
      // For local testing, use query param URL that actually works on local servers (like Live Server)
      // Extract subfolder base path (e.g. /LinkVi) if running Live Server from a parent directory
      const basePath = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/')) || '';
      urlInput.value = `${window.location.origin}${basePath}/cliente.html?store=${activeStore}`;
    } else {
      // For production, use clean Vercel rewrite URL path
      urlInput.value = `${domain}/${activeStore}`;
    }
    updateStoreQrCode(urlInput.value);
  }

  let activeQrColorMode = 'brand'; // 'brand' | 'black'

  function hexToRgbDash(hex) {
    if (!hex || typeof hex !== 'string') return '0-0-0';
    let clean = hex.replace('#', '').trim();
    if (clean.length === 3) {
      clean = clean.split('').map(c => c + c).join('');
    }
    if (clean.length !== 6) return '0-0-0';
    const r = parseInt(clean.substring(0, 2), 16) || 0;
    const g = parseInt(clean.substring(2, 4), 16) || 0;
    const b = parseInt(clean.substring(4, 6), 16) || 0;
    return `${r}-${g}-${b}`;
  }

  function setQrColorMode(mode) {
    activeQrColorMode = mode;
    const btnBrand = document.getElementById('qr-color-btn-brand');
    const btnBlack = document.getElementById('qr-color-btn-black');
    if (btnBrand && btnBlack) {
      const isBrand = mode === 'brand';
      btnBrand.style.background = isBrand ? 'var(--panel-white)' : 'transparent';
      btnBrand.style.color = isBrand ? 'var(--brand-purple)' : 'var(--text-muted)';
      btnBrand.style.fontWeight = isBrand ? '700' : '600';
      btnBrand.style.boxShadow = isBrand ? '0 1px 2px rgba(0,0,0,0.05)' : 'none';

      btnBlack.style.background = !isBrand ? 'var(--panel-white)' : 'transparent';
      btnBlack.style.color = !isBrand ? 'var(--text-main)' : 'var(--text-muted)';
      btnBlack.style.fontWeight = !isBrand ? '700' : '600';
      btnBlack.style.boxShadow = !isBrand ? '0 1px 2px rgba(0,0,0,0.05)' : 'none';
    }
    const url = document.getElementById('public-link-url')?.value;
    if (url) updateStoreQrCode(url);
  }

  // Carrega um script só quando for preciso (QR Code, gráficos). Reaproveita a
  // mesma promessa se já estiver carregando/carregado.
  const lazyScriptCache = {};
  function loadScriptOnce(src) {
    if (!lazyScriptCache[src]) {
      lazyScriptCache[src] = new Promise((resolve, reject) => {
        const el = document.createElement('script');
        el.src = src;
        el.async = true;
        el.onload = () => resolve();
        el.onerror = () => { delete lazyScriptCache[src]; reject(new Error('Falha ao carregar ' + src)); };
        document.head.appendChild(el);
      });
    }
    return lazyScriptCache[src];
  }

  // QR Code gerado no próprio navegador (antes vinha de api.qrserver.com —
  // se o serviço caísse, o QR e o download paravam de funcionar).
  const QR_LIB_SRC = '/assets/qr.js?v=1';
  async function makeQrDataUrl(text, size, margin, color) {
    await loadScriptOnce(QR_LIB_SRC);
    return window.LinksViQR.toDataURL(text, { size, margin, color });
  }

  function getQrColor(fallbackTheme) {
    const themeColor = (storeConfig && storeConfig.themeColor) ? storeConfig.themeColor : fallbackTheme;
    if (activeQrColorMode !== 'brand') return '#000000';
    return /^#[0-9a-f]{6}$/i.test(themeColor || '') ? themeColor : fallbackTheme;
  }

  function updateStoreQrCode(url) {
    const placeholder = document.getElementById('store-qr-placeholder');
    const img = document.getElementById('store-qr-img');
    const downloadBtn = document.getElementById('store-qr-download-btn');
    if (!placeholder || !img || !downloadBtn) return;

    if (!url) {
      img.style.display = 'none';
      img.src = '';
      downloadBtn.style.display = 'none';
      placeholder.style.display = 'flex';
      return;
    }

    const color = getQrColor('#5e17eb');
    const token = (updateStoreQrCode._token = (updateStoreQrCode._token || 0) + 1);
    makeQrDataUrl(url, 480, 2, color).then((dataUrl) => {
      if (token !== updateStoreQrCode._token) return; // chegou um pedido mais novo
      img.src = dataUrl;
      img.style.display = 'block';
      placeholder.style.display = 'none';
      downloadBtn.style.display = 'flex';
    }).catch((e) => console.error('QR Code:', e));
  }

  // Downloads high-definition 1000x1000px QR Code
  async function downloadStoreQrCode() {
    const urlInput = document.getElementById('public-link-url');
    if (!urlInput || !urlInput.value) return;

    const url = urlInput.value;

    try {
      showToast("Gerando QR Code em alta definição (1000px)...");
      const dataUrl = await makeQrDataUrl(url, 1000, 3, getQrColor('#5e17eb'));
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `qrcode_${activeStore || 'linksvi'}_${activeQrColorMode}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast("QR Code baixado com sucesso!");
    } catch (e) {
      console.error("Erro ao baixar QR Code:", e);
      showToast("Não foi possível baixar o QR Code.", "error");
    }
  }

  function openQrCodeModal() {
    updateModalQrCode();
    if (typeof openModalWithGsap === 'function') {
      openModalWithGsap('store-qr-modal-backdrop');
    } else {
      const b = document.getElementById('store-qr-modal-backdrop');
      if (b) b.classList.add('open');
    }
  }

  function closeQrCodeModal() {
    if (typeof closeModalWithGsap === 'function') {
      closeModalWithGsap('store-qr-modal-backdrop');
    } else {
      const b = document.getElementById('store-qr-modal-backdrop');
      if (b) b.classList.remove('open');
    }
  }

  function updateModalQrCode() {
    const urlInput = document.getElementById('public-link-url');
    const modalUrlDisplay = document.getElementById('modal-qr-url-display');
    const modalImg = document.getElementById('modal-qr-img');
    const brandBtn = document.getElementById('modal-qr-color-brand');
    const blackBtn = document.getElementById('modal-qr-color-black');

    const url = (urlInput && urlInput.value) ? urlInput.value : `${window.location.origin}${window.location.pathname.replace(/\/index\.html$/i, '')}/cliente.html?loja=${activeStore || ''}`;
    if (modalUrlDisplay) modalUrlDisplay.value = url;

    if (modalImg) {
      makeQrDataUrl(url, 600, 2, getQrColor('#7c3aed'))
        .then((dataUrl) => { modalImg.src = dataUrl; })
        .catch((e) => console.error('QR Code:', e));
    }

    if (brandBtn && blackBtn) {
      if (activeQrColorMode === 'brand') {
        brandBtn.style.background = 'var(--panel-white)';
        brandBtn.style.color = 'var(--brand-purple)';
        brandBtn.style.fontWeight = '700';
        brandBtn.style.boxShadow = '0 1px 3px rgba(0,0,0,0.06)';
        blackBtn.style.background = 'transparent';
        blackBtn.style.color = 'var(--text-muted)';
        blackBtn.style.fontWeight = '600';
        blackBtn.style.boxShadow = 'none';
      } else {
        blackBtn.style.background = 'var(--panel-white)';
        blackBtn.style.color = 'var(--text-main)';
        blackBtn.style.fontWeight = '700';
        blackBtn.style.boxShadow = '0 1px 3px rgba(0,0,0,0.06)';
        brandBtn.style.background = 'transparent';
        brandBtn.style.color = 'var(--text-muted)';
        brandBtn.style.fontWeight = '600';
        brandBtn.style.boxShadow = 'none';
      }
    }
  }

  function formatSocialInputOnBlur(type, input) {
    let val = (input.value || '').trim();
    if (!val) return;

    if (type === 'instagram') {
      if (!val.startsWith('http')) {
        const clean = val.replace('@', '').replace(/^instagram\.com\//i, '').replace(/^www\.instagram\.com\//i, '').trim();
        if (clean) input.value = `https://instagram.com/${clean}`;
      }
    } else if (type === 'whatsapp') {
      if (!val.startsWith('http')) {
        const digits = val.replace(/\D/g, '');
        if (digits) {
          const full = (digits.length === 10 || digits.length === 11) ? '55' + digits : digits;
          input.value = `https://wa.me/${full}`;
        }
      }
    } else if (type === 'tiktok') {
      if (!val.startsWith('http')) {
        let clean = val.replace(/^tiktok\.com\/@?/i, '').replace(/^www\.tiktok\.com\/@?/i, '').trim();
        clean = clean.startsWith('@') ? clean : '@' + clean;
        if (clean !== '@') input.value = `https://tiktok.com/${clean}`;
      }
    } else if (type === 'youtube') {
      if (!val.startsWith('http')) {
        let clean = val.replace(/^youtube\.com\/@?/i, '').replace(/^www\.youtube\.com\/@?/i, '').trim();
        clean = clean.startsWith('@') ? clean : '@' + clean;
        if (clean !== '@') input.value = `https://youtube.com/${clean}`;
      }
    } else if (type === 'facebook') {
      if (!val.startsWith('http')) {
        const clean = val.replace(/^facebook\.com\//i, '').replace(/^www\.facebook\.com\//i, '').trim();
        if (clean) input.value = `https://facebook.com/${clean}`;
      }
    } else if (type === 'threads') {
      if (!val.startsWith('http')) {
        let clean = val.replace('@', '').replace(/^threads\.net\/@?/i, '').replace(/^www\.threads\.net\/@?/i, '').trim();
        if (clean) input.value = `https://threads.net/@${clean}`;
      }
    }

    triggerAutosave();
    sendConfigToPreview();
  }

  function copyLink() {
    const input = document.getElementById('public-link-url');
    if (!input.value) return;
    input.select();
    input.setSelectionRange(0, 99999); // For mobile devices
    
    let success = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(input.value);
        success = true;
      }
    } catch (e) {
      console.warn("navigator.clipboard failed, trying document.execCommand");
    }
    
    if (!success) {
      try {
        document.execCommand('copy');
        success = true;
      } catch (err) {
        console.error("Fallback copy failed", err);
      }
    }

    if (success) {
      showToast("Link copiado para a área de transferência!");

      // Visual feedback on the button in the links panel
      const btn = document.querySelector('.btn-copy');
      if (btn) {
        const originalText = btn.innerHTML;
        btn.innerHTML = `
          <span>Copiado!</span>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
        `;
        btn.style.borderColor = '#22c55e';
        btn.style.color = '#22c55e';
        
        setTimeout(() => {
          btn.innerHTML = originalText;
          btn.style.borderColor = '';
          btn.style.color = '';
        }, 2000);
      }

      // Visual feedback on the header quick-copy button
      const headerBtn = document.getElementById('header-copy-link-btn');
      if (headerBtn) {
        const origHeaderHtml = headerBtn.innerHTML;
        headerBtn.innerHTML = `
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
          <span style="color: #22c55e;">Copiado!</span>
        `;
        headerBtn.style.borderColor = '#22c55e';
        setTimeout(() => {
          headerBtn.innerHTML = origHeaderHtml;
          headerBtn.style.borderColor = '';
        }, 2000);
      }
    } else {
      showToast("Não foi possível copiar automaticamente. Copie manualmente a URL acima.", "error");
    }
  }

  function configureDomain() {
    const current = localStorage.getItem('linksvi_domain') || window.location.origin;
    const domain = prompt("Digite o domínio principal da sua Vercel (ex: https://vitrinelinks.vercel.app):", current);
    if (domain !== null) {
      let formattedDomain = domain.trim().replace(/\/$/, "");
      if (formattedDomain) {
        if (!/^https?:\/\//i.test(formattedDomain)) {
          formattedDomain = 'https://' + formattedDomain;
        }
        localStorage.setItem('linksvi_domain', formattedDomain);
        updatePublicLinkDisplay();
        showToast("Domínio principal atualizado com sucesso!");
      }
    }
  }

  // PREVIEW LOGO
  function previewLogo() {
    const url = document.getElementById('store-logo-url').value.trim();
    const dropzone = document.getElementById('logo-dropzone');
    
    // Remove all previous previews and loaders
    const oldPreviews = dropzone.querySelectorAll('.logo-dropped-preview');
    oldPreviews.forEach(p => p.remove());

    if (url) {
      // Render beautiful image preview in the center of the dropzone
      const previewDiv = document.createElement('div');
      previewDiv.className = 'logo-dropped-preview';
      previewDiv.innerHTML = `
        <img src="${url}">
        <div class="logo-change-overlay">Arrastar imagem ou clicar para alterar</div>
      `;
      dropzone.appendChild(previewDiv);
    }
  }

  // LOGO UPLOAD DRAG & DROP INITIALIZATION
  function initDropzone() {
    const dropzone = document.getElementById('logo-dropzone');
    if (!dropzone) return;

    dropzone.addEventListener('click', () => {
      document.getElementById('logo-file-input').click();
    });

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.style.borderColor = 'var(--border-focus)';
      dropzone.style.backgroundColor = '#f1f5f9';
    });

    dropzone.addEventListener('dragleave', () => {
      dropzone.style.borderColor = '#cbd5e1';
      dropzone.style.backgroundColor = 'var(--bg-light)';
    });

    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.style.borderColor = '#cbd5e1';
      dropzone.style.backgroundColor = 'var(--bg-light)';
      
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        const file = e.dataTransfer.files[0];
        uploadLogoFile(file);
      }
    });
  }

  function handleLogoUpload(event) {
    if (event.target.files && event.target.files.length > 0) {
      const file = event.target.files[0];
      uploadLogoFile(file);
    }
  }

  async function uploadLogoFile(file) {
    if (!activeStore) {
      showToast("Selecione ou crie uma loja antes de enviar o logotipo.", "error");
      return;
    }
    
    if (!file.type.startsWith('image/')) {
      showAlert("Arquivo Inválido", "Por favor, selecione apenas arquivos de imagem comuns (PNG, JPG, WEBP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showAlert("Arquivo Muito Grande", "O logotipo deve ter no máximo 5MB para garantir um bom desempenho.");
      return;
    }

    const dropzone = document.getElementById('logo-dropzone');
    dropzone.style.pointerEvents = 'none';
    
    // Create temporary upload indicator inside the dropzone
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'logo-dropped-preview';
    loadingDiv.style.zIndex = '10';
    loadingDiv.innerHTML = `
      <div style="display: flex; flex-direction: column; align-items: center; gap: 8px;">
        <div class="spinner" style="width: 20px; height: 20px; border-width: 2px;"></div>
        <span style="font-size: 11px; font-weight: 600; color: var(--text-main);">Carregando...</span>
      </div>
    `;
    dropzone.appendChild(loadingDiv);

    try {
      const fileExt = file.name.split('.').pop();
      const cleanFileName = `${activeStore}-${Date.now()}.${fileExt}`;
      
      const { data, error } = await uploadToLogos(cleanFileName, file);

      if (error) throw error;

      const { data: urlData } = supabaseClient
        .storage
        .from('logos')
        .getPublicUrl(cleanFileName);

      if (urlData && urlData.publicUrl) {
        document.getElementById('store-logo-url').value = urlData.publicUrl;
        previewLogo();
        triggerAutosave(true); // Save instantly to supabase database
        showToast("Logotipo carregado e salvo!");
      }
    } catch (e) {
      console.error(e);
      showAlert("Erro no Upload", uploadErrorText(e, "a imagem"));
      showToast("Erro no envio do logotipo.", "error");
      // Remove loader and restore previous preview
      previewLogo();
    } finally {
      dropzone.style.pointerEvents = 'auto';
    }
  }

  function handlePdfUpload(event) {
    if (event.target.files && event.target.files.length > 0) {
      const file = event.target.files[0];
      uploadPdfFile(file);
    }
  }

  async function uploadPdfFile(file) {
    if (!activeStore) {
      showToast("Selecione ou crie uma loja antes de enviar o PDF.", "error");
      return;
    }
    
    if (file.type !== 'application/pdf') {
      showAlert("Arquivo Inválido", "Por favor, selecione apenas arquivos em formato PDF.");
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      showAlert("Arquivo Muito Grande", "O arquivo PDF deve ter no máximo 25MB para evitar lentidão no carregamento.");
      return;
    }

    const statusLabel = document.getElementById('pdf-upload-status');
    statusLabel.textContent = "Carregando...";
    statusLabel.style.color = "var(--brand-purple)";
    
    try {
      const fileExt = file.name.split('.').pop();
      const cleanFileName = `catalogo-${activeStore}-${Date.now()}.${fileExt}`;
      
      const { data, error } = await uploadToLogos(cleanFileName, file);

      if (error) throw error;

      const { data: urlData } = supabaseClient
        .storage
        .from('logos')
        .getPublicUrl(cleanFileName);

      if (urlData && urlData.publicUrl) {
        document.getElementById('modal-link-url').value = urlData.publicUrl;
        statusLabel.textContent = "Carregado com sucesso!";
        statusLabel.style.color = "var(--success)";
        showToast("PDF carregado com sucesso!");
      }
    } catch (e) {
      console.error(e);
      statusLabel.textContent = "Erro no envio";
      statusLabel.style.color = "var(--danger)";
      showAlert("Erro no Upload", uploadErrorText(e, "o PDF"));
      showToast("Erro no envio do PDF.", "error");
    }
  }

  // PHOTO CAROUSEL (upload from computer or paste an image URL)
  const CAROUSEL_MAX_PHOTOS = 9;

  function handleCarouselUpload(event) {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    uploadCarouselFiles(Array.from(files));
    event.target.value = ""; // allow re-selecting the same file later
  }

  async function uploadCarouselFiles(files) {
    if (!activeStore) {
      showToast("Selecione ou crie uma loja antes de enviar fotos.", "error");
      return;
    }

    const remainingSlots = CAROUSEL_MAX_PHOTOS - currentCarouselImages.length;
    if (remainingSlots <= 0) {
      showAlert("Limite Atingido", `Você pode adicionar no máximo ${CAROUSEL_MAX_PHOTOS} fotos neste carrossel.`);
      return;
    }

    const filesToUpload = files.slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      showToast(`Só cabem mais ${remainingSlots} foto(s) neste carrossel — o restante foi ignorado.`, "error");
    }

    const statusLabel = document.getElementById('carousel-upload-status');

    for (let i = 0; i < filesToUpload.length; i++) {
      const file = filesToUpload[i];

      if (!file.type.startsWith('image/')) {
        showToast(`"${file.name}" não é uma imagem e foi ignorado.`, "error");
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        showToast(`"${file.name}" passa de 5MB e foi ignorado.`, "error");
        continue;
      }

      statusLabel.textContent = `Enviando ${i + 1}/${filesToUpload.length}...`;
      statusLabel.style.color = "var(--brand-purple)";

      try {
        const fileExt = file.name.split('.').pop();
        const cleanFileName = `carousel-${activeStore}-${Date.now()}-${i}.${fileExt}`;

        const { error } = await uploadToLogos(cleanFileName, file);

        if (error) throw error;

        const { data: urlData } = supabaseClient
          .storage
          .from('logos')
          .getPublicUrl(cleanFileName);

        if (urlData && urlData.publicUrl) {
          currentCarouselImages.push({ url: urlData.publicUrl, caption: "" });
          renderCarouselThumbnails();
        }
      } catch (e) {
        console.error(e);
        showToast(`Erro ao enviar "${file.name}".`, "error");
      }
    }

    statusLabel.textContent = currentCarouselImages.length > 0 ? `${currentCarouselImages.length} foto(s) no carrossel` : "";
    statusLabel.style.color = "var(--text-muted)";
  }

  function addCarouselImageUrl() {
    const input = document.getElementById('carousel-image-url-input');
    const url = input.value.trim();
    if (!url) return;

    if (!/^https?:\/\//i.test(url)) {
      showAlert("Link Inválido", "Cole um link completo de imagem, começando com http:// ou https://.");
      return;
    }
    if (currentCarouselImages.length >= CAROUSEL_MAX_PHOTOS) {
      showAlert("Limite Atingido", `Você pode adicionar no máximo ${CAROUSEL_MAX_PHOTOS} fotos neste carrossel.`);
      return;
    }

    currentCarouselImages.push({ url: url, caption: "" });
    input.value = "";
    renderCarouselThumbnails();
    const statusLabel = document.getElementById('carousel-upload-status');
    statusLabel.textContent = `${currentCarouselImages.length} foto(s) no carrossel`;
    statusLabel.style.color = "var(--text-muted)";
  }

  async function removeCarouselImage(idx) {
    const confirmed = await showConfirm("Remover Foto", "Tem certeza que deseja remover esta foto do carrossel?", "Remover", "Cancelar", true);
    if (!confirmed) return;
    currentCarouselImages.splice(idx, 1);
    renderCarouselThumbnails();
    const statusLabel = document.getElementById('carousel-upload-status');
    statusLabel.textContent = currentCarouselImages.length > 0 ? `${currentCarouselImages.length} foto(s) no carrossel` : "";
  }

  async function editCarouselCaption(idx) {
    const photo = currentCarouselImages[idx];
    if (!photo) return;
    const newCaption = await showPrompt("Legenda da Foto", "Aparece quando o visitante clica na foto para ampliar (deixe em branco para não ter legenda).", "Ex: Nosso ambiente", false, photo.caption || "", photo.url);
    if (newCaption === null) return;
    photo.caption = newCaption.trim();
    renderCarouselThumbnails();
  }

  let carouselDragFromIdx = null;

  function renderCarouselThumbnails() {
    const grid = document.getElementById('carousel-thumbs-grid');
    if (!grid) return;
    grid.innerHTML = "";
    currentCarouselImages.forEach((photo, idx) => {
      const thumb = document.createElement('div');
      thumb.draggable = currentCarouselImages.length > 1;
      thumb.style.cssText = "position: relative; aspect-ratio: 1 / 1; border-radius: 6px; overflow: hidden; border: 1px solid var(--border-color); cursor: pointer; transition: opacity 0.15s ease, box-shadow 0.15s ease;";
      thumb.title = currentCarouselImages.length > 1
        ? "Arraste para reordenar. Clique para adicionar/editar a legenda desta foto."
        : "Clique para adicionar/editar a legenda desta foto";
      thumb.innerHTML = `
        <img src="${photo.url}" alt="" style="width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none;">
        ${photo.caption ? `<div style="position: absolute; left: 0; right: 0; bottom: 0; padding: 3px 4px; font-size: 8.5px; line-height: 1.2; color: #fff; background: rgba(15, 23, 42, 0.65); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; pointer-events: none;">${photo.caption}</div>` : ''}
        ${currentCarouselImages.length > 1 ? `<div style="position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 4px; background: rgba(15, 23, 42, 0.5); color: #fff; display: flex; align-items: center; justify-content: center; pointer-events: none;"><svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor"><circle cx="8" cy="6" r="2"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/><circle cx="16" cy="18" r="2"/></svg></div>` : ''}
        <button type="button" title="Remover foto" style="position: absolute; top: 2px; right: 2px; width: 18px; height: 18px; border-radius: 50%; border: none; background: rgba(15, 23, 42, 0.65); color: #fff; font-size: 12px; line-height: 1; cursor: pointer; display: flex; align-items: center; justify-content: center;">&times;</button>
      `;
      thumb.querySelector('button').addEventListener('click', (e) => {
        e.stopPropagation();
        removeCarouselImage(idx);
      });
      thumb.addEventListener('click', () => {
        if (carouselDragFromIdx !== null) return; // suppress the click that follows a drag
        editCarouselCaption(idx);
      });

      thumb.addEventListener('dragstart', (e) => {
        carouselDragFromIdx = idx;
        thumb.style.opacity = '0.4';
        e.dataTransfer.effectAllowed = 'move';
      });
      thumb.addEventListener('dragend', () => {
        thumb.style.opacity = '';
        setTimeout(() => { carouselDragFromIdx = null; }, 0);
      });
      thumb.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        thumb.style.boxShadow = '0 0 0 2px var(--brand-purple)';
      });
      thumb.addEventListener('dragleave', () => {
        thumb.style.boxShadow = '';
      });
      thumb.addEventListener('drop', (e) => {
        e.preventDefault();
        thumb.style.boxShadow = '';
        if (carouselDragFromIdx === null || carouselDragFromIdx === idx) return;
        const [moved] = currentCarouselImages.splice(carouselDragFromIdx, 1);
        currentCarouselImages.splice(idx, 0, moved);
        renderCarouselThumbnails();
      });

      grid.appendChild(thumb);
    });
  }

  function updateCarouselDisplayPills() {
    const selected = document.querySelector('input[name="carousel-display-count"]:checked')?.value || '1';
    [1, 2, 3].forEach((num) => {
      const pill = document.getElementById(`label-carousel-display-${num}`);
      if (pill) {
        if (selected == num) {
          pill.style.borderColor = 'var(--brand-purple, #7c3aed)';
          pill.style.backgroundColor = 'rgba(124, 58, 237, 0.08)';
          pill.style.color = 'var(--brand-purple, #7c3aed)';
        } else {
          pill.style.borderColor = 'var(--border-color, #e2e8f0)';
          pill.style.backgroundColor = '#ffffff';
          pill.style.color = 'var(--text-main, #0f172a)';
        }
      }
    });
  }

  function getLinkIconHTML(imageKeyOrUrl, label = "") {
    if (!imageKeyOrUrl) {
      return LINK_ICONS.fallback;
    }
    if (imageKeyOrUrl.startsWith("http://") || imageKeyOrUrl.startsWith("https://") || imageKeyOrUrl.startsWith("data:")) {
      return `<img src="${imageKeyOrUrl}" alt="${label}" style="width: 100%; height: 100%; object-fit: contain; display: block; border-radius: 4px;">`;
    }
    if (imageKeyOrUrl.startsWith("<svg")) {
      return imageKeyOrUrl;
    }
    if (LINK_ICONS[imageKeyOrUrl]) {
      return LINK_ICONS[imageKeyOrUrl];
    }
    return LINK_ICONS.fallback;
  }

  let draggedLinkIndex = null;

  // RENDER LINKS LIST
  // Cliques de um link: soma os gravados pelo código (link.id) e os antigos,
  // gravados pela posição ("0", "1"...). Antes o painel usava só um dos dois e
  // os cliques antigos sumiam assim que chegava o primeiro clique pelo código.
  function getLinkClicks(clicksObj, link, index) {
    if (!clicksObj) return 0;
    let total = 0;
    if (link && link.id && clicksObj[link.id] !== undefined) total += parseInt(clicksObj[link.id]) || 0;
    if (clicksObj[String(index)] !== undefined) total += parseInt(clicksObj[String(index)]) || 0;
    return total;
  }

  function renderLinksList() {
    if (typeof syncAgendaTab === 'function') setTimeout(syncAgendaTab, 0);
    const container = document.getElementById('links-container');
    const emptyState = document.getElementById('links-empty-state');
    
    if (!storeConfig.links || storeConfig.links.length === 0) {
      container.style.display = 'none';
      emptyState.style.display = 'block';
      return;
    }

    container.style.display = 'flex';
    emptyState.style.display = 'none';
    container.innerHTML = "";

    storeConfig.links.forEach((link, index) => {
      const isLinkActive = link.active !== false;
      const item = document.createElement('div');
      item.className = `link-item ${isLinkActive ? '' : 'is-inactive'}`;
      item.draggable = true;
      item.dataset.index = index;
      item.dataset.flipId = link.id || ('link-item-' + (link.label || 'sem-nome') + '-' + index);

      // Drag and Drop Event Listeners
      item.addEventListener('dragstart', (e) => {
        draggedLinkIndex = index;
        item.classList.add('is-dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', index);
      });

      item.addEventListener('dragend', () => {
        item.classList.remove('is-dragging');
        document.querySelectorAll('.link-item').forEach(el => {
          el.classList.remove('drag-over-top', 'drag-over-bottom', 'is-dragging');
        });
        draggedLinkIndex = null;
      });

      item.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (draggedLinkIndex === null || draggedLinkIndex === index) return;
        const rect = item.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;
        if (e.clientY < midY) {
          item.classList.add('drag-over-top');
          item.classList.remove('drag-over-bottom');
        } else {
          item.classList.add('drag-over-bottom');
          item.classList.remove('drag-over-top');
        }
      });

      item.addEventListener('dragleave', () => {
        item.classList.remove('drag-over-top', 'drag-over-bottom');
      });

      item.addEventListener('drop', (e) => {
        e.preventDefault();
        if (draggedLinkIndex === null || draggedLinkIndex === index) return;
        
        const fromIdx = draggedLinkIndex;
        const toIdx = index;

        let flipState = null;
        if (typeof Flip !== 'undefined') {
          flipState = Flip.getState('#links-container .link-item');
        }

        const movedItem = storeConfig.links.splice(fromIdx, 1)[0];
        storeConfig.links.splice(toIdx, 0, movedItem);
        draggedLinkIndex = null;
        renderLinksList();

        if (flipState && typeof Flip !== 'undefined') {
          Flip.from(flipState, {
            duration: 0.35,
            ease: 'power2.out'
          });
        }

        triggerAutosave(true);
        showToast("Links reordenados com sucesso!");
      });

      const iconHTML = getLinkIconHTML(link.image, link.label);
      const isCustomUrl = link.image && (link.image.startsWith("http://") || link.image.startsWith("https://") || link.image.startsWith("data:"));

      let scheduleBadgeHTML = '';
      if (link.scheduleStart || link.scheduleEnd) {
        const now = new Date();
        const start = link.scheduleStart ? new Date(link.scheduleStart) : null;
        const end = link.scheduleEnd ? new Date(link.scheduleEnd) : null;

        if (start && now < start) {
          const dateStr = start.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
          const timeStr = start.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
          scheduleBadgeHTML = `<span class="link-item-badge" style="background-color: #fef3c7; color: #92400e; display: inline-flex; align-items: center; gap: 4px;"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> Inicia ${dateStr} ${timeStr}</span>`;
        } else if (end && now > end) {
          scheduleBadgeHTML = `<span class="link-item-badge" style="background-color: #fee2e2; color: #b91c1c; display: inline-flex; align-items: center; gap: 4px;"><span style="width: 6px; height: 6px; border-radius: 50%; background: #ef4444;"></span> Expirado</span>`;
        } else if (end) {
          const endDateStr = end.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
          const endTimeStr = end.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
          scheduleBadgeHTML = `<span class="link-item-badge" style="background-color: #dcfce7; color: #15803d; display: inline-flex; align-items: center; gap: 4px;"><span style="width: 6px; height: 6px; border-radius: 50%; background: #22c55e;"></span> Ativo (até ${endDateStr} ${endTimeStr})</span>`;
        } else {
          scheduleBadgeHTML = `<span class="link-item-badge" style="background-color: #dcfce7; color: #15803d; display: inline-flex; align-items: center; gap: 4px;"><span style="width: 6px; height: 6px; border-radius: 50%; background: #22c55e;"></span> Ativo</span>`;
        }
      }

      let extraInfoBadge = '';
      let highlightBadge = link.highlight ? `<span class="link-item-badge" style="background-color: #fef3c7; color: #b45309; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;"><svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> Destaque</span>` : '';
      let inactiveBadge = !isLinkActive ? `<span class="link-item-badge" style="background-color: #f1f5f9; color: #64748b; font-weight: 700; border: 1px solid #cbd5e1;">⏸️ Inativo</span>` : '';
      let urlSubtitle = link.url ? escapeHtml(link.url) : (link.type === 'carousel' ? '' : 'Sem link (Em Construção)');

      // Métricas de Cliques e CTR em tempo real para este card
      const isSectionDivider = link.image === 'divisor' || link.type === 'section';
      let ctrBadgeHTML = '';

      if (!isSectionDivider) {
        const stats = (storeConfig && storeConfig.stats) || {};
        const clicksObj = stats.clicks || {};
        const totalViews = Math.max(0, parseInt(stats.views) || 0);

        const linkClicks = getLinkClicks(clicksObj, link, index);

        const ctr = totalViews > 0 ? ((linkClicks / totalViews) * 100).toFixed(1) : '0.0';

        ctrBadgeHTML = `<div class="lk-stats${linkClicks > 0 ? '' : ' is-zero'}" title="${linkClicks.toLocaleString('pt-BR')} cliques (${ctr}% das visitas da página)">
            <strong>${linkClicks.toLocaleString('pt-BR')}</strong>
            <small>${linkClicks === 1 ? 'clique' : 'cliques'}${linkClicks > 0 ? ' · ' + ctr + '%' : ''}</small>
          </div>`;
      }

      if (link.image === 'divisor' || link.type === 'section') {
        extraInfoBadge = `<span class="link-item-badge" style="background-color: #f1f5f9; color: #475569; font-weight: 700;">Título de Seção</span>`;
        urlSubtitle = 'Divisor visual de categoria na página';
      } else if (link.image === 'horario' || link.type === 'horario') {
        extraInfoBadge = `<span class="link-item-badge" style="background-color: rgba(16, 185, 129, 0.1); color: #059669; display: inline-flex; align-items: center; gap: 4px;"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> Horários Semanais</span>`;
        urlSubtitle = 'Grade semanal com status aberto/fechado em tempo real';
      } else if (link.image === 'cupom' || link.type === 'cupom') {
        extraInfoBadge = `<span class="link-item-badge" style="background-color: rgba(245, 158, 11, 0.15); color: #d97706; display: inline-flex; align-items: center; gap: 4px;"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg> Cupom: ${escapeHtml(link.cupomData?.code || 'CUPOM')}</span>`;
        urlSubtitle = link.cupomData ? `Código ${escapeHtml(link.cupomData.code || '')} • ${escapeHtml(link.cupomData.title || '')}` : 'Cupom de Desconto';
      } else if (link.image === 'vcard' || link.type === 'vcard') {
        extraInfoBadge = `<span class="link-item-badge" style="background-color: rgba(59, 130, 246, 0.1); color: #2563eb; display: inline-flex; align-items: center; gap: 4px;"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2.5"/></svg> Salvar na Agenda</span>`;
        urlSubtitle = link.vcardData ? `Cartão vCard: ${escapeHtml(link.vcardData.name || link.label)} (${escapeHtml(link.vcardData.phone || 'Sem fone')})` : 'Cartão de contato (.vcf)';
      } else if (link.image === 'vagas' || link.type === 'vagas') {
        const vdata = link.vagasData || {};
        const jobsList = Array.isArray(vdata.jobs) ? vdata.jobs.filter(j => j && ((j.title && j.title.trim()) || (j.image && j.image.trim()) || (j.description && j.description.trim()))) : [];
        const jobsCount = jobsList.length;
        const channelLabel = vdata.channel === 'whatsapp' ? `WhatsApp: ${escapeHtml(vdata.phone || 'Não definido')}` : `E-mail: ${escapeHtml(vdata.email || 'Não definido')}`;
        extraInfoBadge = `<span class="link-item-badge" style="background-color: rgba(124, 58, 237, 0.1); color: var(--brand-purple); display: inline-flex; align-items: center; gap: 4px;"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg> ${jobsCount} ${jobsCount === 1 ? 'Vaga Aberta' : 'Vagas Abertas'}</span>`;
        urlSubtitle = jobsCount > 0 ? `Vagas: ${jobsList.map((j, i) => escapeHtml(j.title || `Vaga #${i + 1}`)).join(', ')} • ${channelLabel}` : `Central de Vagas • ${channelLabel}`;
      } else if (link.image === 'mapa' && link.mapMode === 'modal') {
        extraInfoBadge = `<span class="link-item-badge" style="background-color: rgba(145, 165, 233, 0.1); color: #0284c7; display: inline-flex; align-items: center; gap: 4px;"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg> Waze / Google Maps</span>`;
        urlSubtitle = link.address ? `Endereço: ${escapeHtml(link.address)}` : 'Rotas para Waze, Google e Apple Maps';
      }

      item.innerHTML = `
        <div class="link-drag-handle" title="Arraste para reordenar">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.8"/><circle cx="15" cy="6" r="1.8"/><circle cx="9" cy="12" r="1.8"/><circle cx="15" cy="12" r="1.8"/><circle cx="9" cy="18" r="1.8"/><circle cx="15" cy="18" r="1.8"/></svg>
        </div>
        <div class="link-item-icon" data-platform="${isCustomUrl ? 'fallback' : (link.image || 'fallback')}">
          ${iconHTML}
        </div>
        <div class="link-item-details">
          <div class="link-item-title">
            ${escapeHtml(link.label)}
            ${inactiveBadge}
            ${highlightBadge}
            ${link.badge ? `<span class="link-item-badge">${escapeHtml(link.badge)}</span>` : ''}
            ${scheduleBadgeHTML}
            ${extraInfoBadge}
            ${Array.isArray(link.images) && link.images.length > 0 ? `<span class="link-item-badge" style="background-color: rgba(94, 23, 235, 0.1); color: var(--brand-purple);">${link.images.length} foto${link.images.length > 1 ? 's' : ''} • ${link.displayCount == 3 ? 'Pequeno' : link.displayCount == 2 ? 'Médio' : 'Grande'}</span>` : ''}
          </div>
          ${link.subtitle ? `<div class="link-item-subtitle" style="font-size: 12.5px; color: var(--text-muted); font-weight: 500;">${escapeHtml(link.subtitle)}</div>` : ''}
          <div class="link-item-url">${urlSubtitle}</div>
        </div>
        ${ctrBadgeHTML}
        <div class="link-item-controls">
          <button class="btn-control toggle-active ${isLinkActive ? '' : 'inactive'}" onclick="toggleLinkActive(${index})" title="${isLinkActive ? 'Desativar Link (Ocultar da página)' : 'Ativar Link (Exibir na página)'}">
            ${isLinkActive 
              ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>' 
              : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>'}
          </button>
          <button class="btn-control lk-edit" onclick="openLinkModal(${index})" title="Editar">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
          </button>
          <details class="lk-more">
            <summary class="btn-control" title="Mais ações" aria-label="Mais ações">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>
            </summary>
            <div class="lk-menu" role="menu">
              <button type="button" role="menuitem" onclick="this.closest('details').open=false; moveLink(${index}, -1)" ${index === 0 ? 'disabled' : ''}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 15l-6-6-6 6"/></svg>Mover para cima
              </button>
              <button type="button" role="menuitem" onclick="this.closest('details').open=false; moveLink(${index}, 1)" ${index === storeConfig.links.length - 1 ? 'disabled' : ''}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 9l6 6 6-6"/></svg>Mover para baixo
              </button>
              <button type="button" role="menuitem" onclick="this.closest('details').open=false; duplicateLink(${index})">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>Duplicar
              </button>
              <button type="button" role="menuitem" class="is-danger" onclick="this.closest('details').open=false; deleteLink(${index})">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>Excluir
              </button>
            </div>
          </details>
        </div>
      `;
      container.appendChild(item);
    });

    updateAdminLinksCount();
    filterAdminLinksList(false);
  }

  document.addEventListener('click', function (e) {
    document.querySelectorAll('details.lk-more[open]').forEach(function (d) {
      if (!d.contains(e.target)) d.open = false;
    });
  });

  function updateAdminLinksCount() {
    const countBadge = document.getElementById('admin-links-count-badge');
    const searchBar = document.getElementById('admin-links-search-bar');
    const totalLinks = (storeConfig.links || []).length;
    if (countBadge) {
      countBadge.textContent = `${totalLinks} link${totalLinks === 1 ? '' : 's'}`;
    }
    if (searchBar) {
      searchBar.style.display = totalLinks >= 2 ? 'flex' : 'none';
    }
  }

  function filterAdminLinksList(shouldFocus = false) {
    const input = document.getElementById('admin-links-search-input');
    const clearBtn = document.getElementById('admin-links-search-clear');
    const countBadge = document.getElementById('admin-links-count-badge');
    const term = (input ? input.value : '').toLowerCase().trim();

    if (clearBtn) clearBtn.style.display = term ? 'flex' : 'none';

    const linkItems = document.querySelectorAll('#links-container .link-item');
    let visibleCount = 0;

    linkItems.forEach(item => {
      const title = (item.querySelector('.link-item-title')?.textContent || '').toLowerCase();
      const url = (item.querySelector('.link-item-url')?.textContent || '').toLowerCase();
      const isMatch = !term || title.includes(term) || url.includes(term);
      item.style.display = isMatch ? 'flex' : 'none';
      if (isMatch) visibleCount++;
    });

    if (countBadge) {
      if (term) {
        countBadge.textContent = `${visibleCount} de ${linkItems.length} link${linkItems.length === 1 ? '' : 's'}`;
        countBadge.style.color = 'var(--brand-purple)';
      } else {
        countBadge.textContent = `${linkItems.length} link${linkItems.length === 1 ? '' : 's'}`;
        countBadge.style.color = 'var(--text-muted)';
      }
    }
  }

  function clearAdminLinksSearch() {
    const input = document.getElementById('admin-links-search-input');
    if (input) {
      input.value = '';
      filterAdminLinksList();
      input.focus();
    }
  }

  function updateModalLinkLivePreview() {
    const previewWrap = document.getElementById('modal-link-live-preview-wrap');
    const previewBtn = document.getElementById('modal-link-live-button');
    const iconEl = document.getElementById('modal-preview-icon');
    const labelEl = document.getElementById('modal-preview-label');
    const subtitleEl = document.getElementById('modal-preview-subtitle');
    const badgeEl = document.getElementById('modal-preview-badge');
    const tagEl = document.getElementById('modal-preview-platform-tag');

    if (!previewBtn || !iconEl || !labelEl) return;

    const labelInput = document.getElementById('modal-link-label');
    const subtitleInput = document.getElementById('modal-link-subtitle');
    const badgeInput = document.getElementById('modal-link-badge');
    const highlightInput = document.getElementById('modal-link-highlight');

    const selectedIconEl = document.querySelector('.icon-option.selected');
    const iconKey = selectedIconEl ? selectedIconEl.getAttribute('data-icon') : (selectedIconType || 'instagram');
    const iconTitle = selectedIconEl ? (selectedIconEl.getAttribute('data-title') || iconKey) : 'Link';

    if (tagEl) tagEl.textContent = iconTitle;

    // Theme color support
    const themeColor = (storeConfig && storeConfig.themeColor) ? storeConfig.themeColor : '#7c3aed';

    // Icon HTML
    iconEl.innerHTML = getLinkIconHTML(iconKey, labelInput ? labelInput.value : '');
    iconEl.style.color = themeColor;
    iconEl.style.background = `rgba(${hexToRgbDash(themeColor).replace(/-/g, ', ')}, 0.1)`;

    // Label
    const labelText = (labelInput && labelInput.value.trim()) ? labelInput.value.trim() : 'Título do Link';
    labelEl.textContent = labelText;

    // Subtitle
    const subText = subtitleInput ? subtitleInput.value.trim() : '';
    if (subText) {
      subtitleEl.textContent = subText;
      subtitleEl.style.display = 'block';
    } else {
      subtitleEl.style.display = 'none';
    }

    // Badge
    const badgeText = badgeInput ? badgeInput.value.trim() : '';
    if (badgeText) {
      badgeEl.textContent = badgeText;
      badgeEl.style.background = themeColor;
      badgeEl.style.display = 'inline-block';
    } else {
      badgeEl.style.display = 'none';
    }

    // Highlight styling
    const isHighlight = highlightInput ? highlightInput.checked : false;
    if (isHighlight) {
      previewBtn.style.borderColor = '#f59e0b';
      previewBtn.style.boxShadow = '0 0 12px rgba(245, 158, 11, 0.3)';
      previewBtn.style.background = '#fffdfa';
    } else {
      previewBtn.style.borderColor = 'var(--border-color)';
      previewBtn.style.boxShadow = '0 2px 6px rgba(0,0,0,0.03)';
      previewBtn.style.background = '#ffffff';
    }
  }

  function toggleLinkActive(index) {
    if (!storeConfig.links || !storeConfig.links[index]) return;
    const link = storeConfig.links[index];
    link.active = link.active === false ? true : false;
    renderLinksList();
    triggerAutosave(true);
    showToast(link.active ? "Link ativado!" : "Link desativado (oculto na página)!");
  }

  function duplicateLink(index) {
    if (!storeConfig.links || !storeConfig.links[index]) return;
    const original = storeConfig.links[index];
    const cloned = JSON.parse(JSON.stringify(original));
    cloned.id = 'lnk_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 4);
    cloned.label = cloned.label + " (Cópia)";
    storeConfig.links.splice(index + 1, 0, cloned);
    renderLinksList();
    triggerAutosave(true); // Instant save on duplication
    showToast("Link duplicado com sucesso!");
  }

  function moveLink(index, direction) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= storeConfig.links.length) return;

    let flipState = null;
    if (typeof Flip !== 'undefined') {
      flipState = Flip.getState('#links-container .link-item');
    }

    const temp = storeConfig.links[index];
    storeConfig.links[index] = storeConfig.links[targetIndex];
    storeConfig.links[targetIndex] = temp;
    renderLinksList();

    if (flipState && typeof Flip !== 'undefined') {
      Flip.from(flipState, {
        duration: 0.35,
        ease: 'power2.out'
      });
    }

    triggerAutosave(true); // Instant save on reorder
  }

  async function deleteLink(index) {
    const confirmed = await showConfirm("Remover Link", "Deseja realmente excluir este link? Essa alteração será salva automaticamente no banco de dados.", "Remover", "Cancelar", true);
    if (confirmed) {
      storeConfig.links.splice(index, 1);
      renderLinksList();
      triggerAutosave(true); // Instant save on delete
    }
  }

  // LIVE PREVIEW & MOBILE PREVIEW MODAL LOGIC
  // Só carrega a prévia nos iframes que estão de fato na tela: no celular a
  // coluna de prévia do desktop fica escondida e o celular-modal fica
  // fechado, e mesmo assim os dois rodavam uma cópia inteira da página
  // pública (scripts, animações, imagens) em segundo plano.
  function getPreviewUrl() {
    const domain = window.location.origin;
    const basePath = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/')) || '';
    return `${domain}${basePath}/cliente.html?store=${activeStore}&preview=true`;
  }

  function isPreviewIframeVisible(iframe) {
    if (!iframe) return false;
    const backdrop = iframe.closest('.modal-backdrop');
    if (backdrop) return backdrop.classList.contains('open');
    return iframe.offsetParent !== null;
  }

  function updatePreviewIframe(force = true) {
    if (!activeStore) return;
    const previewUrl = getPreviewUrl();
    ['live-preview-iframe', 'mobile-preview-iframe'].forEach((id) => {
      const iframe = document.getElementById(id);
      if (!iframe) return;
      if (!isPreviewIframeVisible(iframe)) {
        // Descarrega o que não está à vista; recarrega quando aparecer.
        if (iframe.getAttribute('src')) iframe.removeAttribute('src');
        delete iframe.dataset.loadedUrl;
        return;
      }
      if (force || iframe.dataset.loadedUrl !== previewUrl) {
        iframe.dataset.loadedUrl = previewUrl;
        iframe.src = previewUrl;
      }
    });
  }

  // Palco da prévia: a coluna da direita assume o fundo da própria loja,
  // então o painel mostra o celular dentro do "mundo" de quem está editando.
  function stageLuminance(hex) {
    const m = String(hex || '').trim().match(/^#([0-9a-f]{6})$/i);
    if (!m) return -1;
    const n = parseInt(m[1], 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }

  // Cartão da loja ativa no topo do menu lateral (logo + título).
  // Para o admin, o <select> de lojas fica invisível por cima do cartão,
  // então clicar no cartão abre a lista de lojas.
  function buildSideStoreChip() {
    const logoArea = document.querySelector('#app-container .logo-area');
    if (!logoArea || document.getElementById('side-store')) return;
    const chip = document.createElement('div');
    chip.className = 'side-store';
    chip.id = 'side-store';
    chip.innerHTML = `
      <span class="side-store-avatar" id="side-store-avatar"></span>
      <span class="side-store-text">
        <strong id="side-store-title"></strong>
        <small id="side-store-id"></small>
      </span>
      <svg class="side-store-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="7 9 12 4 17 9"></polyline><polyline points="7 15 12 20 17 15"></polyline></svg>
      <svg class="side-store-ext" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
      <a class="side-store-open" id="side-store-open" href="#" target="_blank" rel="noopener" aria-label="Abrir minha página"></a>`;
    logoArea.parentNode.insertBefore(chip, logoArea.nextSibling);

    const select = document.getElementById('store-select');
    if (select) {
      select.setAttribute('aria-label', 'Trocar de loja');
      chip.appendChild(select);
    }
    const storeArea = document.getElementById('admin-selector-area');
    if (storeArea) chip.parentNode.insertBefore(storeArea, chip.nextSibling);

    // Celular: tocar no cartão abre a janela "Minha loja"
    chip.addEventListener('click', (ev) => {
      if (!window.matchMedia('(max-width: 1024px)').matches) return;
      ev.preventDefault();
      openStoreSheet();
    }, true);

    // Títulos dos grupos do menu
    const addLabel = (text, beforeEl) => {
      if (!beforeEl || !beforeEl.parentNode) return;
      const label = document.createElement('div');
      label.className = 'side-label';
      label.textContent = text;
      beforeEl.parentNode.insertBefore(label, beforeEl);
    };
    addLabel('Loja', chip);
    addLabel('Editor', document.getElementById('main-tabs-bar'));
    addLabel('Compartilhar', document.getElementById('header-copy-link-btn'));

    // Botão "Alterar senha" no cartão da conta, antes do sair
    const logoutBtn = document.querySelector('#app-container .btn-logout-icon');
    if (logoutBtn && !document.getElementById('btn-change-pwd')) {
      const pwdBtn = document.createElement('button');
      pwdBtn.type = 'button';
      pwdBtn.id = 'btn-change-pwd';
      pwdBtn.className = 'btn-change-pwd';
      pwdBtn.title = 'Alterar senha';
      pwdBtn.setAttribute('aria-label', 'Alterar senha');
      pwdBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"></path></svg>`;
      pwdBtn.addEventListener('click', openChangePasswordModal);
      logoutBtn.parentNode.insertBefore(pwdBtn, logoutBtn);

      // No celular o botão some para economizar espaço: tocar na inicial abre a mesma janela
      const avatarEl = document.querySelector('#app-container .user-avatar');
      if (avatarEl) {
        avatarEl.setAttribute('role', 'button');
        avatarEl.setAttribute('tabindex', '0');
        avatarEl.setAttribute('aria-label', 'Alterar senha');
        avatarEl.title = 'Alterar senha';
        avatarEl.style.cursor = 'pointer';
        avatarEl.addEventListener('click', openChangePasswordModal);
        avatarEl.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openChangePasswordModal(); } });
      }
    }

    // Conta: papel em cima, nome embaixo
    const userName = document.getElementById('welcome-badge');
    if (userName && !document.getElementById('user-role')) {
      const meta = document.createElement('span');
      meta.className = 'user-meta';
      const role = document.createElement('small');
      role.className = 'user-role';
      role.id = 'user-role';
      userName.parentNode.insertBefore(meta, userName);
      meta.appendChild(role);
      meta.appendChild(userName);
    }
  }

  function syncSideStoreChip(cfg) {
    const chip = document.getElementById('side-store');
    if (!chip) return;
    const title = (cfg && cfg.title) || activeStore || '';
    document.getElementById('side-store-title').textContent = title;
    document.getElementById('side-store-id').textContent = activeStore ? '/' + activeStore : '';
    const isAdmin = !!(currentUser && currentUser.role === 'admin');
    chip.classList.toggle('is-switchable', isAdmin);

    const openEl = document.getElementById('side-store-open');
    if (openEl && activeStore) {
      const domain = (localStorage.getItem('linksvi_domain') || window.location.origin).replace(/\/$/, '');
      const isLocal = /127\.0\.0\.1|localhost/.test(domain);
      const basePath = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/')) || '';
      openEl.href = isLocal ? `${window.location.origin}${basePath}/cliente.html?store=${activeStore}` : `${domain}/${activeStore}`;
    }

    const roleEl = document.getElementById('user-role');
    if (roleEl) roleEl.textContent = isAdmin ? 'Administrador' : 'Loja';
    const userAvatar = document.querySelector('#app-container .user-avatar');
    const nameEl = document.getElementById('welcome-badge');
    if (userAvatar && nameEl && nameEl.textContent.trim()) {
      userAvatar.textContent = nameEl.textContent.trim().charAt(0).toUpperCase();
    }

    const avatar = document.getElementById('side-store-avatar');
    const logo = cfg && cfg.logoUrl;
    if (avatar.dataset.src === (logo || '') && avatar.dataset.title === title) return;
    avatar.dataset.src = logo || '';
    avatar.dataset.title = title;
    avatar.innerHTML = '';
    const initial = document.createElement('span');
    initial.textContent = (title || '?').trim().charAt(0).toUpperCase();
    if (logo) {
      const img = document.createElement('img');
      img.alt = '';
      img.src = logo;
      img.onerror = () => { img.remove(); avatar.appendChild(initial); };
      avatar.appendChild(img);
    } else {
      avatar.appendChild(initial);
    }
  }

  function updateStage(cfg) {
    syncSideStoreChip(cfg);
    const app = document.getElementById('app-container');
    if (!app || !cfg) return;
    const bgType = cfg.bgType || 'solid';
    let bg = cfg.bgColor || '#ffffff';
    let isDark = stageLuminance(cfg.bgColor) > -1 && stageLuminance(cfg.bgColor) < 0.35;

    if (bgType === 'gradient' && cfg.bgGradient) {
      bg = cfg.bgGradient;
      isDark = stageLuminance(cfg.textColor) > 0.5;
    } else if (bgType === 'image' && cfg.bgImageUrl) {
      const safeUrl = cfg.bgImageUrl.replace(/["\\()]/g, '');
      bg = `linear-gradient(rgba(0,0,0,.45), rgba(0,0,0,.45)), url("${safeUrl}") center / cover no-repeat`;
      isDark = true;
    }

    app.style.setProperty('--stage-bg', bg);
    app.style.setProperty('--stage-accent', cfg.themeColor || '#5e17eb');
    app.classList.toggle('stage-dark', isDark);

    const titleEl = document.getElementById('stage-title');
    const urlEl = document.getElementById('stage-url');
    if (titleEl) titleEl.textContent = cfg.title || activeStore || '';
    if (urlEl) {
      const domain = (localStorage.getItem('linksvi_domain') || window.location.origin).replace(/\/$/, '');
      const pretty = `${domain.replace(/^https?:\/\//, '')}/${activeStore || ''}`;
      urlEl.textContent = pretty;
      urlEl.href = `${domain}/${activeStore || ''}`;
    }
  }

  function getTitleSizeControl() {
    const checked = document.querySelector('input[name="store-title-size"]:checked');
    return checked ? checked.value : 'large';
  }
  function setTitleSizeControl(value) {
    const el = document.getElementById(`title-size-${value}`) || document.getElementById('title-size-large');
    if (el) el.checked = true;
  }

  function sendConfigToPreview() {
    const desktopIframe = document.getElementById('live-preview-iframe');
    const mobileIframe = document.getElementById('mobile-preview-iframe');
    
    const currentConfig = {
      logoUrl: document.getElementById('store-logo-url').value.trim(),
      logoSize: document.getElementById('store-logo-size').value,
      titleSize: getTitleSizeControl(),
      themeColor: document.getElementById('store-theme-color').value,
      textColor: document.getElementById('store-text-color').value,
      bgColor: document.getElementById('store-bg-color').value,
      btnColor: document.getElementById('store-btn-color').value,
      btnTextColor: document.getElementById('store-btn-text-color').value,
      pillText: document.getElementById('store-pill-text').value.trim(),
      title: document.getElementById('store-title-text').value.trim(),
      description: document.getElementById('store-desc-text').value.trim(),
      ctaTitle: document.getElementById('store-cta-text').value.trim(),
      subText: document.getElementById('store-sub-text').value.trim(),
      bgType: activeBgTab,
      bgGradient: document.getElementById('store-bg-gradient').value.trim(),
      bgImageUrl: document.getElementById('store-bg-image-url').value.trim(),
      bgBlur: parseInt(document.getElementById('store-bg-blur').value) || 0,
      bgOverlay: parseFloat(document.getElementById('store-bg-overlay').value) || 0,
      bgSize: document.getElementById('store-bg-size').value,
      bgZoom: parseInt(document.getElementById('store-bg-zoom').value) || 100,
      bgPositionX: parseInt(document.getElementById('store-bg-position-x').value) || 50,
      bgPositionY: parseInt(document.getElementById('store-bg-position-y').value) || 50,
      bgRepeat: document.getElementById('store-bg-repeat').checked,
      bgParallax: document.getElementById('store-bg-parallax').checked,
      btnOpacity: parseInt(document.getElementById('store-btn-opacity').value) || 100,
      btnBorderRadius: document.getElementById('store-btn-radius').value,
      socialPosition: document.getElementById('store-social-position') ? document.getElementById('store-social-position').value : 'top',
      showLiveStatus: document.getElementById('store-show-live-status') ? document.getElementById('store-show-live-status').checked : true,
      scheduleData: (typeof getStoreScheduleFromBuilder === 'function') ? getStoreScheduleFromBuilder() : (storeConfig.scheduleData || null),
      socialLinks: {
        instagram: document.getElementById('social-instagram') ? document.getElementById('social-instagram').value.trim() : '',
        whatsapp: document.getElementById('social-whatsapp') ? document.getElementById('social-whatsapp').value.trim() : '',
        tiktok: document.getElementById('social-tiktok') ? document.getElementById('social-tiktok').value.trim() : '',
        youtube: document.getElementById('social-youtube') ? document.getElementById('social-youtube').value.trim() : '',
        facebook: document.getElementById('social-facebook') ? document.getElementById('social-facebook').value.trim() : '',
        threads: document.getElementById('social-threads') ? document.getElementById('social-threads').value.trim() : ''
      },
      links: storeConfig.links || []
    };

    updateStage(currentConfig);

    if (desktopIframe && desktopIframe.contentWindow) {
      desktopIframe.contentWindow.postMessage({
        type: 'updateConfig',
        config: currentConfig
      }, '*');
    }
    if (mobileIframe && mobileIframe.contentWindow) {
      mobileIframe.contentWindow.postMessage({
        type: 'updateConfig',
        config: currentConfig
      }, '*');
    }

    // Live sync feedback pulse on device mockup frame
    const smartphone = document.querySelector('.device-smartphone');
    if (smartphone && typeof gsap !== 'undefined') {
      gsap.killTweensOf(smartphone);
      gsap.fromTo(smartphone,
        { boxShadow: '0 0 0 3.5px rgba(94, 23, 235, 0.45), 0 20px 32px rgba(94, 23, 235, 0.16)' },
        { boxShadow: '0 20px 25px -5px rgba(15, 23, 42, 0.08), 0 10px 10px -5px rgba(15, 23, 42, 0.04)', duration: 0.65, ease: 'power2.out' }
      );
    }
  }

  function openMobilePreviewModal() {
    openModalWithGsap('mobile-preview-backdrop');
    updatePreviewIframe();
    scaleDevicePreviewIframes();
    setTimeout(scaleDevicePreviewIframes, 150);
    setTimeout(scaleDevicePreviewIframes, 350);
  }

  function closeMobilePreviewModal() {
    closeModalWithGsap('mobile-preview-backdrop', () => updatePreviewIframe(false));
  }

  // ACCESS METRICS & ANALYTICS
  const REFRESH_STATS_ICON = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>';

  async function refreshAnalyticsFromServer() {
    if (!activeStore || !supabaseClient) return;
    const btn = document.querySelector('#analytics-card .btn-secondary');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="animation: spin 0.8s linear infinite;"><path d="M21 12a9 9 0 1 1-9-9"></path></svg>';
    }

    try {
      const { data, error } = await supabaseClient
        .from("stores")
        .select("config")
        .eq("id", activeStore)
        .single();

      if (error) throw error;
      if (data && data.config) {
        let parsed = data.config;
        if (typeof parsed === 'string') {
          parsed = JSON.parse(parsed);
        }
        storeConfig.stats = parsed.stats || { views: 0, clicks: {} };
        loadAnalyticsData();
        showToast("Estatísticas atualizadas!");
      }
    } catch (e) {
      console.error("Erro ao atualizar métricas:", e);
      showToast("Erro ao carregar dados do banco.", "error");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = REFRESH_STATS_ICON;
      }
    }
  }

  function onStatsFilterChange() {
    const filterSelect = document.getElementById('stats-filter-select');
    const customDatesDiv = document.getElementById('stats-custom-dates');
    if (!filterSelect || !customDatesDiv) return;

    if (filterSelect.value === 'custom') {
      customDatesDiv.style.display = 'flex';
      
      const today = new Date();
      const offset = today.getTimezoneOffset();
      const localToday = new Date(today.getTime() - (offset * 60 * 1000));
      const todayStr = localToday.toISOString().split('T')[0];
      const startOfMonthStr = todayStr.substring(0, 8) + '01';
      
      document.getElementById('stats-start-date').value = startOfMonthStr;
      document.getElementById('stats-end-date').value = todayStr;
    } else {
      customDatesDiv.style.display = 'none';
    }
    renderFilteredStats();
  }

  // Helper para identificar fontes de tráfego de teste/desenvolvimento
  function isTestSource(sourceKey) {
    if (!sourceKey) return true;
    const s = String(sourceKey).toLowerCase().trim();
    return s === '127.0.0.1' || 
           s === 'localhost' || 
           s === '::1' || 
           s.startsWith('192.168.') || 
           s.startsWith('10.') || 
           s.startsWith('172.16.') || 
           s.includes('preview') || 
           s.includes('test') || 
           s.endsWith('.local');
  }

  // Devolve as estatísticas limpas de um dia, subtraindo visualizações de teste
  function getCleanDayStats(dayData) {
    if (!dayData) return { views: 0, clicks: {}, sources: {} };
    const rawViews = parseInt(dayData.views) || 0;
    const sources = dayData.sources || {};
    let testViews = 0;
    const cleanSources = {};
    Object.keys(sources).forEach(src => {
      const count = parseInt(sources[src]) || 0;
      if (isTestSource(src)) {
        testViews += count;
      } else {
        cleanSources[src] = count;
      }
    });
    const cleanViews = Math.max(0, rawViews - testViews);
    return {
      views: cleanViews,
      clicks: dayData.clicks || {},
      sources: cleanSources
    };
  }

  function renderFilteredStats() {
    if (!storeConfig) return;
    
    const filterSelectEl = document.getElementById('stats-filter-select');
    const filterSelect = filterSelectEl ? filterSelectEl.value : 'all';
    const stats = storeConfig.stats || { views: 0, clicks: {} };
    const daily = stats.daily || {};
    
    let startDateStr = null;
    let endDateStr = null;
    
    const today = new Date();
    const offset = today.getTimezoneOffset();
    const localToday = new Date(today.getTime() - (offset * 60 * 1000));
    const todayStr = localToday.toISOString().split('T')[0];

    if (filterSelect === 'today') {
      startDateStr = todayStr;
      endDateStr = todayStr;
    } else if (filterSelect === '7days') {
      const start = new Date(today.getTime() - 6 * 24 * 60 * 60 * 1000);
      const localStart = new Date(start.getTime() - (offset * 60 * 1000));
      startDateStr = localStart.toISOString().split('T')[0];
      endDateStr = todayStr;
    } else if (filterSelect === 'month') {
      startDateStr = todayStr.substring(0, 8) + '01';
      endDateStr = todayStr;
    } else if (filterSelect === 'custom') {
      startDateStr = document.getElementById('stats-start-date').value;
      endDateStr = document.getElementById('stats-end-date').value;
    }
    
    let filteredViews = 0;
    let filteredClicks = {};
    let filteredSources = {};

    if (filterSelect === 'all') {
      let totalTestViews = 0;
      filteredSources = {};
      Object.entries(stats.sources || {}).forEach(([src, count]) => {
        const c = parseInt(count) || 0;
        if (isTestSource(src)) {
          totalTestViews += c;
        } else {
          filteredSources[src] = c;
        }
      });
      filteredViews = Math.max(0, (parseInt(stats.views) || 0) - totalTestViews);
      filteredClicks = Object.assign({}, stats.clicks || {});
    } else {
      Object.keys(daily).forEach(dateKey => {
        if ((!startDateStr || dateKey >= startDateStr) && (!endDateStr || dateKey <= endDateStr)) {
          const dayData = daily[dateKey];
          const clean = getCleanDayStats(dayData);
          filteredViews += clean.views;
          
          const dayClicks = clean.clicks;
          Object.keys(dayClicks).forEach(linkIdx => {
            filteredClicks[linkIdx] = (filteredClicks[linkIdx] || 0) + (parseInt(dayClicks[linkIdx]) || 0);
          });

          const daySources = clean.sources;
          Object.keys(daySources).forEach(src => {
            filteredSources[src] = (filteredSources[src] || 0) + (parseInt(daySources[src]) || 0);
          });
        }
      });
    }

    let totalClicks = 0;
    Object.values(filteredClicks).forEach(val => {
      totalClicks += parseInt(val) || 0;
    });

    const ctr = filteredViews > 0 ? ((totalClicks / filteredViews) * 100).toFixed(1) : '0.0';

    const prevViewsText = document.getElementById('stats-views').textContent || '0';
    const prevViews = parseInt(prevViewsText.replace(/\D/g, '')) || 0;

    const prevClicksText = document.getElementById('stats-clicks').textContent || '0';
    const prevClicks = parseInt(prevClicksText.replace(/\D/g, '')) || 0;

    const prevCtrText = document.getElementById('stats-ctr').textContent || '0.0%';
    const prevCtr = parseFloat(prevCtrText.replace('%', '').replace(',', '.')) || 0.0;

    animateValue('stats-views', prevViews, filteredViews, 500, false);
    animateValue('stats-clicks', prevClicks, totalClicks, 500, false);
    animateValue('stats-ctr', prevCtr, parseFloat(ctr), 500, true);

    const listContainer = document.getElementById('stats-links-breakdown');
    if (listContainer) {
      listContainer.innerHTML = "";

      const links = storeConfig.links || [];
      if (links.length === 0) {
        listContainer.innerHTML = `<div style="text-align: center; font-size: 11px; color: var(--text-muted); padding: 8px;">Nenhum link configurado para rastrear.</div>`;
      } else {
        // Identificar o Link Campeão do período filtrado
        let maxClicks = 0;
        let bestLinkIndex = -1;
        links.forEach((link, idx) => {
          const cliq = getLinkClicks(filteredClicks, link, idx);
          if (cliq > maxClicks) {
            maxClicks = cliq;
            bestLinkIndex = idx;
          }
        });

        links.forEach((link, index) => {
          const linkClicks = getLinkClicks(filteredClicks, link, index);
          const linkCtr = filteredViews > 0 ? ((linkClicks / filteredViews) * 100).toFixed(1) : '0.0';
          const isBest = index === bestLinkIndex && maxClicks > 0;
          
          const item = document.createElement('div');
          item.className = 'analytics-link-item';
          if (isBest) item.classList.add('is-best');
          
          item.innerHTML = `
            <div style="display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1;">
              <span style="flex-shrink: 0; display: inline-flex; color: ${isBest ? 'var(--gold-deep)' : 'inherit'};">
                ${isBest ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>' : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>'}
              </span>
              <span style="font-weight: ${isBest ? '700' : '600'}; color: var(--text-main); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(link.label)}</span>
              ${isBest ? '<span style="font-size: 8.5px; font-weight: 800; background-color: var(--gold-deep); color: #fff; padding: 2px 5px; border-radius: 20px; text-transform: none; margin-left: 6px; line-height: 1; letter-spacing: 0;">Campeão</span>' : ''}
            </div>
            <div style="display: flex; gap: 12px; align-items: center; flex-shrink: 0; font-weight: 700;">
              <span style="color: var(--text-main);">${linkClicks} <span style="font-size: 9px; font-weight: 500; color: var(--text-muted);">cliq.</span></span>
              <span style="color: ${isBest ? 'var(--gold-deep)' : 'var(--brand-purple)'}; font-size: 11.5px;">${linkCtr}%</span>
            </div>
          `;
          listContainer.appendChild(item);
        });
      }
    }

    renderTrafficSources(filteredSources);
  }

  function renderTrafficSources(sources) {
    const card = document.getElementById('traffic-sources-card');
    const container = document.getElementById('traffic-sources-bars');
    const empty = document.getElementById('traffic-sources-empty');
    if (!card || !container || !empty) return;

    if (!activeStore) {
      card.style.display = 'none';
      return;
    }
    card.style.display = 'block';

    // Exclui completamente fontes de teste (127.0.0.1, localhost, preview, etc.)
    const entries = Object.entries(sources || {}).filter(([src, count]) => count > 0 && !isTestSource(src));
    entries.sort((a, b) => b[1] - a[1]);

    container.innerHTML = '';
    if (entries.length === 0) {
      container.style.display = 'none';
      empty.style.display = 'block';
      return;
    }

    container.style.display = 'flex';
    empty.style.display = 'none';

    const maxVal = entries[0][1];
    const totalViews = entries.reduce((acc, curr) => acc + curr[1], 0);

    const sourceIcons = {
      instagram: 'Instagram',
      tiktok: 'TikTok',
      whatsapp: 'WhatsApp',
      facebook: 'Facebook',
      google: 'Google',
      twitter: 'Twitter / X',
      threads: 'Threads',
      direto: 'Acesso Direto / Bio',
      youtube: 'YouTube',
      linkedin: 'LinkedIn',
      pinterest: 'Pinterest',
      kwai: 'Kwai'
    };

    entries.slice(0, 8).forEach(([src, count]) => {
      const label = sourceIcons[src.toLowerCase()] || src;
      const pct = maxVal > 0 ? Math.round((count / maxVal) * 100) : 0;
      const sharePct = totalViews > 0 ? ((count / totalViews) * 100).toFixed(1) : '0.0';

      const row = document.createElement('div');
      row.style.cssText = 'display: flex; align-items: center; gap: 10px; font-size: 11px;';
      row.innerHTML = `
        <span style="width: 120px; flex-shrink: 0; font-weight: 600; color: var(--text-main); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${label}</span>
        <div style="flex: 1; background-color: var(--bg-light); border-radius: 4px; height: 16px; overflow: hidden; border: 1px solid var(--border-color);">
          <div class="traffic-bar-fill" style="width: ${pct}%; height: 100%; border-radius: 3px; background: var(--brand-purple); transform-origin: left;"></div>
        </div>
        <span style="width: 65px; flex-shrink: 0; text-align: right; font-weight: 700; color: var(--text-main);">${count} <span style="font-size: 9.5px; font-weight: 500; color: var(--text-muted);">(${sharePct}%)</span></span>
      `;
      container.appendChild(row);
    });

    if (typeof gsap !== 'undefined') {
      const bars = container.querySelectorAll('.traffic-bar-fill');
      gsap.fromTo(bars,
        { scaleX: 0 },
        { scaleX: 1, duration: 0.6, stagger: 0.05, ease: 'power3.out', transformOrigin: 'left' }
      );
    }
  }

  function animateValue(id, start, end, duration = 600, isCtr = false) {
    const obj = document.getElementById(id);
    if (!obj) return;
    
    const startNum = parseFloat(start) || 0;
    const endNum = parseFloat(end) || 0;
    
    if (startNum === endNum) {
      obj.textContent = isCtr ? `${endNum.toFixed(1)}%` : endNum.toLocaleString();
      return;
    }

    if (typeof gsap !== 'undefined') {
      const tracker = { val: startNum };
      gsap.to(tracker, {
        val: endNum,
        duration: duration / 1000,
        ease: 'power2.out',
        onUpdate: () => {
          if (isCtr) {
            obj.textContent = `${tracker.val.toFixed(1)}%`;
          } else {
            obj.textContent = Math.floor(tracker.val).toLocaleString();
          }
        },
        onComplete: () => {
          obj.textContent = isCtr ? `${endNum.toFixed(1)}%` : endNum.toLocaleString();
        }
      });
    } else {
      obj.textContent = isCtr ? `${endNum.toFixed(1)}%` : endNum.toLocaleString();
    }
  }

  async function loadAnalyticsData() {
    if (!storeConfig) return;

    const statsCard = document.getElementById('analytics-card');
    if (!statsCard) return;

    if (!activeStore) {
      statsCard.style.display = 'none';
      return;
    }
    statsCard.style.display = 'block';

    try {
      // Busca estatísticas da nova tabela store_daily_stats (concorrência e escalabilidade)
      // Lê pela função get_store_daily_stats (security definer): a leitura
      // direta da tabela voltava vazia por causa das regras de RLS do banco.
      // Se a função ainda não existir, cai na leitura direta como antes.
      let { data: dailyRows, error: statsErr } = await supabaseClient
        .rpc('get_store_daily_stats', { p_store_id: activeStore, p_limit: 400 });
      if (statsErr) {
        console.warn('Métricas: função get_store_daily_stats indisponível, lendo a tabela:', statsErr);
        ({ data: dailyRows, error: statsErr } = await supabaseClient
          .from('store_daily_stats')
          .select('date, views, clicks, sources')
          .eq('store_id', activeStore)
          .order('date', { ascending: false })
          .limit(400));
      }

      if (statsErr) {
        console.warn('Métricas: falha ao ler store_daily_stats:', statsErr);
        showToast('Não foi possível ler as estatísticas: ' + (statsErr.message || 'erro desconhecido'), 'error');
      }
      if (!statsErr && dailyRows && dailyRows.length > 0) {
        let totalViews = 0;
        const totalClicks = {};
        const totalSources = {};
        const dailyMap = {};

        dailyRows.forEach(row => {
          const dateStr = String(row.date);
          const rowViews = Number(row.views) || 0;
          totalViews += rowViews;

          const rowClicks = (typeof row.clicks === 'object' && row.clicks !== null) ? row.clicks : {};
          Object.keys(rowClicks).forEach(k => {
            totalClicks[k] = (totalClicks[k] || 0) + (Number(rowClicks[k]) || 0);
          });

          const rowSources = (typeof row.sources === 'object' && row.sources !== null) ? row.sources : {};
          Object.keys(rowSources).forEach(k => {
            totalSources[k] = (totalSources[k] || 0) + (Number(rowSources[k]) || 0);
          });

          dailyMap[dateStr] = {
            views: rowViews,
            clicks: rowClicks,
            sources: rowSources
          };
        });

        storeConfig.stats = {
          views: totalViews,
          clicks: totalClicks,
          sources: totalSources,
          daily: dailyMap
        };
      }
    } catch (e) {
      console.warn("Métricas: usando fallback legado do config:", e);
    }

    renderFilteredStats();
    renderMonthlyClicksChart();
    renderMonthOverMonthDelta();
    renderWeekdayChart();

    // Atualiza os badges de CTR e cliques nos cards da lista de links
    if (document.getElementById('tab-panel-links') && document.getElementById('links-container')) {
      renderLinksList();
    }

    if (typeof gsap !== 'undefined') {
      const kpis = statsCard.querySelectorAll('.stats-kpi-card');
      if (kpis.length) {
        gsap.fromTo(kpis,
          { opacity: 0, y: 10, scale: 0.97 },
          { opacity: 1, y: 0, scale: 1, duration: 0.35, stagger: 0.06, ease: 'back.out(1.4)', clearProps: 'transform' }
        );
      }
    }
  }

  // MONTH-OVER-MONTH DELTA (next to the Visualizações / Cliques Totais cards)
  function renderMonthOverMonthDelta() {
    const viewsDeltaEl = document.getElementById('stats-views-delta');
    const clicksDeltaEl = document.getElementById('stats-clicks-delta');
    if (!viewsDeltaEl || !clicksDeltaEl || !storeConfig) return;

    const daily = (storeConfig.stats && storeConfig.stats.daily) || {};

    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonthKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

    let currentViews = 0, currentClicks = 0, prevViews = 0, prevClicks = 0;
    Object.keys(daily).forEach((dateKey) => {
      const month = dateKey.slice(0, 7);
      if (month !== currentMonthKey && month !== prevMonthKey) return;
      const day = daily[dateKey] || {};
      const clean = getCleanDayStats(day);
      const dayClicksTotal = Object.values(clean.clicks || {}).reduce((sum, v) => sum + (parseInt(v) || 0), 0);
      if (month === currentMonthKey) {
        currentViews += clean.views;
        currentClicks += dayClicksTotal;
      } else {
        prevViews += clean.views;
        prevClicks += dayClicksTotal;
      }
    });

    renderDeltaBadge(viewsDeltaEl, currentViews, prevViews);
    renderDeltaBadge(clicksDeltaEl, currentClicks, prevClicks);
  }

  function renderDeltaBadge(el, current, previous) {
    if (previous === 0 && current === 0) {
      el.textContent = '';
      return;
    }
    if (previous === 0) {
      el.textContent = 'Novo esse mês';
      el.style.color = 'var(--success)';
      return;
    }
    const pct = ((current - previous) / previous) * 100;
    const rounded = Math.round(Math.abs(pct));
    if (pct > 0.5) {
      el.textContent = `↑ ${rounded}% vs mês passado`;
      el.style.color = 'var(--success)';
    } else if (pct < -0.5) {
      el.textContent = `↓ ${rounded}% vs mês passado`;
      el.style.color = 'var(--danger)';
    } else {
      el.textContent = '— igual ao mês passado';
      el.style.color = 'var(--text-muted)';
    }
  }

  // WEEKDAY CLICK PATTERN
  const WEEKDAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

  function renderWeekdayChart() {
    const card = document.getElementById('weekday-chart-card');
    const barsContainer = document.getElementById('weekday-chart-bars');
    const emptyState = document.getElementById('weekday-chart-empty');
    if (!card || !barsContainer || !emptyState || !storeConfig) return;

    if (!activeStore) {
      card.style.display = 'none';
      return;
    }
    card.style.display = 'block';

    const daily = (storeConfig.stats && storeConfig.stats.daily) || {};
    const totals = [0, 0, 0, 0, 0, 0, 0]; // index 0 = Mon ... 6 = Sun
    let grandTotal = 0;

    Object.keys(daily).forEach((dateKey) => {
      const dayClicks = (daily[dateKey] && daily[dateKey].clicks) || {};
      const dayTotal = Object.values(dayClicks).reduce((sum, v) => sum + (parseInt(v) || 0), 0);
      if (dayTotal === 0) return;
      const jsDay = new Date(dateKey + 'T00:00:00').getDay(); // 0=Sun..6=Sat
      const idx = jsDay === 0 ? 6 : jsDay - 1; // shift to Monday-first
      totals[idx] += dayTotal;
      grandTotal += dayTotal;
    });

    barsContainer.innerHTML = '';

    if (grandTotal === 0) {
      barsContainer.style.display = 'none';
      emptyState.style.display = 'block';
      return;
    }
    barsContainer.style.display = 'flex';
    emptyState.style.display = 'none';

    const maxVal = Math.max(...totals);

    WEEKDAY_LABELS.forEach((label, idx) => {
      const value = totals[idx];
      const isBest = value === maxVal && value > 0;
      const pct = maxVal > 0 ? (value / maxVal) * 100 : 0;

      const row = document.createElement('div');
      row.style.cssText = 'display: flex; align-items: center; gap: 10px;';
      row.innerHTML = `
        <span style="width: 30px; flex-shrink: 0; font-size: 11px; font-weight: ${isBest ? '800' : '600'}; color: ${isBest ? 'var(--brand-purple)' : 'var(--text-muted)'};">${label}</span>
        <div style="flex: 1; background-color: var(--bg-light); border-radius: 4px; height: 16px; overflow: hidden;">
          <div class="weekday-bar-fill" data-scale="${pct / 100}" style="width: 100%; height: 100%; border-radius: 4px; background-color: ${isBest ? 'var(--brand-purple)' : '#e4e4e7'}; transform-origin: left; transform: scaleX(0);"></div>
        </div>
        <span style="width: 34px; flex-shrink: 0; text-align: right; font-size: 11px; font-weight: 700; color: ${isBest ? 'var(--brand-purple)' : 'var(--text-main)'};">${value}</span>
      `;
      barsContainer.appendChild(row);
    });

    if (typeof gsap !== 'undefined') {
      const weekdayBars = barsContainer.querySelectorAll('.weekday-bar-fill');
      gsap.fromTo(weekdayBars,
        { scaleX: 0 },
        { scaleX: (i, el) => parseFloat(el.getAttribute('data-scale')) || 0, duration: 0.55, stagger: 0.04, ease: 'power3.out', transformOrigin: 'left' }
      );
    }
  }

  function exportStatsToCSV() {
    if (!activeStore || !storeConfig || !storeConfig.stats) {
      showToast("Nenhum dado disponível para exportar.", "warning");
      return;
    }
    
    const daily = storeConfig.stats.daily || {};
    const links = storeConfig.links || [];
    
    // Configura o cabeçalho com UTF-8 BOM para garantir caracteres especiais no Excel
    let csvContent = "\uFEFFData,Visualizações";
    links.forEach((link, idx) => {
      const label = (link.label || `Link ${idx + 1}`).replace(/"/g, '""');
      csvContent += `,"Cliques - ${label}"`;
    });
    csvContent += "\r\n";
    
    const dates = Object.keys(daily).sort();
    if (dates.length === 0) {
      showToast("Sem dados históricos para exportar.", "warning");
      return;
    }
    
    dates.forEach(date => {
      const dayData = daily[date];
      const clean = getCleanDayStats(dayData);
      const views = clean.views || 0;
      let row = `${date},${views}`;
      
      links.forEach((lnk, idx) => {
        const clicks = getLinkClicks(clean.clicks, lnk, idx);
        row += `,${clicks}`;
      });
      csvContent += row + "\r\n";
    });
    
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `estatisticas_${activeStore}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Estatísticas exportadas com sucesso!");
  }

  // MONTHLY PER-LINK CLICK TREND
  let monthlyChartInstance = null;
  const CHART_JS_SRC = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js';
  const MONTHLY_CHART_COLORS = ['#5e17eb', '#0066ff', '#10b981', '#f59e0b', '#3b82f6', '#ef4444', '#ec4899', '#14b8a6', '#f97316'];
  const MONTHLY_CHART_MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

  // Builds a month-by-month click trend per link, aggregated client-side
  // from the daily click counts already saved in storeConfig.stats.daily
  // (config.stats.daily['YYYY-MM-DD'].clicks[linkIndex]) — no extra queries.
  function renderMonthlyClicksChart() {
    const card = document.getElementById('monthly-chart-card');
    const emptyState = document.getElementById('monthly-chart-empty');
    const canvas = document.getElementById('monthly-clicks-chart');
    if (!card || !canvas || !emptyState || !storeConfig) return;

    if (!activeStore) {
      card.style.display = 'none';
      return;
    }
    // Chart.js só é baixado quando o gráfico for desenhado (aba Estatísticas)
    if (typeof Chart === 'undefined') {
      // Aba fechada: não baixa nada agora; switchMainTab('stats') redesenha.
      const statsPanel = document.getElementById('tab-panel-stats');
      if (statsPanel && statsPanel.classList.contains('tab-panel-hidden')) return;
      loadScriptOnce(CHART_JS_SRC)
        .then(() => { if (typeof Chart !== 'undefined') renderMonthlyClicksChart(); })
        .catch((e) => { console.error(e); card.style.display = 'none'; });
      return;
    }
    card.style.display = 'block';

    const links = storeConfig.links || [];
    const daily = (storeConfig.stats && storeConfig.stats.daily) || {};

    // { 'YYYY-MM': { [linkIndex]: totalClicksThatMonth } }
    const monthTotals = {};
    Object.keys(daily).forEach((dateKey) => {
      const month = dateKey.slice(0, 7);
      const dayClicks = (daily[dateKey] && daily[dateKey].clicks) || {};
      if (!Object.keys(dayClicks).length) return;
      monthTotals[month] = monthTotals[month] || {};
      Object.keys(dayClicks).forEach((linkIdx) => {
        monthTotals[month][linkIdx] = (monthTotals[month][linkIdx] || 0) + (parseInt(dayClicks[linkIdx]) || 0);
      });
    });

    let months = Object.keys(monthTotals).sort();
    if (months.length > 12) months = months.slice(-12); // keep the chart readable — last 12 months with data

    if (links.length === 0 || months.length === 0) {
      canvas.style.display = 'none';
      canvas.parentElement.style.display = 'none'; // sem dados: não reserva os 260px do gráfico
      emptyState.style.display = 'block';
      if (monthlyChartInstance) {
        monthlyChartInstance.destroy();
        monthlyChartInstance = null;
      }
      return;
    }
    canvas.style.display = 'block';
    canvas.parentElement.style.display = '';
    emptyState.style.display = 'none';

    const monthLabels = months.map((m) => {
      const [year, mo] = m.split('-');
      return `${MONTHLY_CHART_MONTH_NAMES[parseInt(mo, 10) - 1]}/${year.slice(2)}`;
    });

    const datasets = links.map((link, index) => {
      const color = MONTHLY_CHART_COLORS[index % MONTHLY_CHART_COLORS.length];
      return {
        label: link.label || `Link ${index + 1}`,
        data: months.map((m) => getLinkClicks(monthTotals[m], link, index)),
        borderColor: color,
        backgroundColor: color,
        pointBackgroundColor: '#ffffff',
        pointBorderColor: color,
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
        borderWidth: 2.5,
        tension: 0.35,
        fill: false,
      };
    });

    if (monthlyChartInstance) {
      monthlyChartInstance.destroy();
    }

    monthlyChartInstance = new Chart(canvas.getContext('2d'), {
      type: 'line',
      data: { labels: monthLabels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0, color: '#64748b', font: { size: 10.5 } },
            grid: { color: '#e2e8f0' },
          },
          x: {
            ticks: { color: '#64748b', font: { size: 10.5 } },
            grid: { display: false },
          },
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: '#0f172a', font: { size: 11, weight: '600' }, usePointStyle: true, pointStyle: 'circle', padding: 14 },
          },
          tooltip: {
            backgroundColor: '#0f172a',
            padding: 10,
            titleFont: { size: 12, weight: '700' },
            bodyFont: { size: 11.5 },
          },
        },
      },
    });
  }

  // AUTOSAVE LOGIC
  let autosaveTimeout = null;

  function updateSaveStatus(status) {
    const dot = document.getElementById('save-status-dot');
    const text = document.getElementById('save-status-text');
    const container = document.getElementById('save-status');
    if (!dot || !text) return;
    
    if (status === 'saving') {
      dot.style.backgroundColor = '#eab308'; // Yellow
      text.textContent = 'Salvando...';
      if (typeof gsap !== 'undefined') {
        gsap.killTweensOf(dot);
        gsap.to(dot, { scale: 1.35, duration: 0.45, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      }
    } else if (status === 'saved') {
      if (typeof gsap !== 'undefined') {
        gsap.killTweensOf(dot);
        gsap.fromTo(dot, { scale: 0.6 }, { scale: 1, duration: 0.4, ease: 'back.out(2.5)' });
        if (container) {
          gsap.fromTo(container, { opacity: 0.8 }, { opacity: 1, duration: 0.3 });
        }
      }
      dot.style.backgroundColor = 'var(--success)'; // Green
      text.textContent = 'Salvo';
    } else if (status === 'error') {
      if (typeof gsap !== 'undefined') {
        gsap.killTweensOf(dot);
        gsap.set(dot, { scale: 1 });
        if (container) {
          gsap.fromTo(container, { x: -3 }, { x: 3, duration: 0.08, repeat: 3, yoyo: true, ease: 'power1.inOut', onComplete: () => gsap.set(container, { x: 0 }) });
        }
      }
      dot.style.backgroundColor = 'var(--danger)'; // Red
      text.textContent = 'Erro ao salvar';
    }
  }

  function triggerAutosave(instant = false) {
    if (!activeStore || isSwitchingStore) return;
    updateSaveStatus('saving');
    checkThemeContrast();
    sendConfigToPreview(); // Live update preview iframe
    
    if (autosaveTimeout) {
      clearTimeout(autosaveTimeout);
    }
    
    if (instant) {
      saveAllToSupabase();
    } else {
      autosaveTimeout = setTimeout(saveAllToSupabase, 800); // 800ms debounce
    }
  }

  async function saveAllToSupabase() {
    if (!activeStore) return;

    storeConfig.logoUrl = document.getElementById('store-logo-url').value.trim();
    storeConfig.logoSize = document.getElementById('store-logo-size').value;
    storeConfig.titleSize = getTitleSizeControl();
    storeConfig.themeColor = document.getElementById('store-theme-color').value;
    storeConfig.textColor = document.getElementById('store-text-color').value;
    storeConfig.bgColor = document.getElementById('store-bg-color').value;
    storeConfig.btnColor = document.getElementById('store-btn-color').value;
    storeConfig.btnTextColor = document.getElementById('store-btn-text-color').value;
    storeConfig.btnBorderRadius = document.getElementById('store-btn-radius').value;
    storeConfig.pillText = document.getElementById('store-pill-text').value.trim();
    storeConfig.title = document.getElementById('store-title-text').value.trim();
    storeConfig.description = document.getElementById('store-desc-text').value.trim();
    storeConfig.ctaTitle = document.getElementById('store-cta-text').value.trim();
    storeConfig.subText = document.getElementById('store-sub-text').value.trim();

    // Background customizer options
    storeConfig.bgType = activeBgTab;
    storeConfig.bgGradient = document.getElementById('store-bg-gradient').value.trim();
    storeConfig.bgImageUrl = document.getElementById('store-bg-image-url').value.trim();
    storeConfig.bgBlur = parseInt(document.getElementById('store-bg-blur').value) || 0;
    storeConfig.bgOverlay = parseFloat(document.getElementById('store-bg-overlay').value) || 0;
    storeConfig.bgSize = document.getElementById('store-bg-size').value;
    storeConfig.bgZoom = parseInt(document.getElementById('store-bg-zoom').value) || 100;
    storeConfig.bgPositionX = parseInt(document.getElementById('store-bg-position-x').value) || 50;
    storeConfig.bgPositionY = parseInt(document.getElementById('store-bg-position-y').value) || 50;
    storeConfig.bgRepeat = document.getElementById('store-bg-repeat').checked;
    storeConfig.bgParallax = document.getElementById('store-bg-parallax').checked;
    storeConfig.btnOpacity = parseInt(document.getElementById('store-btn-opacity').value) || 100;
    storeConfig.socialPosition = document.getElementById('store-social-position') ? document.getElementById('store-social-position').value : 'top';
    storeConfig.showLiveStatus = document.getElementById('store-show-live-status') ? document.getElementById('store-show-live-status').checked : true;
    storeConfig.scheduleData = (typeof getStoreScheduleFromBuilder === 'function') ? getStoreScheduleFromBuilder() : (storeConfig.scheduleData || null);
    storeConfig.tracking = getTrackingFromInputs();
    storeConfig.socialLinks = {
      instagram: document.getElementById('social-instagram') ? document.getElementById('social-instagram').value.trim() : '',
      whatsapp: document.getElementById('social-whatsapp') ? document.getElementById('social-whatsapp').value.trim() : '',
      tiktok: document.getElementById('social-tiktok') ? document.getElementById('social-tiktok').value.trim() : '',
      youtube: document.getElementById('social-youtube') ? document.getElementById('social-youtube').value.trim() : '',
      facebook: document.getElementById('social-facebook') ? document.getElementById('social-facebook').value.trim() : '',
      threads: document.getElementById('social-threads') ? document.getElementById('social-threads').value.trim() : ''
    };

    const pwd = await ensureCurrentPassword("Confirmar Identidade", "Sua sessão foi restaurada. Digite sua senha para continuar salvando:");
    if (!pwd) {
      updateSaveStatus('error');
      return;
    }

    try {
      const { data, error } = await supabaseClient
        .rpc('update_store_config', { p_store_id: activeStore, p_password: pwd, p_new_config: storeConfig });

      if (error) throw error;
      if (!data) {
        // Cached password no longer matches (e.g. an admin changed it elsewhere) — drop it so the next save re-prompts.
        currentUserPasswordCache = null;
        updateSaveStatus('error');
        showToast("Senha inválida — não foi possível salvar. Tente novamente.", "error");
        return;
      }
      updateSaveStatus('saved');
      loadAnalyticsData();
    } catch(e) {
      console.error(e);
      updateSaveStatus('error');
    }
  }

  // ADMIN: Manage Stores panel modal
  async function openAdminManageModal() {
    toggleLoader(true);
    try {
      const { data, error } = await supabaseClient
        .from("stores")
        .select("id, title:config->>title, logoUrl:config->>logoUrl")
        .order("id", { ascending: true });

      if (error) throw error;
      allStoresList = data || [];
      renderAdminStoresTable();
      openModalWithGsap('admin-manage-backdrop');
    } catch(e) {
      console.error(e);
      showToast("Erro ao listar usuários.", "error");
    } finally {
      toggleLoader(false);
    }
  }

  function closeAdminManageModal() {
    closeModalWithGsap('admin-manage-backdrop');
  }

  // Built with DOM APIs (not innerHTML string interpolation) on purpose: a store id
  // comes from user input, so it must never be concatenated into HTML/inline-JS —
  // that would allow a malicious store id to run script in the admin's session.
  function renderAdminStoresTable() {
    const listBody = document.getElementById('admin-stores-list');
    listBody.innerHTML = "";

    allStoresList.forEach(store => {
      const row = document.createElement('tr');
      const isSuper = store.id === 'contato@linksvi.com.br' || store.id === 'contato@linkvi.com.br';

      const idCell = document.createElement('td');
      idCell.style.cssText = "color: var(--text-main); padding-top: 12px; padding-bottom: 12px;";
      if (isSuper) {
        const badge = document.createElement('span');
        badge.style.cssText = "font-size: 13px; padding: 5px 10px; background-color: rgba(124, 58, 237, 0.1); color: var(--brand-purple); border-radius: 999px; font-weight: 700; display: inline-block;";
        badge.textContent = "Admin";
        idCell.appendChild(badge);
      } else {
        const title = (store.title && String(store.title).trim()) || '';
        const nameDiv = document.createElement('div');
        nameDiv.style.cssText = "font-size: 15.5px; font-weight: 700; letter-spacing: -0.015em; line-height: 1.25; word-break: break-word;";
        nameDiv.textContent = title || store.id;
        idCell.appendChild(nameDiv);
        if (title) {
          const idDiv = document.createElement('div');
          idDiv.style.cssText = "font-size: 12.5px; color: var(--text-muted); margin-top: 2px; word-break: break-all;";
          idDiv.textContent = '/' + store.id;
          idCell.appendChild(idDiv);
        }
      }

      const pwdCell = document.createElement('td');
      pwdCell.style.cssText = "text-align: center;";
      const hashBadge = document.createElement('span');
      hashBadge.title = 'Senha protegida';
      hashBadge.setAttribute('aria-label', 'Senha protegida');
      hashBadge.style.cssText = "display:inline-flex; align-items:center; justify-content:center; width:32px; height:32px; border-radius:50%; background:rgba(16,185,129,0.12); color:#059669;";
      hashBadge.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`;
      pwdCell.appendChild(hashBadge);

      const actionsCell = document.createElement('td');
      actionsCell.style.cssText = "text-align: right; padding-right: 16px; white-space: nowrap;";

      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'btn-control';
      resetBtn.style.display = 'inline-flex';
      resetBtn.title = 'Alterar Senha';
      resetBtn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5l-3.5 3.5"/></svg>`;
      resetBtn.addEventListener('click', () => adminResetPassword(store.id));
      actionsCell.appendChild(resetBtn);

      if (!isSuper) {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn-control delete';
        delBtn.style.display = 'inline-flex';
        delBtn.title = 'Excluir Loja';
        delBtn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>`;
        delBtn.addEventListener('click', () => adminDeleteStore(store.id));
        actionsCell.appendChild(delBtn);
      }

      row.appendChild(idCell);
      row.appendChild(pwdCell);
      row.appendChild(actionsCell);
      listBody.appendChild(row);
    });
  }

  // Passwords are no longer bulk-loaded with the store list — they're fetched one at
  // a time, on demand, through the admin_reveal_password() RPC, which re-checks the
  // admin's own password server-side before returning anything.
  async function toggleStorePasswordVisibility(storeId, span, btn) {
    if (span.dataset.revealed === 'true') {
      span.textContent = '••••••••';
      span.dataset.revealed = 'false';
      btn.textContent = 'Exibir';
      return;
    }

    const adminPwd = await ensureCurrentPassword("Confirmar Identidade", "Digite sua senha de admin para revelar a senha desta loja:");
    if (!adminPwd) return;

    toggleLoader(true);
    try {
      const { data, error } = await supabaseClient
        .rpc('admin_reveal_password', { p_admin_password: adminPwd, p_target_id: storeId });

      if (error || !data) {
        showToast("Senha de admin incorreta.", "error");
        currentUserPasswordCache = null;
        return;
      }

      span.textContent = data;
      span.dataset.revealed = 'true';
      btn.textContent = 'Ocultar';
    } catch (e) {
      console.error(e);
      showToast("Erro ao revelar senha.", "error");
    } finally {
      toggleLoader(false);
    }
  }

  // ADMIN: Change store password
  async function adminResetPassword(storeId) {
    const newPwd = await showPrompt("Alterar Senha", `Digite a nova senha de acesso para a loja '${storeId}':`, "Nova senha");
    if (newPwd !== null) {
      const pwd = newPwd.trim();
      if (!pwd) {
        showAlert("Senha Inválida", "A senha não pode ser vazia.");
        return;
      }

      const adminPwd = await ensureCurrentPassword("Confirmar Identidade", "Digite sua senha de admin para confirmar:");
      if (!adminPwd) return;

      toggleLoader(true);
      try {
        const { data, error } = await supabaseClient
          .rpc('update_store_password', { p_admin_password: adminPwd, p_target_id: storeId, p_new_password: pwd });

        if (error) throw error;
        if (!data) {
          currentUserPasswordCache = null;
          showToast("Senha de admin incorreta.", "error");
          toggleLoader(false);
          return;
        }
        showToast("Senha alterada com sucesso!");
        await openAdminManageModal();
      } catch (e) {
        console.error(e);
        showToast("Erro ao alterar senha.", "error");
        toggleLoader(false);
      }
    }
  }

  // ADMIN: Delete store
  async function adminDeleteStore(storeId) {
    const confirmed = await showConfirm("Excluir Loja", `Deseja REALMENTE excluir a loja '${storeId}'? Todos os links e configurações serão apagados permanentemente.`, "Excluir Loja", "Cancelar", true);
    if (confirmed) {
      const adminPwd = await ensureCurrentPassword("Confirmar Identidade", "Digite sua senha de admin para confirmar a exclusão:");
      if (!adminPwd) return;

      toggleLoader(true);
      try {
        const { data, error } = await supabaseClient
          .rpc('delete_store', { p_admin_password: adminPwd, p_target_id: storeId });

        if (error) throw error;
        if (!data) {
          currentUserPasswordCache = null;
          showToast("Senha de admin incorreta.", "error");
          toggleLoader(false);
          return;
        }

        showToast(`Loja '${storeId}' excluída.`);
        
        if (activeStore === storeId) {
          activeStore = "";
          localStorage.removeItem('linksvi_active_store');
        }
        
        await loadStoresForAdmin();
        await openAdminManageModal();
      } catch (e) {
        console.error(e);
        showToast("Erro ao excluir loja.", "error");
        toggleLoader(false);
      }
    }
  }

  // ADMIN: Open create store
  function openNewStoreModal() {
    document.getElementById('new-store-id').value = "";
    document.getElementById('new-store-password').value = "";
    document.getElementById('new-store-backdrop').classList.add('open');
  }

  // ---------- Janela "Minha loja" (celular) ----------
  function openStoreSheet() {
    const isAdmin = !!(currentUser && currentUser.role === 'admin');
    const sheet = document.getElementById('store-sheet-backdrop');
    if (!sheet) return;
    sheet.classList.toggle('is-admin', isAdmin);

    const title = (document.getElementById('side-store-title') || {}).textContent || activeStore || '';
    document.getElementById('store-sheet-title').textContent = title;
    document.getElementById('store-sheet-id').textContent = activeStore ? '/' + activeStore : '';
    const avatarSrc = document.getElementById('side-store-avatar');
    const avatarDst = document.getElementById('store-sheet-avatar');
    avatarDst.innerHTML = avatarSrc ? avatarSrc.innerHTML : '';
    const openSrc = document.getElementById('side-store-open');
    document.getElementById('store-sheet-open').href = openSrc ? openSrc.href : '#';

    const list = document.getElementById('store-sheet-stores');
    list.innerHTML = '';
    if (isAdmin) {
      (allStoresList || [])
        .filter(s => s.id !== 'contato@linksvi.com.br' && s.id !== 'contato@linkvi.com.br')
        .forEach(s => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'store-sheet-store' + (s.id === activeStore ? ' is-active' : '');
          const name = document.createElement('strong');
          name.textContent = (s.title && String(s.title).trim()) || s.id;
          const id = document.createElement('small');
          id.textContent = '/' + s.id;
          b.appendChild(name);
          b.appendChild(id);
          b.addEventListener('click', () => {
            if (s.id === activeStore) { closeStoreSheet(); return; }
            closeStoreSheet();
            const dropdown = document.getElementById('store-select');
            if (dropdown) {
              dropdown.value = s.id;
              setTimeout(onStoreSelectChange, 220);
            }
          });
          list.appendChild(b);
        });
    }
    openModalWithGsap('store-sheet-backdrop');
  }

  function resetSheetPassword() {
    const panel = document.getElementById('sheet-pwd-panel');
    const toggle = document.getElementById('sheet-pwd-toggle');
    if (panel) {
      panel.hidden = true;
      panel.querySelectorAll('input[type="password"]').forEach(i => { i.value = ''; });
    }
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
    setChangePwdError('', 'sheet-pwd');
  }

  function toggleSheetPassword() {
    const panel = document.getElementById('sheet-pwd-panel');
    const toggle = document.getElementById('sheet-pwd-toggle');
    if (!panel || !toggle) return;
    const willOpen = panel.hidden;
    if (!willOpen) { resetSheetPassword(); return; }
    const userField = document.getElementById('sheet-pwd-username');
    if (userField && currentUser) userField.value = currentUser.id;
    panel.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    if (typeof gsap !== 'undefined') {
      gsap.fromTo(panel, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: 0.28, ease: 'power2.out', clearProps: 'height' });
    }
    setTimeout(() => {
      const first = document.getElementById('sheet-pwd-current');
      if (first) first.focus();
    }, 200);
  }

  function closeStoreSheet() {
    resetSheetPassword();
    if (typeof closeModalWithGsap === 'function') closeModalWithGsap('store-sheet-backdrop');
    else document.getElementById('store-sheet-backdrop').classList.remove('open');
  }

  // ---------- Alterar a própria senha (loja ou admin) ----------
  function setChangePwdError(msg, prefix = 'change-pwd') {
    const el = document.getElementById(`${prefix}-error`);
    if (!el) return;
    el.textContent = msg || '';
    el.hidden = !msg;
  }

  function openChangePasswordModal() {
    if (!currentUser) return;
    ['change-pwd-current', 'change-pwd-new', 'change-pwd-confirm'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    const userField = document.getElementById('change-pwd-username');
    if (userField) userField.value = currentUser.id;
    setChangePwdError('');
    openModalWithGsap('change-pwd-backdrop');
    setTimeout(() => {
      const first = document.getElementById('change-pwd-current');
      if (first) first.focus();
    }, 250);
  }

  function closeChangePasswordModal() {
    if (typeof closeModalWithGsap === 'function') {
      closeModalWithGsap('change-pwd-backdrop');
    } else {
      document.getElementById('change-pwd-backdrop').classList.remove('open');
    }
  }

  async function submitChangePassword(prefix = 'change-pwd') {
    if (!currentUser) return;
    const fail = (msg) => setChangePwdError(msg, prefix);
    const current = document.getElementById(`${prefix}-current`).value.trim();
    const next = document.getElementById(`${prefix}-new`).value.trim();
    const confirm = document.getElementById(`${prefix}-confirm`).value.trim();

    if (!current || !next || !confirm) { fail('Preencha os três campos.'); return; }
    if (next.length < 6) { fail('A nova senha precisa ter pelo menos 6 caracteres.'); return; }
    if (next !== confirm) { fail('A confirmação não é igual à nova senha.'); return; }
    if (next === current) { fail('A nova senha precisa ser diferente da atual.'); return; }

    const btn = document.getElementById(`${prefix}-submit`);
    btn.disabled = true;
    fail('');
    try {
      const { data, error } = await supabaseClient.rpc('change_own_password', {
        p_store_id: currentUser.id,
        p_current_password: current,
        p_new_password: next
      });
      if (error) throw error;
      if (data !== true) {
        fail('Senha atual incorreta.');
        return;
      }
      // A partir de agora o salvamento automático usa a senha nova
      currentUserPasswordCache = next;
      if (prefix === 'sheet-pwd') {
        resetSheetPassword();
        closeStoreSheet();
      } else {
        closeChangePasswordModal();
      }
      showToast('Senha alterada.');
    } catch (e) {
      console.error(e);
      const missing = e && (e.code === 'PGRST202' || /change_own_password/.test(e.message || ''));
      fail(missing
        ? 'A troca de senha ainda não foi ativada no banco. Rode o script supabase_change_password.sql no Supabase.'
        : 'Não foi possível alterar a senha. Verifique a conexão e tente de novo.');
    } finally {
      btn.disabled = false;
    }
  }

  // ADMIN: Close create store
  function closeNewStoreModal() {
    document.getElementById('new-store-backdrop').classList.remove('open');
  }

  // ADMIN: Submit create store
  async function submitNewStore() {
    const storeId = document.getElementById('new-store-id').value.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "");
    const storePwd = document.getElementById('new-store-password').value.trim();

    if (!storeId || !storePwd) {
      showAlert("Campos Incompletos", "Por favor, digite um Identificador e uma Senha para a nova loja.");
      return;
    }

    if (storeId === 'contato@linksvi.com.br' || storeId === 'contato@linkvi.com.br' || storeId === 'admin') {
      showAlert("Identificador Inválido", "Este identificador é reservado do sistema e não pode ser criado.");
      return;
    }

    const adminPwd = await ensureCurrentPassword("Confirmar Identidade", "Digite sua senha de admin para criar a loja:");
    if (!adminPwd) return;

    toggleLoader(true);
    closeNewStoreModal();

    try {
      const defaultConf = {
        logoUrl: "",
        logoSize: "medium",
        pillText: "Nossos Links",
        title: storeId.toUpperCase(),
        description: "Confira nossos links úteis abaixo.",
        ctaTitle: "Onde você quer nos encontrar?",
        subText: "Selecione uma das opções abaixo.",
        themeColor: "#7c3aed",
        textColor: "#0f172a",
        bgColor: "#ffffff",
        btnColor: "#ffffff",
        btnTextColor: "#0f172a",
        links: [],
        bgType: "solid",
        bgGradient: "",
        bgImageUrl: "",
        bgBlur: 0,
        bgOverlay: 0,
        bgSize: "cover",
        bgZoom: 100,
        bgPositionX: 50,
        bgPositionY: 50,
        bgRepeat: false,
        btnOpacity: 100,
        bgParallax: false,
        showLiveStatus: true
      };

      const { data, error } = await supabaseClient
        .rpc('create_store', { p_admin_password: adminPwd, p_store_id: storeId, p_store_password: storePwd, p_config: defaultConf });

      if (error) throw error;
      if (!data) {
        currentUserPasswordCache = null;
        showToast("Senha de admin incorreta.", "error");
        toggleLoader(false);
        return;
      }

      showToast(`Loja '${storeId}' cadastrada!`);
      activeStore = storeId;
      localStorage.setItem('linksvi_active_store', storeId);
      await loadStoresForAdmin();
      closeAdminManageModal();
    } catch (e) {
      console.error(e);
      showToast("Erro ao cadastrar. Verifique se o ID já existe.", "error");
    } finally {
      toggleLoader(false);
    }
  }

  const WEEKDAY_NAMES_PT = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
  let currentBuilderSchedule = {};

  function initScheduleDaysContainer(existingSchedule = null) {
    const container = document.getElementById('schedule-days-rows-container');
    if (!container) return;
    container.innerHTML = '';

    currentBuilderSchedule = {};
    const dayOrder = [1, 2, 3, 4, 5, 6, 0]; // Seg a Dom

    dayOrder.forEach((dayIdx) => {
      let dayData = existingSchedule && existingSchedule[dayIdx] ? existingSchedule[dayIdx] : null;
      if (!dayData) {
        dayData = {
          enabled: dayIdx !== 0,
          intervals: dayIdx === 6 ? [{ open: '08:00', close: '12:00' }] : [{ open: '08:00', close: '18:00' }]
        };
      } else if (!dayData.intervals || !Array.isArray(dayData.intervals) || dayData.intervals.length === 0) {
        dayData.intervals = [{ open: dayData.open || '08:00', close: dayData.close || '18:00' }];
      }

      currentBuilderSchedule[dayIdx] = {
        enabled: Boolean(dayData.enabled),
        intervals: JSON.parse(JSON.stringify(dayData.intervals))
      };

      renderScheduleDayCard(dayIdx, container);
    });
  }

  function renderScheduleDayCard(dayIdx, parentContainer = null) {
    const container = parentContainer || document.getElementById('schedule-days-rows-container');
    if (!container) return;

    let row = document.getElementById(`sched-day-card-${dayIdx}`);
    if (!row) {
      row = document.createElement('div');
      row.id = `sched-day-card-${dayIdx}`;
      row.className = 'sched-day-card';
      row.style.cssText = 'display: flex; flex-direction: column; gap: 6px; font-size: 11.5px; padding: 8px 10px; border-radius: 8px; background: var(--panel-white); border: 1px solid var(--border-color); box-sizing: border-box; width: 100%; min-width: 0;';
      container.appendChild(row);
    }

    const dayState = currentBuilderSchedule[dayIdx] || { enabled: true, intervals: [{ open: '08:00', close: '18:00' }] };

    row.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: space-between; width: 100%; min-width: 0; flex-wrap: wrap; gap: 6px;">
        <label style="display: flex; align-items: center; gap: 6px; font-weight: 700; color: var(--text-main); margin: 0; cursor: pointer;">
          <input type="checkbox" id="sched-day-enabled-${dayIdx}" ${dayState.enabled ? 'checked' : ''} onchange="toggleScheduleDayEnabled(${dayIdx})">
          <span>${WEEKDAY_NAMES_PT[dayIdx]}</span>
        </label>
        <div style="display: flex; align-items: center; gap: 6px;">
          ${dayState.enabled ? `
            <button type="button" onclick="addScheduleInterval(${dayIdx})" style="font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 5px; background: rgba(59, 130, 246, 0.08); color: #2563eb; border: 1px solid rgba(59, 130, 246, 0.25); cursor: pointer; display: flex; align-items: center; gap: 4px;">
              <span>+ Adicionar Turno</span>
            </button>
          ` : '<span style="font-size: 10px; font-weight: 700; color: #ef4444; background: rgba(239, 68, 68, 0.08); padding: 2px 6px; border-radius: 4px;">Fechado</span>'}
        </div>
      </div>
      <div id="sched-day-intervals-list-${dayIdx}" style="display: ${dayState.enabled ? 'flex' : 'none'}; flex-direction: column; gap: 6px; margin-top: 2px; padding-left: 20px;">
        ${dayState.intervals.map((interval, iIdx) => `
          <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
            <span style="font-size: 10px; color: var(--text-muted); font-weight: 600; min-width: 52px;">${dayState.intervals.length > 1 ? (iIdx === 0 ? 'Almoço:' : iIdx === 1 ? 'Jantar:' : `Turno ${iIdx+1}:`) : 'Horário:'}</span>
            <input type="time" id="sched-day-open-${dayIdx}-${iIdx}" value="${interval.open || '08:00'}" onchange="updateScheduleIntervalValue(${dayIdx}, ${iIdx}, 'open', this.value)" style="padding: 3px 6px; font-size: 11.5px; border: 1px solid #cbd5e1; border-radius: 5px; background: #fff;">
            <span style="color: var(--text-muted); font-size: 10.5px;">às</span>
            <input type="time" id="sched-day-close-${dayIdx}-${iIdx}" value="${interval.close || '18:00'}" onchange="updateScheduleIntervalValue(${dayIdx}, ${iIdx}, 'close', this.value)" style="padding: 3px 6px; font-size: 11.5px; border: 1px solid #cbd5e1; border-radius: 5px; background: #fff;">
            ${dayState.intervals.length > 1 ? `
              <button type="button" onclick="removeScheduleInterval(${dayIdx}, ${iIdx})" title="Remover turno" style="border: none; background: rgba(239, 68, 68, 0.1); color: #ef4444; width: 22px; height: 22px; border-radius: 4px; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 13px; line-height: 1; font-weight: 700;">&times;</button>
            ` : ''}
          </div>
        `).join('')}
      </div>
    `;
  }

  function toggleScheduleDayEnabled(dayIdx) {
    const chk = document.getElementById(`sched-day-enabled-${dayIdx}`);
    if (!chk) return;
    if (!currentBuilderSchedule[dayIdx]) {
      currentBuilderSchedule[dayIdx] = { enabled: true, intervals: [{ open: '08:00', close: '18:00' }] };
    }
    currentBuilderSchedule[dayIdx].enabled = chk.checked;
    renderScheduleDayCard(dayIdx);
  }

  function addScheduleInterval(dayIdx) {
    if (!currentBuilderSchedule[dayIdx]) {
      currentBuilderSchedule[dayIdx] = { enabled: true, intervals: [] };
    }
    const intervals = currentBuilderSchedule[dayIdx].intervals;
    if (intervals.length === 0) {
      intervals.push({ open: '11:00', close: '15:00' });
    } else if (intervals.length === 1) {
      intervals.push({ open: '18:00', close: '23:30' });
    } else {
      intervals.push({ open: '19:00', close: '23:00' });
    }
    renderScheduleDayCard(dayIdx);
  }

  function removeScheduleInterval(dayIdx, iIdx) {
    if (!currentBuilderSchedule[dayIdx] || !currentBuilderSchedule[dayIdx].intervals) return;
    currentBuilderSchedule[dayIdx].intervals.splice(iIdx, 1);
    if (currentBuilderSchedule[dayIdx].intervals.length === 0) {
      currentBuilderSchedule[dayIdx].intervals.push({ open: '08:00', close: '18:00' });
    }
    renderScheduleDayCard(dayIdx);
  }

  function updateScheduleIntervalValue(dayIdx, iIdx, field, val) {
    if (currentBuilderSchedule[dayIdx] && currentBuilderSchedule[dayIdx].intervals[iIdx]) {
      currentBuilderSchedule[dayIdx].intervals[iIdx][field] = val;
    }
  }

  function applySchedulePreset(preset) {
    const dayOrder = [1, 2, 3, 4, 5, 6, 0];
    dayOrder.forEach((dayIdx) => {
      if (preset === 'restaurante') {
        if (dayIdx >= 1 && dayIdx <= 5) {
          currentBuilderSchedule[dayIdx] = {
            enabled: true,
            intervals: [
              { open: '11:00', close: '15:00' },
              { open: '18:00', close: '23:30' }
            ]
          };
        } else if (dayIdx === 6) { // Sab
          currentBuilderSchedule[dayIdx] = {
            enabled: true,
            intervals: [
              { open: '11:30', close: '16:00' },
              { open: '18:00', close: '00:00' }
            ]
          };
        } else { // Dom
          currentBuilderSchedule[dayIdx] = {
            enabled: true,
            intervals: [
              { open: '18:00', close: '23:00' }
            ]
          };
        }
      } else if (preset === 'comercial') {
        if (dayIdx >= 1 && dayIdx <= 5) {
          currentBuilderSchedule[dayIdx] = {
            enabled: true,
            intervals: [{ open: '08:00', close: '18:00' }]
          };
        } else if (dayIdx === 6) {
          currentBuilderSchedule[dayIdx] = {
            enabled: true,
            intervals: [{ open: '08:00', close: '12:00' }]
          };
        } else {
          currentBuilderSchedule[dayIdx] = {
            enabled: false,
            intervals: [{ open: '08:00', close: '18:00' }]
          };
        }
      } else if (preset === 'todos') {
        currentBuilderSchedule[dayIdx] = {
          enabled: true,
          intervals: [{ open: '10:00', close: '23:00' }]
        };
      }
      renderScheduleDayCard(dayIdx);
    });
  }

  function getScheduleFromBuilder() {
    const schedule = {};
    for (let dayIdx = 0; dayIdx <= 6; dayIdx++) {
      const dayData = currentBuilderSchedule[dayIdx] || { enabled: false, intervals: [{ open: '08:00', close: '18:00' }] };
      schedule[dayIdx] = {
        enabled: Boolean(dayData.enabled),
        open: dayData.intervals[0] ? dayData.intervals[0].open : '08:00',
        close: dayData.intervals[0] ? dayData.intervals[0].close : '18:00',
        intervals: dayData.intervals && dayData.intervals.length > 0 ? dayData.intervals : [{ open: '08:00', close: '18:00' }]
      };
    }
    return schedule;
  }

  // STORE-LEVEL SCHEDULE BUILDER (Appearance Panel)
  let currentStoreSchedule = {};

  function initStoreScheduleContainer(existingSchedule = null) {
    currentStoreSchedule = {};
    const dayOrder = [1, 2, 3, 4, 5, 6, 0]; // Seg a Dom

    dayOrder.forEach((dayIdx) => {
      let dayData = existingSchedule && existingSchedule[dayIdx] ? existingSchedule[dayIdx] : null;
      if (!dayData) {
        dayData = {
          enabled: dayIdx !== 0,
          intervals: dayIdx === 6 ? [{ open: '08:00', close: '12:00' }] : [{ open: '08:00', close: '18:00' }]
        };
      } else if (!dayData.intervals || !Array.isArray(dayData.intervals) || dayData.intervals.length === 0) {
        dayData.intervals = [{ open: dayData.open || '08:00', close: dayData.close || '18:00' }];
      }

      currentStoreSchedule[dayIdx] = {
        enabled: Boolean(dayData.enabled),
        intervals: JSON.parse(JSON.stringify(dayData.intervals))
      };
    });

    const container = document.getElementById('store-schedule-days-container');
    if (container) {
      container.innerHTML = '';
      dayOrder.forEach((dayIdx) => {
        renderStoreScheduleDayCard(dayIdx, container);
      });
    }
  }

  function renderStoreScheduleDayCard(dayIdx, parentContainer = null) {
    const container = parentContainer || document.getElementById('store-schedule-days-container');
    if (!container) return;

    let row = document.getElementById(`store-sched-day-card-${dayIdx}`);
    if (!row) {
      row = document.createElement('div');
      row.id = `store-sched-day-card-${dayIdx}`;
      container.appendChild(row);
    }

    const dayState = currentStoreSchedule[dayIdx] || { enabled: true, intervals: [{ open: '08:00', close: '18:00' }] };
    row.className = `sched-day-row ${dayState.enabled ? 'is-enabled' : 'is-disabled'}`;

    row.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <label class="sched-switch" title="${dayState.enabled ? 'Clique para fechar este dia' : 'Clique para abrir este dia'}">
            <input type="checkbox" id="store-sched-day-enabled-${dayIdx}" ${dayState.enabled ? 'checked' : ''} onchange="toggleStoreScheduleDayEnabled(${dayIdx})">
            <span class="sched-slider"></span>
          </label>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="font-size: 13px; font-weight: 750; color: ${dayState.enabled ? 'var(--text-main)' : 'var(--text-muted)'};">${WEEKDAY_NAMES_PT[dayIdx]}</span>
            ${dayState.enabled 
              ? '<span style="font-size: 10px; font-weight: 700; color: #059669; background: rgba(16, 185, 129, 0.1); padding: 1.5px 7px; border-radius: 4px; display: inline-flex; align-items: center; gap: 4px;"><span style="width: 5px; height: 5px; border-radius: 50%; background: #10b981;"></span> Aberto</span>' 
              : '<span style="font-size: 10px; font-weight: 700; color: #94a3b8; background: #f1f5f9; padding: 1.5px 7px; border-radius: 4px; display: inline-flex; align-items: center; gap: 4px;"><span style="width: 5px; height: 5px; border-radius: 50%; background: #cbd5e1;"></span> Fechado</span>'
            }
          </div>
        </div>
        ${dayState.enabled ? `
          <div style="display: flex; align-items: center; gap: 6px;">
            <button type="button" onclick="copyStoreScheduleDayToAll(${dayIdx})" class="btn-copy-day" title="Copiar este horário para todos os outros dias">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
              <span>Copiar p/ Todos</span>
            </button>
            <button type="button" onclick="addStoreScheduleInterval(${dayIdx})" class="btn-add-shift" title="Adicionar mais um turno neste dia">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
              <span>Adicionar Turno</span>
            </button>
          </div>
        ` : ''}
      </div>

      ${dayState.enabled ? `
        <div style="display: flex; flex-direction: column; gap: 6px; margin-top: 8px;">
          ${dayState.intervals.map((interval, iIdx) => `
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; background: #fff; padding: 6px 10px; border-radius: 8px; border: 1px solid #e2e8f0;">
              <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                <span style="font-size: 11px; font-weight: 700; color: #64748b; min-width: 65px; display: inline-flex; align-items: center; gap: 4px;">
                  ${dayState.intervals.length > 1 
                    ? (iIdx === 0 
                      ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg> Almoço:' 
                      : (iIdx === 1 
                        ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg> Jantar:' 
                        : `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> Turno ${iIdx+1}:`))
                    : '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> Horário:'}
                </span>
                <div style="display: flex; align-items: center; gap: 6px;">
                  <input type="time" class="sched-time-input" value="${interval.open || '08:00'}" onchange="updateStoreScheduleIntervalValue(${dayIdx}, ${iIdx}, 'open', this.value)">
                  <span style="color: #94a3b8; font-size: 11.5px; font-weight: 600;">às</span>
                  <input type="time" class="sched-time-input" value="${interval.close || '18:00'}" onchange="updateStoreScheduleIntervalValue(${dayIdx}, ${iIdx}, 'close', this.value)">
                </div>
              </div>
              ${dayState.intervals.length > 1 ? `
                <button type="button" onclick="removeStoreScheduleInterval(${dayIdx}, ${iIdx})" class="btn-remove-shift" title="Remover este turno">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
              ` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
    `;
  }

  function copyStoreScheduleDayToAll(sourceDayIdx) {
    const sourceDay = currentStoreSchedule[sourceDayIdx];
    if (!sourceDay) return;
    const intervalsCopy = JSON.parse(JSON.stringify(sourceDay.intervals));
    for (let d = 0; d <= 6; d++) {
      if (d !== sourceDayIdx) {
        currentStoreSchedule[d] = {
          enabled: sourceDay.enabled,
          intervals: JSON.parse(JSON.stringify(intervalsCopy))
        };
        renderStoreScheduleDayCard(d);
      }
    }
    storeConfig.scheduleData = getStoreScheduleFromBuilder();
    triggerAutosave();
    showToast(`Horário de ${WEEKDAY_NAMES_PT[sourceDayIdx]} copiado para todos os dias!`);
  }

  function toggleStoreScheduleDayEnabled(dayIdx) {
    const chk = document.getElementById(`store-sched-day-enabled-${dayIdx}`);
    if (!chk) return;
    if (!currentStoreSchedule[dayIdx]) {
      currentStoreSchedule[dayIdx] = { enabled: true, intervals: [{ open: '08:00', close: '18:00' }] };
    }
    currentStoreSchedule[dayIdx].enabled = chk.checked;
    renderStoreScheduleDayCard(dayIdx);
    storeConfig.scheduleData = getStoreScheduleFromBuilder();
    triggerAutosave();
  }

  function addStoreScheduleInterval(dayIdx) {
    if (!currentStoreSchedule[dayIdx]) {
      currentStoreSchedule[dayIdx] = { enabled: true, intervals: [] };
    }
    const intervals = currentStoreSchedule[dayIdx].intervals;
    if (intervals.length === 0) {
      intervals.push({ open: '11:00', close: '15:00' });
    } else if (intervals.length === 1) {
      intervals.push({ open: '18:00', close: '23:30' });
    } else {
      intervals.push({ open: '19:00', close: '23:00' });
    }
    renderStoreScheduleDayCard(dayIdx);
    storeConfig.scheduleData = getStoreScheduleFromBuilder();
    triggerAutosave();
  }

  function removeStoreScheduleInterval(dayIdx, iIdx) {
    if (!currentStoreSchedule[dayIdx] || !currentStoreSchedule[dayIdx].intervals) return;
    currentStoreSchedule[dayIdx].intervals.splice(iIdx, 1);
    if (currentStoreSchedule[dayIdx].intervals.length === 0) {
      currentStoreSchedule[dayIdx].intervals.push({ open: '08:00', close: '18:00' });
    }
    renderStoreScheduleDayCard(dayIdx);
    storeConfig.scheduleData = getStoreScheduleFromBuilder();
    triggerAutosave();
  }

  function updateStoreScheduleIntervalValue(dayIdx, iIdx, field, val) {
    if (currentStoreSchedule[dayIdx] && currentStoreSchedule[dayIdx].intervals[iIdx]) {
      currentStoreSchedule[dayIdx].intervals[iIdx][field] = val;
      storeConfig.scheduleData = getStoreScheduleFromBuilder();
      triggerAutosave();
    }
  }

  function applyStoreSchedulePreset(preset) {
    const dayOrder = [1, 2, 3, 4, 5, 6, 0];
    dayOrder.forEach((dayIdx) => {
      if (preset === 'restaurante') {
        if (dayIdx >= 1 && dayIdx <= 5) {
          currentStoreSchedule[dayIdx] = {
            enabled: true,
            intervals: [
              { open: '11:00', close: '15:00' },
              { open: '18:00', close: '23:30' }
            ]
          };
        } else if (dayIdx === 6) { // Sab
          currentStoreSchedule[dayIdx] = {
            enabled: true,
            intervals: [
              { open: '11:30', close: '16:00' },
              { open: '18:00', close: '00:00' }
            ]
          };
        } else { // Dom
          currentStoreSchedule[dayIdx] = {
            enabled: true,
            intervals: [
              { open: '18:00', close: '23:00' }
            ]
          };
        }
      } else if (preset === 'comercial') {
        if (dayIdx >= 1 && dayIdx <= 5) {
          currentStoreSchedule[dayIdx] = {
            enabled: true,
            intervals: [{ open: '08:00', close: '18:00' }]
          };
        } else if (dayIdx === 6) {
          currentStoreSchedule[dayIdx] = {
            enabled: true,
            intervals: [{ open: '08:00', close: '12:00' }]
          };
        } else {
          currentStoreSchedule[dayIdx] = {
            enabled: false,
            intervals: [{ open: '08:00', close: '18:00' }]
          };
        }
      } else if (preset === 'todos') {
        currentStoreSchedule[dayIdx] = {
          enabled: true,
          intervals: [{ open: '10:00', close: '23:00' }]
        };
      } else if (preset === 'delivery') {
        currentStoreSchedule[dayIdx] = {
          enabled: true,
          intervals: [{ open: '18:00', close: '00:00' }]
        };
      }
      renderStoreScheduleDayCard(dayIdx);
    });
    storeConfig.scheduleData = getStoreScheduleFromBuilder();
    triggerAutosave();
    showToast(`Modelo '${preset}' aplicado aos horários da loja!`);
  }

  function getStoreScheduleFromBuilder() {
    if (Object.keys(currentStoreSchedule).length === 0) {
      return storeConfig && storeConfig.scheduleData ? storeConfig.scheduleData : null;
    }
    const schedule = {};
    for (let dayIdx = 0; dayIdx <= 6; dayIdx++) {
      const dayData = currentStoreSchedule[dayIdx] || { enabled: false, intervals: [{ open: '08:00', close: '18:00' }] };
      schedule[dayIdx] = {
        enabled: Boolean(dayData.enabled),
        open: dayData.intervals[0] ? dayData.intervals[0].open : '08:00',
        close: dayData.intervals[0] ? dayData.intervals[0].close : '18:00',
        intervals: dayData.intervals && dayData.intervals.length > 0 ? dayData.intervals : [{ open: '08:00', close: '18:00' }]
      };
    }
    return schedule;
  }

  function openStoreScheduleModal() {
    initStoreScheduleContainer(storeConfig.scheduleData || null);
    if (typeof openModalWithGsap === 'function') {
      openModalWithGsap('store-schedule-modal-backdrop');
    } else {
      const backdrop = document.getElementById('store-schedule-modal-backdrop');
      if (backdrop) backdrop.classList.add('open');
    }
  }

  function closeStoreScheduleModal() {
    if (typeof closeModalWithGsap === 'function') {
      closeModalWithGsap('store-schedule-modal-backdrop');
    } else {
      const backdrop = document.getElementById('store-schedule-modal-backdrop');
      if (backdrop) backdrop.classList.remove('open');
    }
  }

  function saveStoreScheduleModal() {
    storeConfig.scheduleData = getStoreScheduleFromBuilder();
    closeStoreScheduleModal();
    triggerAutosave();
    sendConfigToPreview();
    showToast("Horários de atendimento salvos!");
  }

  function syncVcardLabel() {
    const name = document.getElementById('vcard-name-input').value.trim();
    const labelInp = document.getElementById('modal-link-label');
    if (labelInp && (!labelInp.value || labelInp.value === 'Salvar Contato na Agenda' || labelInp.value === 'Salvar Contato' || labelInp.value.startsWith('Salvar Contato ('))) {
      labelInp.value = name ? `Salvar Contato (${name})` : 'Salvar Contato na Agenda';
    }
  }

  // ============================================================
  // RASTREAMENTO DE ANÚNCIOS (Meta Pixel / Google tag)
  // ============================================================
  const META_PIXEL_RE = /^\d{10,20}$/;
  const GOOGLE_TAG_RE = /^(G|AW|GT|DC)-[A-Z0-9]{4,20}$/;

  function getTrackingFromInputs() {
    const meta = (document.getElementById('tracking-meta-pixel')?.value || '').trim();
    const google = (document.getElementById('tracking-google-id')?.value || '').trim().toUpperCase();
    return {
      metaPixelId: META_PIXEL_RE.test(meta) ? meta : '',
      googleId: GOOGLE_TAG_RE.test(google) ? google : ''
    };
  }

  function validateTrackingInputs() {
    const el = document.getElementById('tracking-status');
    if (!el) return;
    const meta = (document.getElementById('tracking-meta-pixel')?.value || '').trim();
    const google = (document.getElementById('tracking-google-id')?.value || '').trim();
    const parts = [];
    let hasError = false;
    if (meta) {
      if (META_PIXEL_RE.test(meta)) parts.push('Pixel do Meta ativo');
      else { parts.push('ID do Pixel inválido (somente números, 10 a 20 dígitos)'); hasError = true; }
    }
    if (google) {
      if (GOOGLE_TAG_RE.test(google.toUpperCase())) parts.push('Google ativo');
      else { parts.push('ID do Google inválido (use G-..., AW-... ou GT-...)'); hasError = true; }
    }
    el.textContent = parts.length ? parts.join(' • ') : 'Nenhum rastreamento configurado.';
    el.style.color = hasError ? '#dc2626' : (parts.length ? '#059669' : 'var(--text-muted)');
  }

  let currentVagasItems = [];

  function initVagasBuilder(vagasData) {
    const data = vagasData || {};
    const channelSelect = document.getElementById('vagas-channel-select');
    const emailInput = document.getElementById('vagas-email-input');
    const phoneInput = document.getElementById('vagas-phone-input');
    const introInput = document.getElementById('vagas-intro-input');

    if (channelSelect) channelSelect.value = data.channel || 'email';
    if (emailInput) emailInput.value = data.email || '';
    if (phoneInput) {
      let defaultPhone = data.phone || '';
      if (!defaultPhone) {
        const waVal = getSocialBarLink('whatsapp');
        if (waVal) {
          const rawDigits = waVal.replace(/\D/g, '');
          defaultPhone = rawDigits.startsWith('55') && rawDigits.length >= 12 ? rawDigits.slice(2) : rawDigits;
        }
      }
      phoneInput.value = maskPhone(defaultPhone);
    }
    if (introInput) introInput.value = data.intro || '';

    if (Array.isArray(data.jobs) && data.jobs.length > 0) {
      currentVagasItems = data.jobs.map(j => ({
        title: j.title || '',
        image: j.image || '',
        description: j.description || ''
      }));
    } else {
      currentVagasItems = [
        { title: '', image: '', description: '' },
        { title: '', image: '', description: '' }
      ];
    }

    toggleVagasChannelFields();
    renderVagasBuilderRows();
  }

  function toggleVagasChannelFields() {
    const channel = document.getElementById('vagas-channel-select')?.value || 'email';
    const emailGroup = document.getElementById('vagas-email-group');
    const phoneGroup = document.getElementById('vagas-phone-group');
    if (emailGroup) emailGroup.style.display = channel === 'email' ? 'flex' : 'none';
    if (phoneGroup) phoneGroup.style.display = channel === 'whatsapp' ? 'flex' : 'none';
    syncVagasMeta();
  }

  let draggedVagaCardIndex = null;

  function renderVagasBuilderRows() {
    const container = document.getElementById('vagas-items-container');
    if (!container) return;
    container.innerHTML = '';

    const total = currentVagasItems.length;

    currentVagasItems.forEach((job, idx) => {
      const hasImg = Boolean(job.image && job.image.trim());
      const isUploadedImg = hasImg && (job.image.includes('supabase.co/storage') || job.image.startsWith('data:image/'));
      const isFirst = idx === 0;
      const isLast = idx === total - 1;
      const card = document.createElement('div');
      card.id = `vaga-builder-card-${idx}`;
      card.dataset.vagaIdx = String(idx);
      card.style.cssText = 'background: #ffffff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 12px; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04); transition: border-color 0.18s ease, box-shadow 0.18s ease, opacity 0.18s ease;';
      card.ondragover = (e) => handleVagaCardDragOver(e, idx);
      card.ondragleave = (e) => handleVagaCardDragLeave(e, idx);
      card.ondrop = (e) => handleVagaCardDrop(e, idx);
      card.ondragend = (e) => handleVagaCardDragEnd(e, idx);

      card.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; gap: 8px; flex-wrap: wrap;">
          <div style="display: flex; align-items: center; gap: 6px;">
            <span
              title="Arraste para reordenar esta vaga"
              onmousedown="this.closest('[data-vaga-idx]').setAttribute('draggable', 'true')"
              onmouseup="this.closest('[data-vaga-idx]').removeAttribute('draggable')"
              style="cursor: grab; color: #94a3b8; display: inline-flex; align-items: center; padding: 3px; border-radius: 4px;"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/></svg>
            </span>
            <span style="font-size: 11px; font-weight: 800; color: var(--brand-purple); background: rgba(124, 58, 237, 0.08); padding: 3px 8px; border-radius: 6px; text-transform: none; letter-spacing: 0;">Vaga #${idx + 1}</span>
            ${total > 1 ? `
              <div style="display: inline-flex; align-items: center; gap: 3px; margin-left: 2px;">
                <button type="button" onclick="moveVagaItemRow(${idx}, -1)" ${isFirst ? 'disabled' : ''} title="Mover vaga para cima" style="width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; border-radius: 6px; border: 1px solid #cbd5e1; background: ${isFirst ? '#f8fafc' : '#ffffff'}; color: ${isFirst ? '#cbd5e1' : '#475569'}; cursor: ${isFirst ? 'not-allowed' : 'pointer'}; padding: 0;">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>
                </button>
                <button type="button" onclick="moveVagaItemRow(${idx}, 1)" ${isLast ? 'disabled' : ''} title="Mover vaga para baixo" style="width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; border-radius: 6px; border: 1px solid #cbd5e1; background: ${isLast ? '#f8fafc' : '#ffffff'}; color: ${isLast ? '#cbd5e1' : '#475569'}; cursor: ${isLast ? 'not-allowed' : 'pointer'}; padding: 0;">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                </button>
              </div>
            ` : ''}
          </div>
          <div style="display: flex; align-items: center; gap: 6px;">
            <button type="button" onclick="removeVagaItemRow(${idx})" title="Remover esta vaga" style="background: rgba(239, 68, 68, 0.08); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.18); border-radius: 6px; padding: 4px 9px; font-size: 10.5px; font-weight: 700; cursor: pointer;">
              Excluir Vaga
            </button>
          </div>
        </div>

        <div class="form-group" style="margin-bottom: 0;">
          <label style="font-size: 10.5px; font-weight: 700; color: var(--text-main); margin-bottom: 5px; display: flex; align-items: center; justify-content: space-between;">
            <span>Foto / Arte da Vaga</span>
            ${hasImg ? `<span style="font-size: 10px; font-weight: 600; color: var(--brand-purple); cursor: pointer;" onclick="openVagaImagePreviewModal(${idx})">Clique na foto para ampliar</span>` : ''}
          </label>
          <input type="file" id="vaga-img-file-${idx}" accept="image/*" style="display: none;" onchange="handleVagaImageUpload(${idx}, event)">

          ${hasImg ? `
            <div id="vaga-img-dropzone-${idx}"
              ondragover="handleVagaDragOver(event, ${idx})"
              ondragleave="handleVagaDragLeave(event, ${idx})"
              ondrop="handleVagaDrop(event, ${idx})"
              style="border: 1px solid #cbd5e1; border-radius: 10px; background: #f8fafc; padding: 10px; display: flex; align-items: center; gap: 12px; transition: all 0.2s ease;">
              <div
                onclick="openVagaImagePreviewModal(${idx})"
                title="Clique para ver a foto em tamanho grande"
                style="width: 104px; height: 82px; border-radius: 8px; border: 1px solid #cbd5e1; background: #0f172a; overflow: hidden; flex-shrink: 0; position: relative; cursor: zoom-in; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.1);">
                <img src="${escapeHtml(job.image)}" alt="Vaga ${idx + 1}" style="width: 100%; height: 100%; object-fit: cover; display: block;">
                <div style="position: absolute; inset: auto 0 0 0; background: linear-gradient(to top, rgba(15, 23, 42, 0.88), rgba(15, 23, 42, 0.2)); color: #ffffff; font-size: 9.5px; font-weight: 700; padding: 4px 6px; display: flex; align-items: center; justify-content: center; gap: 4px;">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
                  <span>Ampliar</span>
                </div>
              </div>
              <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px;">
                <div style="display: flex; align-items: center; gap: 5px; font-size: 11.5px; font-weight: 700; color: #0f172a;">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                  <span id="vaga-upload-status-${idx}">Arte da vaga selecionada</span>
                </div>
                <div style="font-size: 10.5px; color: var(--text-muted); line-height: 1.35;">
                  Clique na miniatura ao lado para abrir a foto grande e conferir se está certa.
                </div>
                <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 2px;">
                  <button type="button" onclick="openVagaImagePreviewModal(${idx})" style="padding: 5px 10px; font-size: 10.5px; font-weight: 700; border-radius: 6px; cursor: pointer; border: 1px solid rgba(124, 58, 237, 0.3); background: rgba(124, 58, 237, 0.08); color: var(--brand-purple); display: inline-flex; align-items: center; gap: 4px;">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
                    <span>Ver foto grande</span>
                  </button>
                  <button type="button" onclick="document.getElementById('vaga-img-file-${idx}').click()" style="padding: 5px 10px; font-size: 10.5px; font-weight: 600; border-radius: 6px; cursor: pointer; border: 1px solid #cbd5e1; background: #ffffff; color: #334155; display: inline-flex; align-items: center; gap: 4px;">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                    <span>Trocar foto</span>
                  </button>
                  <button type="button" onclick="removeVagaImage(${idx})" style="padding: 5px 9px; font-size: 10.5px; font-weight: 600; border-radius: 6px; cursor: pointer; border: 1px solid #fecaca; background: #fef2f2; color: #dc2626;">
                    Remover foto
                  </button>
                </div>
              </div>
            </div>
            ${!isUploadedImg ? `
              <div style="margin-top: 6px;">
                <input type="text" value="${escapeHtml(job.image)}" placeholder="URL da imagem externa (https://...)" oninput="updateVagaItemField(${idx}, 'image', this.value)" onblur="renderVagasBuilderRows()" style="font-size: 11px; padding: 6px 9px; background: #fff; border: 1px solid #cbd5e1; border-radius: 6px; width: 100%;">
              </div>
            ` : ''}
          ` : `
            <div id="vaga-img-dropzone-${idx}"
              onclick="document.getElementById('vaga-img-file-${idx}').click()"
              ondragover="handleVagaDragOver(event, ${idx})"
              ondragleave="handleVagaDragLeave(event, ${idx})"
              ondrop="handleVagaDrop(event, ${idx})"
              style="border: 1.5px dashed #cbd5e1; border-radius: 9px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; background-color: #f8fafc; padding: 14px 10px; text-align: center; cursor: pointer; transition: all 0.2s ease; min-height: 68px; user-select: none;">
              <span style="font-size: 11.5px; color: var(--text-main); font-weight: 700; display: inline-flex; align-items: center; gap: 6px;" id="vaga-upload-status-${idx}">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--brand-purple)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                <span>Clique para enviar ou arraste uma imagem (do PC ou da web) aqui</span>
              </span>
              <span style="font-size: 10px; color: var(--text-muted);">Formatos PNG, JPG ou WEBP (até 5MB)</span>
            </div>
            <div style="margin-top: 6px;">
              <input type="text" value="" placeholder="Ou cole a URL de uma imagem externa aqui (https://...)" oninput="updateVagaItemField(${idx}, 'image', this.value)" onchange="renderVagasBuilderRows()" style="font-size: 11px; padding: 6px 9px; background: #fff; border: 1px solid #cbd5e1; border-radius: 6px; width: 100%;">
            </div>
          `}
        </div>

        <div style="display: flex; flex-direction: column; gap: 10px;">
          <div class="form-group" style="margin-bottom: 0;">
            <label style="font-size: 10.5px; font-weight: 700; color: var(--text-main); margin-bottom: 4px;">Título / Nome da Vaga</label>
            <input type="text" value="${escapeHtml(job.title)}" placeholder="Ex: ${idx === 0 ? 'Vaga 1 - Atendente' : 'Vaga 2 - Entregador'}" oninput="updateVagaItemField(${idx}, 'title', this.value)" style="font-size: 12px; padding: 7px 10px; background: #fff; border: 1px solid #cbd5e1; border-radius: 6px; width: 100%; box-sizing: border-box;">
          </div>
          <div class="form-group" style="margin-bottom: 0;">
            <label style="font-size: 10.5px; font-weight: 700; color: var(--text-main); margin-bottom: 4px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 4px;">
              <span>Descrição / Informações da Vaga (Não obrigatório)</span>
              <span style="font-size: 10px; font-weight: 600; color: var(--brand-purple);">Abre no botão "Ver informações da vaga" para o cliente</span>
            </label>
            <textarea rows="4" placeholder="Opcional: escreva aqui todos os detalhes da vaga (requisitos, horário de trabalho, benefícios, salário, atribuições, etc.)..." oninput="updateVagaItemField(${idx}, 'description', this.value)" style="font-family: inherit; font-size: 12px; line-height: 1.5; padding: 8px 10px; background: #fff; border: 1px solid #cbd5e1; border-radius: 6px; width: 100%; min-height: 88px; resize: vertical; box-sizing: border-box;">${escapeHtml(job.description)}</textarea>
          </div>
        </div>
      `;
      card.ondragstart = (e) => handleVagaCardDragStart(e, idx);
      container.appendChild(card);
    });
  }

  let currentPreviewVagaIdx = null;

  function openVagaImagePreviewModal(idx) {
    const job = currentVagasItems[idx];
    if (!job || !job.image || !job.image.trim()) return;
    currentPreviewVagaIdx = idx;

    let backdrop = document.getElementById('vaga-image-preview-lightbox');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'vaga-image-preview-lightbox';
      backdrop.style.cssText = 'position: fixed; inset: 0; z-index: 100000; background: rgba(15, 23, 42, 0.88); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); display: none; flex-direction: column; align-items: center; justify-content: center; padding: 20px; box-sizing: border-box;';
      backdrop.onclick = (e) => {
        if (e.target === backdrop) closeVagaImagePreviewModal();
      };
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && backdrop.style.display === 'flex') {
          closeVagaImagePreviewModal();
        }
      });
      document.body.appendChild(backdrop);
    }

    const titleText = (job.title && job.title.trim()) ? `Vaga #${idx + 1} — ${job.title.trim()}` : `Vaga #${idx + 1} — Visualização da Foto`;

    backdrop.innerHTML = `
      <div style="max-width: min(92vw, 680px); width: 100%; display: flex; flex-direction: column; align-items: center; gap: 12px;" onclick="event.stopPropagation()">
        <div style="width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 12px; color: #ffffff; padding: 0 4px;">
          <div style="display: flex; align-items: center; gap: 8px; min-width: 0;">
            <span style="background: var(--brand-purple); color: #fff; font-size: 10.5px; font-weight: 800; padding: 3px 8px; border-radius: 6px; text-transform: none; letter-spacing: 0; flex-shrink: 0;">Vaga #${idx + 1}</span>
            <span style="font-size: 14px; font-weight: 700; color: #f8fafc; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(job.title && job.title.trim() ? job.title.trim() : 'Confira se a imagem está correta')}</span>
          </div>
          <button type="button" onclick="closeVagaImagePreviewModal()" title="Fechar (ESC)" style="width: 34px; height: 34px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.2); background: rgba(255,255,255,0.1); color: #ffffff; font-size: 18px; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">&times;</button>
        </div>

        <div style="width: 100%; background: #0f172a; border: 1px solid rgba(255, 255, 255, 0.15); border-radius: 14px; padding: 8px; display: flex; align-items: center; justify-content: center; box-shadow: 0 25px 60px rgba(0, 0, 0, 0.65); overflow: hidden;">
          <img id="vaga-image-preview-full" src="${escapeHtml(job.image.trim())}" alt="${escapeHtml(titleText)}" style="max-width: 100%; max-height: 72vh; width: auto; height: auto; object-fit: contain; border-radius: 8px; display: block;">
        </div>

        <div style="display: flex; align-items: center; justify-content: center; gap: 10px; flex-wrap: wrap;">
          <button type="button" onclick="document.getElementById('vaga-img-file-${idx}').click()" style="padding: 8px 16px; font-size: 12px; font-weight: 700; border-radius: 8px; cursor: pointer; border: 1px solid rgba(255,255,255,0.25); background: rgba(255,255,255,0.12); color: #ffffff; display: inline-flex; align-items: center; gap: 6px;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            <span>Trocar esta foto</span>
          </button>
          <button type="button" onclick="closeVagaImagePreviewModal()" style="padding: 8px 20px; font-size: 12px; font-weight: 700; border-radius: 8px; cursor: pointer; border: none; background: var(--brand-purple); color: #ffffff; box-shadow: 0 4px 12px rgba(124, 58, 237, 0.4);">
            Está certa (Fechar)
          </button>
        </div>
      </div>
    `;

    backdrop.style.display = 'flex';
  }

  function closeVagaImagePreviewModal() {
    currentPreviewVagaIdx = null;
    const backdrop = document.getElementById('vaga-image-preview-lightbox');
    if (backdrop) {
      backdrop.style.display = 'none';
    }
  }

  function moveVagaItemRow(idx, direction) {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= currentVagasItems.length) return;
    const temp = currentVagasItems[idx];
    currentVagasItems[idx] = currentVagasItems[targetIdx];
    currentVagasItems[targetIdx] = temp;
    renderVagasBuilderRows();
    syncVagasMeta();
  }

  function handleVagaCardDragStart(e, idx) {
    draggedVagaCardIndex = idx;
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/vaga-card-idx', String(idx));
    }
    const card = document.getElementById(`vaga-builder-card-${idx}`);
    if (card) card.style.opacity = '0.55';
  }

  function handleVagaCardDragOver(e, idx) {
    if (draggedVagaCardIndex === null || draggedVagaCardIndex === idx) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    const card = document.getElementById(`vaga-builder-card-${idx}`);
    if (card) {
      card.style.borderColor = 'var(--brand-purple)';
      card.style.boxShadow = '0 0 0 2px rgba(124, 58, 237, 0.15)';
    }
  }

  function handleVagaCardDragLeave(e, idx) {
    if (draggedVagaCardIndex === null) return;
    const card = document.getElementById(`vaga-builder-card-${idx}`);
    if (card) {
      card.style.borderColor = '#cbd5e1';
      card.style.boxShadow = '0 1px 2px rgba(15, 23, 42, 0.03)';
    }
  }

  function handleVagaCardDrop(e, targetIdx) {
    if (draggedVagaCardIndex === null) return;
    e.preventDefault();
    e.stopPropagation();
    const fromIdx = draggedVagaCardIndex;
    draggedVagaCardIndex = null;
    if (fromIdx === targetIdx || fromIdx < 0 || fromIdx >= currentVagasItems.length) {
      renderVagasBuilderRows();
      return;
    }
    const [movedItem] = currentVagasItems.splice(fromIdx, 1);
    currentVagasItems.splice(targetIdx, 0, movedItem);
    renderVagasBuilderRows();
    syncVagasMeta();
  }

  function handleVagaCardDragEnd(e, idx) {
    draggedVagaCardIndex = null;
    const card = document.getElementById(`vaga-builder-card-${idx}`);
    if (card) {
      card.style.opacity = '1';
      card.style.borderColor = '#cbd5e1';
      card.removeAttribute('draggable');
    }
  }

  function handleVagaDragOver(e, idx) {
    if (draggedVagaCardIndex !== null) {
      handleVagaCardDragOver(e, idx);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const dz = document.getElementById(`vaga-img-dropzone-${idx}`);
    if (dz) {
      dz.style.borderColor = 'var(--border-focus)';
      dz.style.backgroundColor = 'rgba(124, 58, 237, 0.06)';
    }
  }

  function handleVagaDragLeave(e, idx) {
    if (draggedVagaCardIndex !== null) {
      handleVagaCardDragLeave(e, idx);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const dz = document.getElementById(`vaga-img-dropzone-${idx}`);
    if (dz) {
      dz.style.borderColor = '#cbd5e1';
      dz.style.backgroundColor = '#f8fafc';
    }
  }

  function handleVagaDrop(e, idx) {
    if (draggedVagaCardIndex !== null) {
      handleVagaCardDrop(e, idx);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    handleVagaDragLeave(e, idx);

    if (!e.dataTransfer) return;

    // 1. Se arrastou arquivo de imagem do computador
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      uploadVagaImageFile(idx, e.dataTransfer.files[0]);
      return;
    }

    // 2. Se arrastou uma imagem externa (de outra aba/site)
    let droppedUrl = '';
    const htmlData = e.dataTransfer.getData('text/html');
    if (htmlData) {
      const match = htmlData.match(/<img[^>]+src=["']([^"']+)["']/i);
      if (match && match[1]) {
        droppedUrl = match[1];
      }
    }
    if (!droppedUrl) {
      droppedUrl = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain') || '';
    }
    droppedUrl = droppedUrl.trim().split('\n')[0].trim();

    if (droppedUrl && (droppedUrl.startsWith('http://') || droppedUrl.startsWith('https://') || droppedUrl.startsWith('data:image/'))) {
      currentVagasItems[idx].image = droppedUrl;
      renderVagasBuilderRows();
      syncVagasMeta();
      showToast(`Imagem externa adicionada na Vaga #${idx + 1}!`);
    } else {
      showToast("Arraste um arquivo de imagem ou uma imagem válida da web.", "error");
    }
  }

  function handleVagaImageUpload(idx, event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    event.target.value = '';
    uploadVagaImageFile(idx, file);
  }

  async function uploadVagaImageFile(idx, file) {
    if (!activeStore) {
      showToast("Selecione ou crie uma loja antes de enviar a imagem.", "error");
      return;
    }
    if (!file.type.startsWith('image/')) {
      showAlert("Arquivo Inválido", "Selecione um arquivo de imagem (PNG, JPG, WEBP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showAlert("Arquivo Muito Grande", "A imagem da vaga deve ter no máximo 5MB.");
      return;
    }

    const statusSpan = document.getElementById(`vaga-upload-status-${idx}`);
    if (statusSpan) statusSpan.textContent = "Enviando imagem...";

    try {
      const fileExt = file.name.split('.').pop();
      const cleanFileName = `vaga-${activeStore}-${Date.now()}-${idx}.${fileExt}`;

      const { error } = await uploadToLogos(cleanFileName, file);

      if (error) throw error;

      const { data: urlData } = supabaseClient
        .storage
        .from('logos')
        .getPublicUrl(cleanFileName);

      if (urlData && urlData.publicUrl) {
        currentVagasItems[idx].image = urlData.publicUrl;
        renderVagasBuilderRows();
        syncVagasMeta();
        if (currentPreviewVagaIdx === idx) {
          openVagaImagePreviewModal(idx);
        }
        showToast(`Imagem da Vaga #${idx + 1} carregada!`);
      }
    } catch (err) {
      console.error("Erro no upload da imagem da vaga:", err);
      showToast("Erro ao enviar imagem da vaga.", "error");
      renderVagasBuilderRows();
    }
  }

  function removeVagaImage(idx) {
    if (!currentVagasItems[idx]) return;
    currentVagasItems[idx].image = '';
    renderVagasBuilderRows();
    syncVagasMeta();
  }

  function addVagaItemRow() {
    currentVagasItems.push({ title: '', image: '', description: '' });
    renderVagasBuilderRows();
    syncVagasMeta();
  }

  function removeVagaItemRow(idx) {
    if (currentVagasItems.length <= 1) {
      currentVagasItems[0] = { title: '', image: '', description: '' };
    } else {
      currentVagasItems.splice(idx, 1);
    }
    renderVagasBuilderRows();
    syncVagasMeta();
  }

  function updateVagaItemField(idx, field, val) {
    if (!currentVagasItems[idx]) return;
    currentVagasItems[idx][field] = val;
    syncVagasMeta();
  }

  function syncVagasMeta() {
    if (selectedIconType !== 'vagas') return;
    const filled = currentVagasItems.filter(j => (j.title && j.title.trim()) || (j.image && j.image.trim()) || (j.description && j.description.trim()));
    const count = filled.length > 0 ? filled.length : currentVagasItems.length;
    const badgeInp = document.getElementById('modal-link-badge');
    const subInp = document.getElementById('modal-link-subtitle');
    const urlInp = document.getElementById('modal-link-url');

    if (badgeInp) {
      const bVal = badgeInp.value.trim();
      if (!bVal || /^\d+\s*VAGAS?$/i.test(bVal) || bVal.toUpperCase() === 'VAGAS') {
        badgeInp.value = count === 1 ? '1 VAGA' : `${count} VAGAS`;
      }
    }

    if (subInp) {
      const sVal = subInp.value.trim();
      const titled = filled.filter(j => j.title && j.title.trim());
      if (!sVal || sVal.startsWith('Vagas:') || sVal === 'Confira nossas vagas abertas e candidate-se' || sVal === 'Envie seu currículo para nossas vagas abertas') {
        subInp.value = titled.length > 0
          ? `Vagas: ${titled.map(j => j.title.trim()).join(' • ')}`
          : 'Confira nossas vagas abertas e candidate-se';
      }
    }

    if (urlInp) {
      urlInp.value = '#vagas';
    }
    updateModalLinkLivePreview();
  }

  function toggleMapModeFields() {
    const mode = document.getElementById('mapa-mode-select').value;
    const addressContainer = document.getElementById('mapa-address-container');
    const urlGroup = document.getElementById('url-field-group');
    const mapHelper = document.getElementById('map-helper-text');
    if (mode === 'modal') {
      if (addressContainer) addressContainer.style.display = 'block';
      if (urlGroup) urlGroup.style.display = 'none';
      if (mapHelper) mapHelper.style.display = 'none';
    } else {
      if (addressContainer) addressContainer.style.display = 'none';
      if (urlGroup) urlGroup.style.display = 'block';
      if (mapHelper) mapHelper.style.display = 'block';
    }
  }

  function syncMapAddress() {
    const address = document.getElementById('mapa-address-input').value.trim();
    const urlInp = document.getElementById('modal-link-url');
    if (urlInp && document.getElementById('mapa-mode-select').value === 'modal') {
      urlInp.value = address;
    }
  }

  // LINK MODAL
  function openLinkModal(index = -1) {
    const title = document.getElementById('modal-link-title');
    const indexInput = document.getElementById('modal-link-index');
    const labelInput = document.getElementById('modal-link-label');
    const urlInput = document.getElementById('modal-link-url');

    indexInput.value = index;

    // Reset helper fields
    document.getElementById('pix-key-type').value = "CPF/CNPJ";
    document.getElementById('pix-key-input').value = "";
    document.getElementById('pix-beneficiary-input').value = "";
    document.getElementById('wa-phone').value = "";
    document.getElementById('wa-message').value = "";
    document.getElementById('email-address').value = "";
    document.getElementById('email-subject').value = "";
    document.getElementById('tel-number').value = "";
    document.getElementById('custom-icon-url').value = "";
    document.getElementById('custom-icon-preview-img').style.display = 'none';
    document.getElementById('custom-icon-preview-img').src = "";
    document.getElementById('custom-icon-preview-placeholder').style.display = 'block';
    document.getElementById('modal-link-badge').value = "";
    document.getElementById('carousel-image-url-input').value = "";
    document.getElementById('carousel-upload-status').textContent = "";
    document.getElementById('vcard-name-input').value = "";
    document.getElementById('vcard-org-input').value = "";
    document.getElementById('vcard-phone-input').value = "";
    document.getElementById('vcard-email-input').value = "";
    document.getElementById('vcard-address-input').value = "";
    document.getElementById('mapa-mode-select').value = "modal";
    document.getElementById('mapa-address-input').value = "";
    document.getElementById('modal-link-highlight').checked = false;
    document.getElementById('cupom-code-input').value = "";
    document.getElementById('cupom-title-input').value = "";
    document.getElementById('cupom-rules-input').value = "";
    initVagasBuilder(null);

    if (index === -1) {
      title.textContent = "Adicionar Link";
      labelInput.value = "";
      document.getElementById('modal-link-subtitle').value = "";
      urlInput.value = "";
      if (document.getElementById('modal-link-active')) {
        document.getElementById('modal-link-active').checked = true;
      }
      document.getElementById('modal-link-schedule-start').value = "";
      document.getElementById('modal-link-schedule-end').value = "";
      const schedDetails = document.getElementById('link-schedule-details');
      if (schedDetails) schedDetails.open = false;
      currentCarouselImages = [];
      renderCarouselThumbnails();
      const radio1 = document.querySelector('input[name="carousel-display-count"][value="1"]');
      if (radio1) radio1.checked = true;
      updateCarouselDisplayPills();
      initScheduleDaysContainer(null);
      selectIcon("fallback");
    } else {
      title.textContent = "Editar Link";
      const link = storeConfig.links[index];
      labelInput.value = link.label;
      document.getElementById('modal-link-subtitle').value = link.subtitle || "";
      urlInput.value = link.url;
      if (document.getElementById('modal-link-active')) {
        document.getElementById('modal-link-active').checked = link.active !== false;
      }
      document.getElementById('modal-link-badge').value = link.badge || "";
      document.getElementById('modal-link-highlight').checked = Boolean(link.highlight);
      document.getElementById('modal-link-schedule-start').value = link.scheduleStart || "";
      document.getElementById('modal-link-schedule-end').value = link.scheduleEnd || "";
      const schedDetails = document.getElementById('link-schedule-details');
      if (schedDetails) schedDetails.open = Boolean(link.scheduleStart || link.scheduleEnd);
      currentCarouselImages = (link.type === 'carousel' && Array.isArray(link.images))
        ? link.images.map((img) => typeof img === 'string' ? { url: img, caption: '' } : { url: img.url, caption: img.caption || '' })
        : [];
      renderCarouselThumbnails();
      const displayCount = link.displayCount || link.visibleCount || 1;
      const radio = document.querySelector(`input[name="carousel-display-count"][value="${displayCount}"]`);
      if (radio) radio.checked = true;
      updateCarouselDisplayPills();
      if (currentCarouselImages.length > 0) {
        document.getElementById('carousel-upload-status').textContent = `${currentCarouselImages.length} foto(s) no carrossel`;
      }

      initScheduleDaysContainer(link.scheduleData || null);

      // Populate helper fields based on icon type
      if (link.image === 'pix' || link.type === 'pix') {
        document.getElementById('pix-key-type').value = link.pixKeyType || 'CPF/CNPJ';
        document.getElementById('pix-key-input').value = link.pixKey || link.url || '';
        document.getElementById('pix-beneficiary-input').value = link.pixBeneficiary || '';
      } else if (link.image === 'cupom' || link.type === 'cupom') {
        const cdata = link.cupomData || {};
        document.getElementById('cupom-code-input').value = cdata.code || '';
        document.getElementById('cupom-title-input').value = cdata.title || '';
        document.getElementById('cupom-rules-input').value = cdata.rules || '';
      } else if (link.image === 'vcard' || link.type === 'vcard') {
        const vdata = link.vcardData || {};
        document.getElementById('vcard-name-input').value = vdata.name || link.label || '';
        document.getElementById('vcard-org-input').value = vdata.org || '';
        document.getElementById('vcard-phone-input').value = maskPhone(vdata.phone || '');
        document.getElementById('vcard-email-input').value = vdata.email || '';
        document.getElementById('vcard-address-input').value = vdata.address || '';
      } else if (link.image === 'vagas' || link.type === 'vagas') {
        initVagasBuilder(link.vagasData || null);
      } else if (link.image === 'mapa') {
        const mode = link.mapMode || (link.url && link.url.includes('<iframe') ? 'iframe' : 'modal');
        document.getElementById('mapa-mode-select').value = mode;
        document.getElementById('mapa-address-input').value = link.address || (mode === 'modal' ? link.url : '');
        toggleMapModeFields();
      } else if (link.image === 'whatsapp') {
        const parsed = parseWhatsAppUrl(link.url);
        document.getElementById('wa-phone').value = maskPhone(parsed.phone);
        document.getElementById('wa-message').value = parsed.message;
      } else if (link.image === 'email') {
        const parsed = parseEmailUrl(link.url);
        document.getElementById('email-address').value = parsed.email;
        document.getElementById('email-subject').value = parsed.subject;
      } else if (link.image === 'telefone') {
        const parsed = parseTelUrl(link.url);
        document.getElementById('tel-number').value = maskPhone(parsed.phone);
      } else if (link.image && (link.image.startsWith("http://") || link.image.startsWith("https://") || link.image.startsWith("data:"))) {
        document.getElementById('custom-icon-url').value = link.image;
        const previewImg = document.getElementById('custom-icon-preview-img');
        previewImg.src = link.image;
        previewImg.style.display = 'block';
        document.getElementById('custom-icon-preview-placeholder').style.display = 'none';
      }
      
      selectIcon(link.image || "fallback");
    }

    filterIconCategory('all');
    clearIconSearch();
    updateModalLinkLivePreview();
    openModalWithGsap('link-modal-backdrop');
  }

  function closeLinkModal() {
    closeModalWithGsap('link-modal-backdrop');
  }

  let currentIconCategory = 'all';

  function filterIconCategory(cat) {
    currentIconCategory = cat || 'all';
    document.querySelectorAll('.icon-category-pill').forEach(btn => {
      if (btn.getAttribute('data-filter') === currentIconCategory) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
    filterIcons();
  }

  function filterIcons() {
    const searchInput = document.getElementById('icon-search-input');
    const clearBtn = document.getElementById('icon-search-clear');
    const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
    
    if (clearBtn) {
      clearBtn.style.display = query.length > 0 ? 'flex' : 'none';
    }

    let visibleCount = 0;
    document.querySelectorAll('.icon-option').forEach(opt => {
      const categoriesStr = opt.getAttribute('data-category') || 'all';
      const categories = categoriesStr.split(',').map(s => s.trim());
      const title = (opt.getAttribute('data-title') || '').toLowerCase();
      const iconKey = (opt.getAttribute('data-icon') || '').toLowerCase();
      const keywords = (opt.getAttribute('data-keywords') || '').toLowerCase();
      
      const matchesCategory = (currentIconCategory === 'all') || categories.includes(currentIconCategory);
      const matchesSearch = !query || title.includes(query) || iconKey.includes(query) || keywords.includes(query);
      
      if (matchesCategory && matchesSearch) {
        opt.style.display = 'flex';
        visibleCount++;
      } else {
        opt.style.display = 'none';
      }
    });

    const emptyState = document.getElementById('icon-empty-state');
    if (emptyState) {
      emptyState.style.display = visibleCount === 0 ? 'block' : 'none';
    }
  }

  // Balão do ícone: perto das bordas da grade, alinha pela borda para não ser cortado
  document.addEventListener('mouseover', function (e) {
    const opt = e.target.closest && e.target.closest('.icon-option');
    if (!opt) return;
    const grid = opt.parentElement.getBoundingClientRect();
    const r = opt.getBoundingClientRect();
    const half = Math.min(110, ((opt.getAttribute('data-title') || '').length * 5.6 + 16) / 2);
    const mid = r.left + r.width / 2;
    opt.classList.toggle('tip-l', mid - half < grid.left);
    opt.classList.toggle('tip-r', mid - half >= grid.left && mid + half > grid.right);
  });

  function clearIconSearch() {
    const searchInput = document.getElementById('icon-search-input');
    if (searchInput) {
      searchInput.value = '';
      filterIcons();
      searchInput.focus();
    }
  }

  function selectIcon(iconName) {
    const isCustomUrl = iconName && (iconName.startsWith("http://") || iconName.startsWith("https://") || iconName.startsWith("data:"));
    
    selectedIconType = iconName;
    
    document.querySelectorAll('.icon-option').forEach(opt => {
      const dataIcon = opt.getAttribute('data-icon');
      if (dataIcon === iconName || (isCustomUrl && dataIcon === 'custom')) {
        opt.classList.add('selected');
      } else {
        opt.classList.remove('selected');
      }
    });

    // Auto-populate link text based on icon clicked
    const labelInput = document.getElementById('modal-link-label');
    const currentVal = labelInput.value.trim().toLowerCase();
    const isDefault = currentVal === "" || ["instagram", "tiktok", "threads", "shopee", "whatsapp", "telegram", "pix", "chave pix", "website", "link", "nossa localização", "como chegar", "cardápio", "ifood", "coleta", "descarga", "catálogo", "catalago", "catálogo web", "catálogo online", "catalago web", "catalago_web", "catalago online", "retirada", "e-mail", "email", "telefone", "ligar", "facebook", "youtube", "linkedin", "pinterest", "kwai", "google", "avalie no google", "avaliações", "personalizado", "ícone personalizado", "construcao", "em construção", "em breve", "horários de atendimento", "horários", "horario", "salvar contato", "salvar contato na agenda", "vagas de emprego", "trabalhe conosco", "vagas", "cupom de desconto", "cupom", "divisor", "título de seção", "seção", "cardápio & pedidos"].includes(currentVal);

    if (isDefault) {
      if (iconName === 'instagram') labelInput.value = "Instagram";
      else if (iconName === 'tiktok') labelInput.value = "TikTok";
      else if (iconName === 'threads') labelInput.value = "Threads";
      else if (iconName === 'whatsapp') labelInput.value = "WhatsApp";
      else if (iconName === 'telegram') labelInput.value = "Telegram";
      else if (iconName === 'pix') labelInput.value = "Chave PIX";
      else if (iconName === 'cupom') labelInput.value = "Cupom de Desconto";
      else if (iconName === 'horario') labelInput.value = "Horários de Atendimento";
      else if (iconName === 'vcard') labelInput.value = "Salvar Contato na Agenda";
      else if (iconName === 'agenda') labelInput.value = "Agendar Horário";
      else if (iconName === 'vagas') labelInput.value = "Vagas de Emprego";
      else if (iconName === 'shopee') labelInput.value = "Shopee";
      else if (iconName === 'mapa') labelInput.value = "Como Chegar";
      else if (iconName === 'comida') labelInput.value = "Cardápio";
      else if (iconName === 'ifood') labelInput.value = "iFood";
      else if (iconName === 'coleta') labelInput.value = "Coleta";
      else if (iconName === 'descarga') labelInput.value = "Catálogo";
      else if (iconName === 'catalago') labelInput.value = "Catálogo";
      else if (iconName === 'catalago_web') labelInput.value = "Catálogo Online";
      else if (iconName === 'retirada') labelInput.value = "Retirada";
      else if (iconName === 'web') labelInput.value = "Website";
      else if (iconName === 'email') labelInput.value = "E-mail";
      else if (iconName === 'telefone') labelInput.value = "Telefone";
      else if (iconName === 'facebook') labelInput.value = "Facebook";
      else if (iconName === 'youtube') labelInput.value = "YouTube";
      else if (iconName === 'linkedin') labelInput.value = "LinkedIn";
      else if (iconName === 'pinterest') labelInput.value = "Pinterest";
      else if (iconName === 'kwai') labelInput.value = "Kwai";
      else if (iconName === 'google_review') labelInput.value = "Avalie no Google";
      else if (iconName === 'construcao') labelInput.value = "Em Construção";
      else if (iconName === 'divisor') labelInput.value = "Cardápio & Pedidos";
      else if (iconName === 'custom') labelInput.value = "Link";
      else if (iconName === 'carousel') labelInput.value = "Fotos";
      else if (iconName === 'fallback') labelInput.value = "Link";
    }

    // Auto-populate badge text if iconName is 'construcao', 'cupom' or 'vagas'
    const badgeInput = document.getElementById('modal-link-badge');
    if (iconName === 'construcao' && badgeInput.value.trim() === "") {
      badgeInput.value = "Em Breve";
    } else if (iconName === 'cupom' && badgeInput.value.trim() === "") {
      badgeInput.value = "PROMO";
    } else if (iconName === 'vagas' && badgeInput.value.trim() === "") {
      badgeInput.value = "2 VAGAS";
    }

    // Show/Hide fields
    const pixFields = document.getElementById('pix-builder-fields');
    const cupomFields = document.getElementById('cupom-builder-fields');
    const horarioFields = document.getElementById('horario-builder-fields');
    const vcardFields = document.getElementById('vcard-builder-fields');
    const vagasFields = document.getElementById('vagas-builder-fields');
    const mapaFields = document.getElementById('mapa-builder-fields');
    const waFields = document.getElementById('whatsapp-builder-fields');
    const emailFields = document.getElementById('email-builder-fields');
    const telFields = document.getElementById('telefone-builder-fields');
    const customIconFields = document.getElementById('custom-icon-fields');
    const subtitleGroup = document.getElementById('subtitle-field-group');
    const urlGroup = document.getElementById('url-field-group');
    const badgeGroup = document.getElementById('badge-field-group');
    const schedDetails = document.getElementById('link-schedule-details');
    const urlInput = document.getElementById('modal-link-url');
    const mapHelper = document.getElementById('map-helper-text');

    if (iconName === 'divisor') {
      labelInput.placeholder = "Ex: Cardápio & Delivery / Contatos";
      if (subtitleGroup) subtitleGroup.style.display = 'none';
      if (urlGroup) urlGroup.style.display = 'none';
      if (badgeGroup) badgeGroup.style.display = 'none';
      if (schedDetails) schedDetails.style.display = 'none';
    } else {
      labelInput.placeholder = "ex: Instagram Oficial";
      if (subtitleGroup) subtitleGroup.style.display = 'block';
      if (urlGroup) urlGroup.style.display = 'block';
      if (badgeGroup) badgeGroup.style.display = 'block';
      if (schedDetails) schedDetails.style.display = 'block';
    }

    // Handle builders and URL readonly status
    if (iconName === 'agenda') {
      urlInput.value = getBookingPublicUrl();
    }
    if (iconName === 'whatsapp' || iconName === 'email' || iconName === 'telefone' || iconName === 'pix' || iconName === 'horario' || iconName === 'vcard' || iconName === 'agenda' || iconName === 'vagas' || iconName === 'cupom' || iconName === 'divisor') {
      urlInput.setAttribute('readonly', 'true');
      urlInput.style.backgroundColor = 'var(--bg-light)';
      urlInput.style.cursor = 'not-allowed';
    } else {
      urlInput.removeAttribute('readonly');
      urlInput.style.backgroundColor = 'var(--panel-white)';
      urlInput.style.cursor = 'text';
    }

    if (horarioFields) horarioFields.style.display = (iconName === 'horario') ? 'flex' : 'none';
    if (cupomFields) {
      cupomFields.style.display = (iconName === 'cupom') ? 'flex' : 'none';
      if (iconName === 'cupom') syncCupomLabel();
    }
    if (vcardFields) vcardFields.style.display = (iconName === 'vcard') ? 'flex' : 'none';
    if (vagasFields) {
      vagasFields.style.display = (iconName === 'vagas') ? 'flex' : 'none';
      if (iconName === 'vagas') syncVagasMeta();
    }
    if (mapaFields) {
      mapaFields.style.display = (iconName === 'mapa') ? 'flex' : 'none';
      if (iconName === 'mapa') toggleMapModeFields();
    }

    // Show/Hide PIX fields
    if (pixFields) {
      if (iconName === 'pix') {
        pixFields.style.display = 'flex';
        generatePixUrl();
      } else {
        pixFields.style.display = 'none';
      }
    }

    // Show/Hide WhatsApp fields
    if (iconName === 'whatsapp') {
      waFields.style.display = 'flex';
      generateWhatsAppUrl();
    } else {
      waFields.style.display = 'none';
    }

    // Show/Hide Email fields
    if (iconName === 'email') {
      emailFields.style.display = 'flex';
      generateEmailUrl();
    } else {
      emailFields.style.display = 'none';
    }

    // Show/Hide Telefone fields
    if (iconName === 'telefone') {
      telFields.style.display = 'flex';
      generateTelUrl();
    } else {
      telFields.style.display = 'none';
    }

    // Show/Hide Custom Icon fields
    if (iconName === 'custom' || isCustomUrl) {
      customIconFields.style.display = 'flex';
      const customUrlInput = document.getElementById('custom-icon-url');
      if (isCustomUrl) {
        customUrlInput.value = iconName;
      } else {
        if (!customUrlInput.value.startsWith('http')) {
          customUrlInput.value = '';
        }
        selectedIconType = customUrlInput.value.trim() || 'fallback';
      }
      previewCustomIcon();
    } else {
      customIconFields.style.display = 'none';
    }

    if (iconName === 'mapa') {
      mapHelper.style.display = (document.getElementById('mapa-mode-select').value === 'iframe') ? 'block' : 'none';
    } else {
      mapHelper.style.display = 'none';
    }

    // Show/Hide PDF Upload helper
    const pdfFields = document.getElementById('pdf-upload-container');
    if (pdfFields) {
      if (iconName === 'catalago' || iconName === 'catalago_web') {
        pdfFields.style.display = 'flex';
        document.getElementById('pdf-upload-status').textContent = "Nenhum arquivo enviado";
        document.getElementById('pdf-upload-status').style.color = "var(--text-muted)";
      } else {
        pdfFields.style.display = 'none';
      }
    }

    // Show/Hide Photo carousel helper
    const carouselFields = document.getElementById('carousel-upload-container');
    if (carouselFields) {
      carouselFields.style.display = (iconName === 'carousel') ? 'flex' : 'none';
    }

    const isCarousel = iconName === 'carousel';
    const isSpecialLink = iconName === 'horario' || iconName === 'vcard' || iconName === 'vagas' || iconName === 'cupom' || (iconName === 'mapa' && document.getElementById('mapa-mode-select').value === 'modal');
    const labelGroup = document.getElementById('label-field-group');
    if (labelGroup) labelGroup.style.display = isCarousel ? 'none' : 'block';
    if (subtitleGroup) subtitleGroup.style.display = (isCarousel || iconName === 'divisor') ? 'none' : 'block';
    if (urlGroup) urlGroup.style.display = (isCarousel || isSpecialLink || iconName === 'divisor') ? 'none' : 'block';
    if (badgeGroup) badgeGroup.style.display = (isCarousel || iconName === 'divisor') ? 'none' : 'block';

    checkSocialBarSuggestion(iconName);
    updateModalLinkLivePreview();
  }

  // SOCIAL BAR & LINKS INTERCONNECTION
  function getSocialBarLink(network) {
    let val = '';
    const elem = document.getElementById('social-' + network);
    if (elem && elem.value.trim()) {
      val = elem.value.trim();
    } else if (storeConfig && storeConfig.socialLinks && storeConfig.socialLinks[network]) {
      val = storeConfig.socialLinks[network].trim();
    }
    if (!val) return '';

    if (network === 'instagram') {
      if (val.startsWith('http://') || val.startsWith('https://')) return val;
      const handle = val.replace(/^@/, '').trim();
      return `https://instagram.com/${handle}`;
    }
    if (network === 'tiktok') {
      if (val.startsWith('http://') || val.startsWith('https://')) return val;
      const handle = val.startsWith('@') ? val : `@${val}`;
      return `https://tiktok.com/${handle}`;
    }
    if (network === 'facebook') {
      if (val.startsWith('http://') || val.startsWith('https://')) return val;
      return `https://facebook.com/${val.replace(/^@/, '').trim()}`;
    }
    if (network === 'youtube') {
      if (val.startsWith('http://') || val.startsWith('https://')) return val;
      const handle = val.startsWith('@') ? val : (val.includes('/') ? val : `@${val}`);
      return `https://youtube.com/${handle}`;
    }
    if (network === 'threads') {
      if (val.startsWith('http://') || val.startsWith('https://')) return val;
      const handle = val.startsWith('@') ? val : `@${val}`;
      return `https://threads.net/${handle}`;
    }
    if (network === 'whatsapp') {
      return val;
    }
    return val;
  }

  let activeSocialSuggestion = { network: '', value: '' };

  function checkSocialBarSuggestion(iconName) {
    const suggBox = document.getElementById('social-sync-suggestion');
    const suggVal = document.getElementById('social-sync-val');
    const waSuggBox = document.getElementById('whatsapp-sync-suggestion');
    const waSuggVal = document.getElementById('whatsapp-sync-val');
    const urlInput = document.getElementById('modal-link-url');
    const waPhoneInput = document.getElementById('wa-phone');

    const socialNetworks = ['instagram', 'tiktok', 'youtube', 'facebook', 'threads'];

    if (iconName === 'whatsapp') {
      if (suggBox) suggBox.style.display = 'none';
      const waVal = getSocialBarLink('whatsapp');
      if (waVal) {
        activeSocialSuggestion = { network: 'whatsapp', value: waVal };
        if (waSuggVal) waSuggVal.textContent = waVal;
        if (waSuggBox) waSuggBox.style.display = 'flex';
        // Auto-fill wa-phone if empty
        if (waPhoneInput && !waPhoneInput.value.trim()) {
          const rawDigits = waVal.replace(/\D/g, '');
          const phoneClean = rawDigits.startsWith('55') && rawDigits.length >= 12 ? rawDigits.slice(2) : rawDigits;
          waPhoneInput.value = maskPhone(phoneClean || waVal);
          generateWhatsAppUrl();
        }
      } else {
        if (waSuggBox) waSuggBox.style.display = 'none';
      }
      return;
    }

    if (waSuggBox) waSuggBox.style.display = 'none';

    if (socialNetworks.includes(iconName)) {
      const socialLink = getSocialBarLink(iconName);
      if (socialLink) {
        activeSocialSuggestion = { network: iconName, value: socialLink };
        if (suggVal) suggVal.textContent = socialLink;
        if (suggBox) suggBox.style.display = 'flex';
        
        // Auto-fill URL if empty or default '#'
        if (urlInput && (!urlInput.value || urlInput.value === '#' || urlInput.value.trim() === '')) {
          urlInput.value = socialLink;
        }
      } else {
        if (suggBox) suggBox.style.display = 'none';
      }
    } else {
      if (suggBox) suggBox.style.display = 'none';
    }
  }

  function applySocialSuggestion() {
    if (!activeSocialSuggestion.value) return;
    const urlInput = document.getElementById('modal-link-url');
    if (urlInput) {
      urlInput.value = activeSocialSuggestion.value;
      showToast('Link da Barra de Redes aplicado!');
    }
  }

  function applyWhatsAppSocialSuggestion() {
    if (!activeSocialSuggestion.value) return;
    const waPhoneInput = document.getElementById('wa-phone');
    if (waPhoneInput) {
      const rawDigits = activeSocialSuggestion.value.replace(/\D/g, '');
      const phoneClean = rawDigits.startsWith('55') && rawDigits.length >= 12 ? rawDigits.slice(2) : rawDigits;
      waPhoneInput.value = maskPhone(phoneClean || activeSocialSuggestion.value);
      generateWhatsAppUrl();
      showToast('Número do WhatsApp aplicado!');
    }
  }

  function syncLinkToSocialBar(iconName, linkUrl, linkData) {
    if (!iconName) return;
    const netMap = {
      'instagram': 'social-instagram',
      'whatsapp': 'social-whatsapp',
      'tiktok': 'social-tiktok',
      'youtube': 'social-youtube',
      'facebook': 'social-facebook',
      'threads': 'social-threads'
    };
    const inputId = netMap[iconName];
    if (!inputId) return;

    const inputEl = document.getElementById(inputId);
    if (!inputEl) return;

    if (!storeConfig.socialLinks) storeConfig.socialLinks = {};

    let valToSync = linkUrl;
    if (iconName === 'whatsapp') {
      const waPhone = document.getElementById('wa-phone');
      if (waPhone && waPhone.value.trim()) {
        valToSync = waPhone.value.trim();
      }
    }

    if (valToSync && valToSync !== '#' && !inputEl.value.trim()) {
      inputEl.value = valToSync;
      storeConfig.socialLinks[iconName] = valToSync;
    }
  }

  function importSocialLinksToLinkList() {
    const social = storeConfig.socialLinks || {};
    const networks = [
      { key: 'whatsapp', label: 'WhatsApp', icon: 'whatsapp' },
      { key: 'instagram', label: 'Instagram', icon: 'instagram' },
      { key: 'tiktok', label: 'TikTok', icon: 'tiktok' },
      { key: 'youtube', label: 'YouTube', icon: 'youtube' },
      { key: 'facebook', label: 'Facebook', icon: 'facebook' },
      { key: 'threads', label: 'Threads', icon: 'threads' }
    ];

    if (!storeConfig.links) storeConfig.links = [];
    let addedCount = 0;

    networks.forEach(net => {
      const rawVal = (document.getElementById('social-' + net.key)?.value || social[net.key] || '').trim();
      if (!rawVal) return;

      const formattedUrl = getSocialBarLink(net.key);
      const alreadyExists = storeConfig.links.some(l => (l.image === net.icon || l.label.toLowerCase() === net.label.toLowerCase()));

      if (!alreadyExists && formattedUrl) {
        let finalUrl = formattedUrl;
        if (net.key === 'whatsapp') {
          const rawDigits = rawVal.replace(/\D/g, '');
          const phoneWith55 = rawDigits.startsWith('55') ? rawDigits : `55${rawDigits}`;
          finalUrl = `https://wa.me/${phoneWith55}`;
        }

        storeConfig.links.push({
          id: 'lnk_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 4),
          label: net.label,
          subtitle: '',
          url: finalUrl,
          image: net.icon,
          badge: '',
          highlight: false
        });
        addedCount++;
      }
    });

    if (addedCount > 0) {
      renderLinksList();
      triggerAutosave();
      showToast(`${addedCount} link(s) da Barra de Redes foram adicionados à lista!`);
    } else {
      const hasAny = networks.some(n => Boolean((document.getElementById('social-' + n.key)?.value || social[n.key] || '').trim()));
      if (!hasAny) {
        showAlert('Barra de Redes Vazia', 'Preencha suas redes sociais na aba "Aparência" -> "Barra de Redes Sociais" antes de importar.');
      } else {
        showToast('Todas as suas redes da barra já estão na lista de links!');
      }
    }
  }

  function syncCupomLabel() {
    const code = document.getElementById('cupom-code-input').value.trim();
    const title = document.getElementById('cupom-title-input').value.trim();
    const labelInp = document.getElementById('modal-link-label');
    const badgeInp = document.getElementById('modal-link-badge');
    const urlInp = document.getElementById('modal-link-url');
    if (labelInp && (!labelInp.value || labelInp.value === 'Cupom de Desconto' || labelInp.value.startsWith('Cupom '))) {
      labelInp.value = code ? `Cupom ${code}` : 'Cupom de Desconto';
    }
    if (title && badgeInp && (!badgeInp.value || badgeInp.value === 'PROMO' || badgeInp.value.includes('%'))) {
      badgeInp.value = (title.includes('OFF') || title.includes('%')) ? title.split(' ')[0] : 'PROMO';
    }
    if (urlInp) {
      urlInp.value = code ? `#cupom-${code}` : '#';
    }
  }

  function generatePixUrl() {
    const key = document.getElementById('pix-key-input').value.trim();
    const urlInput = document.getElementById('modal-link-url');
    if (urlInput) {
      urlInput.value = key;
    }
  }

  function maskPhone(value) {
    let digits = value.replace(/\D/g, '');
    if (digits.length > 13) {
      digits = digits.slice(0, 13);
    }
    
    if (digits.length <= 11) {
      if (digits.length > 6) {
        return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
      } else if (digits.length > 2) {
        return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
      } else if (digits.length > 0) {
        return `(${digits}`;
      }
    } else {
      const cc = digits.slice(0, 2);
      const ddd = digits.slice(2, 4);
      const rest = digits.slice(4);
      
      if (rest.slice(5).length > 0) {
        return `+${cc} (${ddd}) ${rest.slice(0, 5)}-${rest.slice(5)}`;
      } else if (rest.length > 0) {
        return `+${cc} (${ddd}) ${rest}`;
      } else {
        return `+${cc} (${ddd}`;
      }
    }
    return digits;
  }

  function handlePhoneInput(input) {
    input.value = maskPhone(input.value);
    generateWhatsAppUrl();
  }

  function generateWhatsAppUrl() {
    const phone = document.getElementById('wa-phone').value.replace(/\D/g, '');
    const message = encodeURIComponent(document.getElementById('wa-message').value);
    const urlField = document.getElementById('modal-link-url');
    if (phone) {
      let fullPhone = phone;
      // Prepend country code '55' if it's missing (length 10 or 11)
      if (phone.length === 10 || phone.length === 11) {
        fullPhone = '55' + phone;
      }
      urlField.value = `https://wa.me/${fullPhone}${message ? '?text=' + message : ''}`;
    } else {
      urlField.value = '';
    }
  }

  function parseWhatsAppUrl(url) {
    let phone = "";
    let message = "";
    try {
      if (url.includes('wa.me/')) {
        const parts = url.split('wa.me/');
        if (parts[1]) {
          const subparts = parts[1].split('?');
          phone = subparts[0].replace(/\D/g, '');
          if (subparts[1] && subparts[1].includes('text=')) {
            const params = new URLSearchParams(subparts[1]);
            message = params.get('text') || "";
          }
        }
      }
    } catch(e) {
      console.error("Error parsing WhatsApp URL:", e);
    }
    return { phone, message };
  }

  function parseEmailUrl(url) {
    let email = "";
    let subject = "";
    try {
      if (url.startsWith('mailto:')) {
        const mailtoPart = url.slice(7); // remove 'mailto:'
        const parts = mailtoPart.split('?');
        email = parts[0];
        if (parts[1]) {
          const params = new URLSearchParams(parts[1]);
          subject = params.get('subject') || "";
        }
      } else if (url.includes('@')) {
        email = url;
      }
    } catch(e) {
      console.error("Error parsing Email URL:", e);
    }
    return { email, subject };
  }

  function generateEmailUrl() {
    const email = document.getElementById('email-address').value.trim();
    const subject = encodeURIComponent(document.getElementById('email-subject').value.trim());
    const urlField = document.getElementById('modal-link-url');
    if (email) {
      urlField.value = `mailto:${email}${subject ? '?subject=' + subject : ''}`;
    } else {
      urlField.value = '';
    }
  }

  function parseTelUrl(url) {
    let phone = "";
    try {
      if (url.startsWith('tel:')) {
        phone = url.slice(4).replace(/\D/g, '');
      } else {
        phone = url.replace(/\D/g, '');
      }
    } catch(e) {
      console.error("Error parsing Tel URL:", e);
    }
    return { phone };
  }

  function handleTelInput(input) {
    input.value = maskPhone(input.value);
    generateTelUrl();
  }

  function generateTelUrl() {
    const phone = document.getElementById('tel-number').value.replace(/\D/g, '');
    const urlField = document.getElementById('modal-link-url');
    if (phone) {
      urlField.value = `tel:${phone}`;
    } else {
      urlField.value = '';
    }
  }

  function previewCustomIcon() {
    const url = document.getElementById('custom-icon-url').value.trim();
    const previewImg = document.getElementById('custom-icon-preview-img');
    const previewPlaceholder = document.getElementById('custom-icon-preview-placeholder');
    const isUrl = url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:");
    
    if (isUrl) {
      previewImg.src = url;
      previewImg.style.display = 'block';
      previewPlaceholder.style.display = 'none';
      selectedIconType = url;
    } else {
      previewImg.style.display = 'none';
      previewPlaceholder.style.display = 'block';
      selectedIconType = 'fallback'; // fallback if no valid URL
    }
  }

  function initCustomIconDropzone() {
    const dropzone = document.getElementById('custom-icon-dropzone');
    if (!dropzone) return;

    dropzone.addEventListener('click', () => {
      document.getElementById('custom-icon-file-input').click();
    });

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.style.borderColor = 'var(--border-focus)';
      dropzone.style.backgroundColor = '#f1f5f9';
    });

    dropzone.addEventListener('dragleave', () => {
      dropzone.style.borderColor = '#cbd5e1';
      dropzone.style.backgroundColor = 'var(--panel-white)';
    });

    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.style.borderColor = '#cbd5e1';
      dropzone.style.backgroundColor = 'var(--panel-white)';
      
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        const file = e.dataTransfer.files[0];
        uploadCustomIconFile(file);
      }
    });
  }

  function handleCustomIconUpload(event) {
    if (event.target.files && event.target.files.length > 0) {
      const file = event.target.files[0];
      uploadCustomIconFile(file);
    }
  }

  async function uploadCustomIconFile(file) {
    if (!activeStore) {
      showToast("Selecione ou crie uma loja antes de enviar um ícone.", "error");
      return;
    }
    
    if (!file.type.startsWith('image/')) {
      showAlert("Arquivo Inválido", "Por favor, selecione apenas arquivos de imagem comuns (PNG, JPG, WEBP, SVG).");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showAlert("Arquivo Muito Grande", "O ícone personalizado deve ter no máximo 2MB.");
      return;
    }

    const dropzone = document.getElementById('custom-icon-dropzone');
    const label = document.getElementById('custom-icon-upload-label');
    
    dropzone.style.pointerEvents = 'none';
    label.textContent = "Enviando ícone...";
    
    try {
      const fileExt = file.name.split('.').pop();
      const cleanFileName = `custom-icon-${activeStore}-${Date.now()}.${fileExt}`;
      
      const { data, error } = await uploadToLogos(cleanFileName, file);

      if (error) throw error;

      const { data: urlData } = supabaseClient
        .storage
        .from('logos')
        .getPublicUrl(cleanFileName);

      if (urlData && urlData.publicUrl) {
        document.getElementById('custom-icon-url').value = urlData.publicUrl;
        previewCustomIcon();
        showToast("Ícone personalizado carregado!");
      }
    } catch (err) {
      console.error("Error uploading custom icon:", err);
      showToast("Erro no envio do ícone.", "error");
    } finally {
      dropzone.style.pointerEvents = 'auto';
      label.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg><span>Clique ou arraste uma imagem aqui</span>';
    }
  }

  let activeBgTab = 'solid'; // 'solid' | 'gradient' | 'image'

  function switchBgTab(tabName, silent = false) {
    activeBgTab = tabName;
    document.querySelectorAll('.bg-tab-btn').forEach(btn => {
      if (btn.getAttribute('data-tab') === tabName) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    document.querySelectorAll('.bg-tab-content').forEach(content => {
      if (content.id === `bg-content-${tabName}`) {
        content.classList.add('active');
      } else {
        content.classList.remove('active');
      }
    });

    // Update state and trigger save
    if (storeConfig) {
      storeConfig.bgType = tabName;
      if (!silent) {
        triggerAutosave();
      }
    }
  }

  function handleBgSolidChange(val) {
    if (storeConfig) {
      storeConfig.bgColor = val;
      triggerAutosave();
    }
  }

  function handleBgGradientChange(val) {
    if (storeConfig) {
      storeConfig.bgGradient = val;
      triggerAutosave();
    }
  }

  function selectBgGradient(val) {
    document.getElementById('store-bg-gradient').value = val;
    if (storeConfig) {
      storeConfig.bgGradient = val;
      triggerAutosave();
    }
    
    // Add visual selected border to preset options
    document.querySelectorAll('.gradient-preset-option').forEach(preset => {
      if (preset.getAttribute('onclick').includes(val)) {
        preset.style.borderColor = 'var(--border-focus)';
      } else {
        preset.style.borderColor = 'transparent';
      }
    });
  }

  function handleBgImageUrlChange(val) {
    if (storeConfig) {
      storeConfig.bgImageUrl = val;
      triggerAutosave();
    }
    const previewImg = document.getElementById('bg-image-preview-img');
    const previewPlaceholder = document.getElementById('bg-image-preview-placeholder');
    if (val.startsWith('http') || val.startsWith('data:')) {
      previewImg.src = val;
      previewImg.style.display = 'block';
      previewPlaceholder.style.display = 'none';
    } else {
      previewImg.style.display = 'none';
      previewPlaceholder.style.display = 'block';
    }
  }

  function handleBgBlurChange(val) {
    if (storeConfig) {
      storeConfig.bgBlur = parseInt(val);
      triggerAutosave();
    }
  }

  function handleBgOverlayChange(val) {
    if (storeConfig) {
      storeConfig.bgOverlay = parseFloat(val);
      triggerAutosave();
    }
  }

  function handleBgSizeChange(val) {
    if (storeConfig) {
      storeConfig.bgSize = val;
      triggerAutosave();
    }
    const zoomContainer = document.getElementById('bg-zoom-container');
    if (zoomContainer) {
      zoomContainer.style.display = val === 'custom' ? 'block' : 'none';
    }
  }

  function handleBgZoomChange(val) {
    if (storeConfig) {
      storeConfig.bgZoom = parseInt(val);
      triggerAutosave();
    }
  }

  function handleBgPositionXChange(val) {
    if (storeConfig) {
      storeConfig.bgPositionX = parseInt(val);
      triggerAutosave();
    }
  }

  function handleBgPositionYChange(val) {
    if (storeConfig) {
      storeConfig.bgPositionY = parseInt(val);
      triggerAutosave();
    }
  }

  function handleBgRepeatChange(val) {
    if (storeConfig) {
      storeConfig.bgRepeat = val;
      triggerAutosave();
    }
  }

  function handleBgParallaxChange(val) {
    if (storeConfig) {
      storeConfig.bgParallax = val;
      triggerAutosave();
    }
  }

  function handleBtnOpacityChange(val) {
    if (storeConfig) {
      storeConfig.btnOpacity = parseInt(val);
      triggerAutosave();
    }
  }

  function handleBtnRadiusChange(val) {
    if (storeConfig) {
      storeConfig.btnBorderRadius = val;
      triggerAutosave();
    }
  }

  function initBgImageDropzone() {
    const dropzone = document.getElementById('bg-image-dropzone');
    if (!dropzone) return;

    dropzone.addEventListener('click', () => {
      document.getElementById('bg-image-file-input').click();
    });

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.style.borderColor = 'var(--border-focus)';
      dropzone.style.backgroundColor = '#f1f5f9';
    });

    dropzone.addEventListener('dragleave', () => {
      dropzone.style.borderColor = '#cbd5e1';
      dropzone.style.backgroundColor = 'var(--panel-white)';
    });

    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.style.borderColor = '#cbd5e1';
      dropzone.style.backgroundColor = 'var(--panel-white)';
      
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        const file = e.dataTransfer.files[0];
        uploadBgImageFile(file);
      }
    });
  }

  function handleBgImageUpload(event) {
    if (event.target.files && event.target.files.length > 0) {
      const file = event.target.files[0];
      uploadBgImageFile(file);
    }
  }

  async function uploadBgImageFile(file) {
    if (!activeStore) {
      showToast("Selecione ou crie uma loja antes de enviar a imagem de fundo.", "error");
      return;
    }
    
    if (!file.type.startsWith('image/')) {
      showAlert("Arquivo Inválido", "Por favor, selecione apenas arquivos de imagem comuns (PNG, JPG, WEBP).");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showAlert("Arquivo Muito Grande", "A imagem de fundo deve ter no máximo 10MB para não comprometer o tempo de carregamento da página.");
      return;
    }

    const dropzone = document.getElementById('bg-image-dropzone');
    const label = document.getElementById('bg-image-upload-label');
    
    dropzone.style.pointerEvents = 'none';
    label.textContent = "Enviando imagem...";
    
    try {
      const fileExt = file.name.split('.').pop();
      const cleanFileName = `bg-${activeStore}-${Date.now()}.${fileExt}`;
      
      const { data, error } = await uploadToLogos(cleanFileName, file);

      if (error) throw error;

      const { data: urlData } = supabaseClient
        .storage
        .from('logos')
        .getPublicUrl(cleanFileName);

      if (urlData && urlData.publicUrl) {
        document.getElementById('store-bg-image-url').value = urlData.publicUrl;
        handleBgImageUrlChange(urlData.publicUrl);
        showToast("Imagem de fundo carregada!");
      }
    } catch (err) {
      console.error("Error uploading background image:", err);
      showToast("Erro no envio da imagem.", "error");
    } finally {
      dropzone.style.pointerEvents = 'auto';
      label.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg><span>Clique ou arraste uma imagem aqui</span>';
    }
  }

  function togglePasswordVisibility() {
    const pwdInput = document.getElementById('login-password');
    const openEye = document.getElementById('eye-icon-open');
    const closedEye = document.getElementById('eye-icon-closed');
    if (!pwdInput || !openEye || !closedEye) return;
    
    if (pwdInput.type === 'password') {
      pwdInput.type = 'text';
      openEye.style.display = 'none';
      closedEye.style.display = 'block';
    } else {
      pwdInput.type = 'password';
      openEye.style.display = 'block';
      closedEye.style.display = 'none';
    }
  }

  function submitLinkModal() {
    const index = parseInt(document.getElementById('modal-link-index').value);
    const label = document.getElementById('modal-link-label').value.trim();
    const subtitle = document.getElementById('modal-link-subtitle').value.trim();
    let url = document.getElementById('modal-link-url').value.trim();
    const badge = document.getElementById('modal-link-badge').value.trim();

    if (selectedIconType === 'carousel' && currentCarouselImages.length === 0) {
      showAlert("Faltam Fotos", "Adicione pelo menos uma foto para o carrossel (do computador ou por link).");
      return;
    }

    if (!label || (selectedIconType !== 'divisor' && selectedIconType !== 'construcao' && selectedIconType !== 'carousel' && selectedIconType !== 'pix' && selectedIconType !== 'horario' && selectedIconType !== 'vcard' && selectedIconType !== 'vagas' && selectedIconType !== 'cupom' && !url)) {
      showAlert("Campos Incompletos", "Por favor, preencha o título e a URL do link.");
      return;
    }

    if (selectedIconType === 'vagas') {
      const channel = document.getElementById('vagas-channel-select')?.value || 'email';
      const email = (document.getElementById('vagas-email-input')?.value || '').trim();
      const phone = (document.getElementById('vagas-phone-input')?.value || '').trim();
      if (channel === 'email' && !email) {
        showAlert("E-mail Obrigatório", "Informe o endereço de e-mail para onde os candidatos devem enviar o currículo.");
        return;
      }
      if (channel === 'whatsapp' && !phone) {
        showAlert("WhatsApp Obrigatório", "Informe o número do WhatsApp para onde os candidatos devem enviar a candidatura.");
        return;
      }
      const validJobs = currentVagasItems.filter(j => (j.title && j.title.trim()) || (j.image && j.image.trim()) || (j.description && j.description.trim()));
      if (validJobs.length === 0) {
        showAlert("Nenhuma Vaga Cadastrada", "Adicione pelo menos uma vaga (com imagem ou título) antes de salvar.");
        return;
      }
    }

    // Automatically prepend https:// if it is a standard web URL and lacks a protocol
    if (url && !/^https?:\/\//i.test(url) && !/^mailto:/i.test(url) && !/^tel:/i.test(url) && !/^javascript:/i.test(url) && !url.startsWith('#')) {
      url = 'https://' + url;
    }

    const scheduleStart = document.getElementById('modal-link-schedule-start').value.trim();
    const scheduleEnd = document.getElementById('modal-link-schedule-end').value.trim();
    const highlight = document.getElementById('modal-link-highlight').checked;
    const active = document.getElementById('modal-link-active') ? document.getElementById('modal-link-active').checked : true;

    let existingId = null;
    if (index !== -1 && storeConfig.links && storeConfig.links[index] && storeConfig.links[index].id) {
      existingId = storeConfig.links[index].id;
    }
    const linkId = existingId || ('lnk_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 4));

    const linkData = {
      id: linkId,
      label: label,
      subtitle: subtitle,
      url: url || '#',
      image: selectedIconType,
      badge: badge,
      highlight: highlight,
      active: active
    };

    if (scheduleStart) linkData.scheduleStart = scheduleStart;
    if (scheduleEnd) linkData.scheduleEnd = scheduleEnd;

    if (selectedIconType === 'divisor') {
      linkData.type = 'section';
      linkData.url = '#';
    } else if (selectedIconType === 'pix') {
      linkData.type = 'pix';
      linkData.pixKeyType = document.getElementById('pix-key-type').value;
      linkData.pixKey = document.getElementById('pix-key-input').value.trim();
      linkData.pixBeneficiary = document.getElementById('pix-beneficiary-input').value.trim();
      linkData.url = linkData.pixKey;
    } else if (selectedIconType === 'cupom') {
      linkData.type = 'cupom';
      const code = document.getElementById('cupom-code-input').value.trim() || 'PROMO10';
      linkData.cupomData = {
        code: code,
        title: document.getElementById('cupom-title-input').value.trim() || label,
        rules: document.getElementById('cupom-rules-input').value.trim()
      };
      linkData.url = `#cupom-${code}`;
    } else if (selectedIconType === 'horario') {
      linkData.type = 'horario';
      linkData.scheduleData = getScheduleFromBuilder();
      linkData.url = '#';
    } else if (selectedIconType === 'agenda') {
      linkData.type = 'agenda';
      linkData.url = getBookingPublicUrl();
    } else if (selectedIconType === 'vcard') {
      linkData.type = 'vcard';
      linkData.vcardData = {
        name: document.getElementById('vcard-name-input').value.trim() || label,
        org: document.getElementById('vcard-org-input').value.trim(),
        phone: document.getElementById('vcard-phone-input').value.trim(),
        email: document.getElementById('vcard-email-input').value.trim(),
        address: document.getElementById('vcard-address-input').value.trim(),
        url: window.location.origin + '/' + (activeStore || '')
      };
      linkData.url = '#';
    } else if (selectedIconType === 'vagas') {
      linkData.type = 'vagas';
      const validJobs = currentVagasItems
        .filter(j => (j.title && j.title.trim()) || (j.image && j.image.trim()) || (j.description && j.description.trim()))
        .map((j, idx) => ({
          title: (j.title && j.title.trim()) ? j.title.trim() : `Vaga #${idx + 1}`,
          image: (j.image || '').trim(),
          description: (j.description || '').trim()
        }));
      linkData.vagasData = {
        channel: document.getElementById('vagas-channel-select')?.value || 'email',
        email: (document.getElementById('vagas-email-input')?.value || '').trim(),
        phone: (document.getElementById('vagas-phone-input')?.value || '').trim(),
        intro: (document.getElementById('vagas-intro-input')?.value || '').trim(),
        jobs: validJobs
      };
      linkData.url = '#vagas';
    } else if (selectedIconType === 'mapa') {
      linkData.mapMode = document.getElementById('mapa-mode-select').value;
      linkData.address = document.getElementById('mapa-address-input').value.trim();
      if (linkData.mapMode === 'modal') {
        linkData.url = linkData.address || '#';
      }
    } else if (selectedIconType === 'carousel') {
      linkData.type = 'carousel';
      linkData.images = [...currentCarouselImages];
      const selectedRadio = document.querySelector('input[name="carousel-display-count"]:checked');
      linkData.displayCount = selectedRadio ? parseInt(selectedRadio.value) : 1;
    }

    if (index === -1) {
      storeConfig.links.push(linkData);
    } else {
      storeConfig.links[index] = linkData;
    }

    syncLinkToSocialBar(selectedIconType, url, linkData);

    closeLinkModal();
    renderLinksList();
    showToast(index === -1 ? "Link adicionado!" : "Link atualizado!");
    triggerAutosave(true); // Instant save on link submit
  }

  // STORE BACKUP & RESTORE
  function exportStoreBackup() {
    if (!activeStore || !storeConfig) {
      showToast("Nenhuma loja ativa selecionada para exportar.", "error");
      return;
    }

    const backupData = {
      version: "1.0",
      exportedAt: new Date().toISOString(),
      storeId: activeStore,
      config: JSON.parse(JSON.stringify(storeConfig))
    };

    const jsonStr = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeStore}_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast("Backup exportado com sucesso!");
  }

  let pendingImportConfig = null;

  function openImportBackupModal() {
    if (!activeStore) {
      showToast("Selecione ou crie uma loja antes de restaurar um backup.", "error");
      return;
    }
    pendingImportConfig = null;
    document.getElementById('backup-file-input').value = "";
    document.getElementById('backup-preview-info').style.display = "none";
    document.getElementById('backup-preview-info').innerHTML = "";
    document.getElementById('confirm-import-backup-btn').disabled = true;
    openModalWithGsap('import-backup-backdrop');
  }

  function closeImportBackupModal() {
    closeModalWithGsap('import-backup-backdrop');
  }

  function handleBackupFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        let configToRestore = null;
        let originalStore = "";

        if (parsed.config && typeof parsed.config === 'object') {
          configToRestore = parsed.config;
          originalStore = parsed.storeId || "";
        } else if (parsed.links || parsed.title || parsed.bgColor) {
          configToRestore = parsed;
        }

        if (!configToRestore) {
          throw new Error("Formato de arquivo inválido.");
        }

        pendingImportConfig = configToRestore;
        const infoEl = document.getElementById('backup-preview-info');
        const numLinks = (configToRestore.links && configToRestore.links.length) || 0;
        infoEl.innerHTML = `
          <div style="display: flex; align-items: center; gap: 6px; font-weight: 700; margin-bottom: 4px;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0284c7" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
            <span>Backup Carregado</span>
          </div>
          • Título da Loja: <strong>${escapeHtml(configToRestore.title || activeStore)}</strong><br>
          • Total de Links: <strong>${numLinks} link(s)</strong><br>
          ${originalStore ? `• Loja Original: <code>${escapeHtml(originalStore)}</code><br>` : ''}
          <span style="display: block; margin-top: 4px; color: #0284c7;">Clique em "Restaurar Dados" abaixo para aplicar e salvar na loja atual (<code>${escapeHtml(activeStore)}</code>).</span>
        `;
        infoEl.style.display = "block";
        document.getElementById('confirm-import-backup-btn').disabled = false;
      } catch (err) {
        console.error("Erro ao ler JSON de backup:", err);
        showAlert("Arquivo Inválido", "O arquivo selecionado não contém um formato de backup válido do LinkVi.");
        document.getElementById('confirm-import-backup-btn').disabled = true;
      }
    };
    reader.readAsText(file);
  }

  async function confirmImportBackup() {
    if (!pendingImportConfig || !activeStore) return;

    try {
      // Preserve existing statistics if already present
      const currentStats = storeConfig.stats || { views: 0, clicks: {} };
      if (!pendingImportConfig.stats || Object.keys(pendingImportConfig.stats).length === 0) {
        pendingImportConfig.stats = currentStats;
      }

      // Ensure every link has an ID
      if (pendingImportConfig.links && Array.isArray(pendingImportConfig.links)) {
        pendingImportConfig.links.forEach((l, idx) => {
          if (!l.id) {
            l.id = 'lnk_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 4) + '_' + idx;
          }
        });
      }

      storeConfig = pendingImportConfig;
      populateFormFromConfig();
      renderLinksList();
      updatePreviewIframe();
      sendConfigToPreview();
      loadAnalyticsData();
      closeImportBackupModal();
      showToast("Configurações restauradas com sucesso!");
      triggerAutosave(true);
    } catch(err) {
      console.error("Erro ao restaurar backup:", err);
      showToast("Erro ao restaurar backup.", "error");
    }
  }

  // Barra lateral compacta (1025–1279px) mostra só ícones: aí o nome da
  // seção vira dica ao passar o mouse. Nas outras larguras o texto já aparece.
  (function syncSidebarTooltips() {
    const mq = window.matchMedia('(min-width: 1025px) and (max-width: 1279px)');
    const apply = () => document.querySelectorAll('.gm-item[data-label]').forEach((btn) => {
      if (mq.matches) btn.title = btn.dataset.label; else btn.removeAttribute('title');
    });
    apply();
    if (mq.addEventListener) mq.addEventListener('change', apply); else mq.addListener(apply);
  })();
