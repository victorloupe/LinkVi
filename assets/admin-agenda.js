// ============================================================================
// LinksVi — Painel: aba "Agenda"
// ----------------------------------------------------------------------------
// Aparece no menu quando a loja tem um link "Agendar Horário".
//   • Pedidos   → aprovar ou recusar pedidos novos (a loja aprova cada um).
//   • Semana    → todos os horários da semana, bloqueios e ações rápidas.
//   • Configurar→ profissionais, serviços, horário de funcionamento e regras.
// A configuração fica em storeConfig.booking (salva junto com a loja).
// Os agendamentos ficam nas tabelas do Supabase (ver supabase_agenda.sql) e só
// são lidos/alterados por funções que exigem a senha da loja.
// Usa do admin.js: activeStore, storeConfig, supabaseClient, ensureCurrentPassword,
// currentUserPasswordCache, triggerAutosave, showToast, showConfirm, escapeHtml,
// getBookingPublicUrl, switchMainTab.
// ============================================================================

  const AG_TZ_OFFSET = '-03:00'; // America/Sao_Paulo
  const AG_WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const AG_WD_LONG = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const AG_MON = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const AG_COLORS = ['#b45309', '#334155', '#7c3aed', '#0f766e', '#be123c', '#1d4ed8'];
  const AG_STATUS = {
    pendente:   { txt: 'Aguardando', cls: 'pend' },
    confirmado: { txt: 'Confirmado', cls: 'ok' },
    concluido:  { txt: 'Concluído',  cls: 'ok' },
    recusado:   { txt: 'Recusado',   cls: 'off' },
    cancelado:  { txt: 'Cancelado',  cls: 'off' },
    faltou:     { txt: 'Faltou',     cls: 'warn' }
  };

  const AG = {
    view: 'pedidos',
    weekOffset: 0,
    proFilter: 'all',
    statusFilter: 'ok', // ok = confirmados | wait = aguardando | cancel = cancelados | all = todos
    bookings: [],
    blocks: [],
    loading: false,
    loadedKey: '',
    error: null,        // null | 'setup' | 'senha' | texto
    pendingCount: 0,
    acted: {},          // id -> status recém-aplicado (para mostrar "avisar no WhatsApp")
    staff: null,        // pro_id -> { phone, last_login_at } (acessos à "Minha agenda"); null = não carregado
    staffErr: null,
    staffEdit: null,    // pro_id com o formulário de acesso aberto
    blockForm: false,
    store: null,
    pollTimer: null
  };

  // ---------------------------------------------------------------- datas (fuso da loja)
  const agPad = (n) => (n < 10 ? '0' : '') + n;
  const agHm = (m) => agPad(Math.floor(m / 60)) + ':' + agPad(m % 60);
  const agToMin = (t) => { const p = String(t || '').split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); };
  const agYmdUTC = (d) => d.getUTCFullYear() + '-' + agPad(d.getUTCMonth() + 1) + '-' + agPad(d.getUTCDate());
  const agToday = () => agYmdUTC(new Date(Date.now() - 3 * 3600e3));
  const agAddDays = (k, n) => { const d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return agYmdUTC(d); };
  const agDow = (k) => new Date(k + 'T12:00:00Z').getUTCDay();
  const agDay = (k) => +k.slice(8, 10);
  const agMon = (k) => +k.slice(5, 7) - 1;
  const agInstant = (k, m) => Date.parse(k + 'T00:00:00' + AG_TZ_OFFSET) + m * 60000;
  const agLocal = (iso) => { const d = new Date(Date.parse(iso) - 3 * 3600e3); return { key: agYmdUTC(d), m: d.getUTCHours() * 60 + d.getUTCMinutes() }; };
  const agWeekStart = (off) => { const t = agToday(); return agAddDays(t, -((agDow(t) + 6) % 7) + off * 7); };
  const agNiceDate = (k) => AG_WD_LONG[agDow(k)].toLowerCase() + ', ' + agDay(k) + ' de ' + AG_MON[agMon(k)];
  const agDigits = (s) => String(s || '').replace(/\D/g, '');
  const agEsc = (s) => (typeof escapeHtml === 'function' ? escapeHtml(s == null ? '' : String(s)) : String(s == null ? '' : s));
  function agPhoneFmt(d) {
    d = agDigits(d);
    if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return d;
  }
  // Máscara enquanto digita: (11) 9 0000-0000 → "(11) 90000-0000"
  function agMaskPhone(v) {
    const d = agDigits(v).slice(0, 11);
    if (!d) return '';
    if (d.length <= 2) return '(' + d;
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  }
  function agAgo(iso) {
    const min = Math.round((Date.now() - Date.parse(iso)) / 60000);
    if (min < 1) return 'agora';
    if (min < 60) return `há ${min} min`;
    const h = Math.round(min / 60);
    if (h < 24) return `há ${h} h`;
    const d = Math.round(h / 24);
    return d === 1 ? 'ontem' : `há ${d} dias`;
  }
  const agUid = (p) => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  // ---------------------------------------------------------------- configuração
  function agHasAgendaLink() {
    return (storeConfig && Array.isArray(storeConfig.links)) && storeConfig.links.some((l) => l && (l.image === 'agenda' || l.type === 'agenda'));
  }
  function agDefaultHours() {
    const h = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
    const sd = storeConfig && storeConfig.scheduleData;
    let fromStore = false;
    if (sd && typeof sd === 'object') {
      for (let d = 0; d <= 6; d++) {
        const day = sd[d] || sd[String(d)];
        if (day && day.enabled) {
          const ivs = (day.intervals && day.intervals.length ? day.intervals : [{ open: day.open, close: day.close }])
            .filter((iv) => iv && iv.open && iv.close).map((iv) => [iv.open, iv.close]);
          if (ivs.length) { h[d] = ivs.slice(0, 2); fromStore = true; }
        }
      }
    }
    if (!fromStore) {
      for (let d = 1; d <= 5; d++) h[d] = [['09:00', '12:00'], ['13:00', '18:00']];
      h[6] = [['09:00', '13:00']];
    }
    return h;
  }
  function agCfg() {
    if (!storeConfig.booking || typeof storeConfig.booking !== 'object') {
      const svcId = agUid('svc');
      storeConfig.booking = {
        enabled: true,
        pros: [{ id: agUid('pro'), name: (storeConfig.title || 'Profissional').slice(0, 30), color: AG_COLORS[0], services: [svcId], active: true }],
        services: [{ id: svcId, name: 'Atendimento', minutes: 30, price: 0 }],
        hours: agDefaultHours(),
        step: 30,
        minNoticeMin: 120,
        maxWeeks: 4,
        whatsapp: ''
      };
    }
    const c = storeConfig.booking;
    c.pros = Array.isArray(c.pros) ? c.pros : [];
    c.services = Array.isArray(c.services) ? c.services : [];
    c.hours = c.hours || {};
    return c;
  }
  function agSave() { if (typeof triggerAutosave === 'function') triggerAutosave(); }
  function agActivePros() { return agCfg().pros.filter((p) => p.active !== false && p.name); }
  function agStoreWa() {
    const c = agCfg();
    const d = agDigits(c.whatsapp || (storeConfig.socialLinks || {}).whatsapp || '');
    return d ? ((d.length === 10 || d.length === 11) ? '55' + d : d) : '';
  }
  function agReadiness() {
    const c = agCfg(), issues = [];
    const pros = agActivePros();
    if (!pros.length) issues.push('Cadastre pelo menos um profissional.');
    if (!c.services.filter((s) => s.name).length) issues.push('Cadastre pelo menos um serviço.');
    if (pros.length && !pros.some((p) => (p.services || []).length)) issues.push('Marque quais serviços cada profissional faz.');
    const anyOpen = (h) => h && Object.keys(h).some((d) => (h[d] || []).length);
    if (!pros.some((p) => anyOpen(p.hours && typeof p.hours === 'object' ? p.hours : c.hours))) issues.push('Abra pelo menos um dia no horário de atendimento.');
    if (c.enabled === false) issues.push('A agenda está fechada para novos pedidos.');
    return issues;
  }

  // ---------------------------------------------------------------- menu
  function syncAgendaTab() {
    const btn = document.getElementById('main-tab-btn-agenda');
    if (!btn) return;
    if (AG.store !== activeStore) {
      AG.store = activeStore; AG.bookings = []; AG.blocks = []; AG.loadedKey = ''; AG.pendingCount = 0; AG.acted = {}; AG.error = null; AG.staff = null; AG.staffErr = null; AG.staffEdit = null;
      agBadge();
      if (activeStore && agHasAgendaLink() && currentUserPasswordCache) agLoad(true);
    }
    const show = !!activeStore && agHasAgendaLink();
    if (btn.hidden === show) {
      btn.hidden = !show;
      // "Editor" passa a ficar logo abaixo da Agenda
      const nav = document.getElementById('main-tabs-bar');
      const label = nav && nav.parentNode ? Array.from(nav.parentNode.querySelectorAll('.side-label')).find((l) => l.textContent === 'Editor') : null;
      const appBtn = document.getElementById('main-tab-btn-appearance');
      if (label && appBtn) {
        if (show) appBtn.parentNode.insertBefore(label, appBtn);
        else nav.parentNode.insertBefore(label, nav);
      }
      if (show && !storeConfig.booking) { agCfg(); }
    }
    if (!show && btn.classList.contains('active') && typeof switchMainTab === 'function') switchMainTab('links');
  }
  function agBadge() {
    const b = document.getElementById('ag-nav-badge');
    if (!b) return;
    b.hidden = !AG.pendingCount;
    b.textContent = AG.pendingCount > 9 ? '9+' : String(AG.pendingCount);
  }

  function agendaOnShow() {
    agCfg();
    agRender();
    if (AG.view !== 'config') agLoad(false);
    clearInterval(AG.pollTimer);
    AG.pollTimer = setInterval(() => {
      const panel = document.getElementById('tab-panel-agenda');
      if (!panel || panel.classList.contains('tab-panel-hidden')) { clearInterval(AG.pollTimer); return; }
      if (document.visibilityState === 'visible' && currentUserPasswordCache && AG.view !== 'config') agLoad(true);
    }, 60000);
  }

  // ---------------------------------------------------------------- dados
  function agErrText(error) {
    const msg = (error && (error.message || error.details)) || '';
    if (/nao_autorizado/.test(msg)) return 'senha';
    if (error && (error.code === 'PGRST202' || error.code === '42883' || error.code === '42P01') || /Could not find the function|does not exist/i.test(msg)) return 'setup';
    return msg || 'Erro ao falar com o servidor.';
  }
  async function agLoad(quiet) {
    if (!activeStore || !supabaseClient) return;
    let pwd = currentUserPasswordCache;
    if (!pwd) {
      if (quiet) return;
      pwd = await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha para ver a agenda:');
      if (!pwd) { AG.error = 'senha'; agRender(); return; }
    }
    const wk = agWeekStart(AG.weekOffset);
    const from = new Date(agInstant(wk, 0)).toISOString();
    const to = new Date(agInstant(agAddDays(wk, 7), 0)).toISOString();
    const key = activeStore + '|' + wk;
    if (!quiet) { AG.loading = true; if (AG.loadedKey !== key) agRender(); }
    try {
      const [b, k] = await Promise.all([
        supabaseClient.rpc('booking_admin_list', { p_store_id: activeStore, p_password: pwd, p_from: from, p_to: to }),
        supabaseClient.rpc('booking_admin_blocks', { p_store_id: activeStore, p_password: pwd, p_from: from, p_to: to })
      ]);
      const err = b.error || k.error;
      if (err) {
        AG.error = agErrText(err);
        if (AG.error === 'senha') currentUserPasswordCache = null;
      } else {
        AG.error = null;
        AG.bookings = b.data || [];
        AG.blocks = k.data || [];
        AG.loadedKey = key;
        AG.pendingCount = AG.bookings.filter((x) => x.status === 'pendente' && Date.parse(x.starts_at) > Date.now()).length;
        agBadge();
      }
    } catch (e) {
      AG.error = 'Sem conexão com o servidor.';
    }
    AG.loading = false;
    const panel = document.getElementById('tab-panel-agenda');
    if (panel && !panel.classList.contains('tab-panel-hidden') && !(quiet && AG.view === 'config')) agRender();
  }
  async function agSetStatus(id, status) {
    const pwd = await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha para alterar o agendamento:');
    if (!pwd) return false;
    const { error } = await supabaseClient.rpc('booking_admin_set_status', { p_store_id: activeStore, p_password: pwd, p_id: id, p_status: status });
    if (error) {
      const t = agErrText(error);
      if (t === 'senha') currentUserPasswordCache = null;
      showToast(t === 'senha' ? 'Senha incorreta.' : /horario_ocupado/.test(error.message || '') ? 'Esse horário já está ocupado por outro agendamento.' : 'Não foi possível alterar agora.', 'error');
      return false;
    }
    const row = AG.bookings.find((x) => x.id === id);
    if (row) row.status = status;
    AG.acted[id] = status;
    AG.pendingCount = AG.bookings.filter((x) => x.status === 'pendente' && Date.parse(x.starts_at) > Date.now()).length;
    agBadge();
    return true;
  }

  // ---------------------------------------------------------------- acessos dos profissionais
  function agStaffUrl() { return getBookingPublicUrl().replace(/agendar(?=(\.html)?(\?|$))/, 'equipe'); }
  async function agLoadStaff() {
    if (!activeStore || !supabaseClient || AG.staffLoading) return;
    const pwd = currentUserPasswordCache || await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha para ver os acessos da equipe:');
    if (!pwd) return;
    AG.staffLoading = true;
    const { data, error } = await supabaseClient.rpc('booking_admin_staff_list', { p_store_id: activeStore, p_password: pwd });
    AG.staffLoading = false;
    if (error) { AG.staffErr = agErrText(error); if (AG.staffErr === 'senha') currentUserPasswordCache = null; AG.staff = {}; }
    else { AG.staffErr = null; AG.staff = {}; (data || []).forEach((r) => { AG.staff[r.pro_id] = r; }); }
    if (AG.view === 'config') agRenderKeepScroll();
  }
  function agRenderKeepScroll() { const y = window.scrollY; agRender(); window.scrollTo(0, y); }
  const AG_STAFF_ERR = {
    telefone_invalido: 'Telefone inválido. Use DDD + número.',
    pin_invalido: 'O PIN precisa ter de 4 a 6 números.',
    telefone_em_uso: 'Esse telefone já é o acesso de outro profissional.'
  };
  function agStaffBlock(p) {
    if (AG.staffErr === 'setup') return '<p class="ag-muted">Para liberar acessos, rode o supabase_agenda.sql no Supabase.</p>';
    if (AG.staff === null) return '<p class="ag-muted">Carregando acesso…</p>';
    const st = AG.staff[p.id];
    const editing = AG.staffEdit === p.id;
    let html = '';
    const first = agEsc(String(p.name || 'O profissional').split(' ')[0]);
    if (st && !editing) {
      const seen = st.last_login_at ? 'Entrou ' + agAgo(st.last_login_at) : 'Ainda não entrou';
      html = `<div class="ag-acc">
        <span class="ag-acc-ico${st.last_login_at ? ' is-on' : ''}">${AG_ICON.phone}</span>
        <div class="ag-acc-txt"><b>${agEsc(agPhoneFmt(st.phone))}</b><small>${seen} · vê só a própria agenda</small></div>
        <div class="ag-acc-actions">
          <button type="button" class="ag-btn ag-btn--wa ag-btn--sm" data-act="staff-share">${AG_ICON.wa}Enviar link</button>
          <button type="button" class="ag-btn ag-btn--ghost ag-btn--sm" data-act="staff-copy">${AG_ICON.copy}Copiar</button>
          <details class="lk-more ag-more"><summary class="ag-icon-btn" aria-label="Mais opções de acesso">${AG_ICON.more}</summary><div class="lk-menu">
            <button type="button" data-act="staff-edit">Trocar PIN ou telefone</button>
            <button type="button" class="is-danger" data-act="staff-remove">Remover acesso</button>
          </div></details>
        </div>
      </div>`;
    } else if (!editing) {
      html = `<div class="ag-acc-empty">
        <p>${first} pode ter a agenda dele no celular: vê só os próprios horários, aprova pedidos e bloqueia horários. Dá para instalar como app.</p>
        <button type="button" class="ag-btn ag-btn--ghost ag-btn--sm" data-act="staff-edit">${AG_ICON.lock}Liberar acesso</button>
      </div>`;
    }
    if (editing) {
      html += `<form class="ag-acc-form" data-act="staff-form" data-pro-id="${agEsc(p.id)}">
        <label><span>Telefone de ${agEsc(p.name || 'profissional')}</span><input name="phone" class="ag-input" inputmode="tel" autocomplete="off" value="${st ? agEsc(agPhoneFmt(st.phone)) : ''}" maxlength="15" placeholder="(11) 90000-0000" required></label>
        <label><span>PIN (4 a 6 números)</span><input name="pin" class="ag-input" inputmode="numeric" autocomplete="new-password" maxlength="6" pattern="\\d{4,6}" placeholder="${st ? 'Vazio = mantém o atual' : 'Ex.: 2580'}"${st ? '' : ' required'}></label>
        <div class="ag-acc-btns"><button type="submit" class="ag-btn ag-btn--sm">${st ? 'Salvar' : 'Liberar acesso'}</button><button type="button" class="ag-btn ag-btn--ghost ag-btn--sm" data-act="staff-cancel">Cancelar</button></div>
        <p class="ag-hint">Ele entra em <b>${agEsc(agStaffUrl().replace(/^https?:\/\//, ''))}</b> com esse telefone e PIN, e vê só a agenda dele.</p>
      </form>`;
    }
    return html;
  }

  // ---------------------------------------------------------------- WhatsApp para o cliente
  function agWaToCustomer(b, kind) {
    let d = agDigits(b.customer_phone);
    if (d.length === 10 || d.length === 11) d = '55' + d;
    const first = String(b.customer_name || '').trim().split(' ')[0];
    const w = agLocal(b.starts_at);
    const when = agNiceDate(w.key) + ' às ' + agHm(w.m);
    const shop = storeConfig.title || 'a loja';
    const pro = agActivePros().length > 1 ? ' com ' + b.pro_name : '';
    let msg = `Olá, ${first}! `;
    if (kind === 'confirmado') msg += `Seu horário de ${b.service_name}${pro} está confirmado para ${when}. Até lá! — ${shop}`;
    else if (kind === 'recusado') msg += `Infelizmente não conseguimos atender ${b.service_name} em ${when}. Que tal escolher outro horário? ${getBookingPublicUrl()}`;
    else if (kind === 'cancelado') msg += `Precisamos cancelar seu horário de ${b.service_name} em ${when}. Desculpe! Escolha outro horário aqui: ${getBookingPublicUrl()}`;
    else msg += `Sobre seu horário de ${b.service_name} em ${when}: `;
    return `https://wa.me/${d}?text=${encodeURIComponent(msg)}`;
  }

  // ---------------------------------------------------------------- render
  const AG_ICON = {
    wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.5-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.6-.1 1.2Z"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    open: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14 21 3"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18h2"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11Z"/></svg>'
  };

  // "Seg a sex 09:00–12:00, 13:00–18:00 · Sáb 09:00–13:00" (agrupa dias seguidos iguais)
  function agHoursSummary(hours) {
    const order = [1, 2, 3, 4, 5, 6, 0];
    const txt = (d) => ((hours || {})[d] || []).filter((iv) => iv && iv[0] && iv[1]).map((iv) => iv[0] + '–' + iv[1]).join(', ');
    const groups = [];
    order.forEach((d) => {
      const t = txt(d); if (!t) return;
      const g = groups[groups.length - 1];
      if (g && g.t === t && order.indexOf(g.to) === order.indexOf(d) - 1) g.to = d; else groups.push({ from: d, to: d, t });
    });
    if (!groups.length) return 'Nenhum dia aberto';
    const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
    return groups.map((g) => {
      const span = g.from === g.to ? cap(AG_WD[g.from])
        : cap(AG_WD[g.from]) + (order.indexOf(g.to) - order.indexOf(g.from) === 1 ? ' e ' : ' a ') + AG_WD[g.to];
      return `<span><b>${span}</b> ${g.t}</span>`;
    }).join('');
  }

  function agProCard(p, i, c, svcs) {
    const own = !!(p.hours && typeof p.hours === 'object');
    const on = p.active !== false;
    const nSvc = svcs.filter((s) => (p.services || []).indexOf(s.id) >= 0).length;
    const initials = (String(p.name || '?').match(/\b\w/g) || ['?']).slice(0, 2).join('').toUpperCase();
    return `
      <div class="ag-pro${on ? '' : ' is-off'}" data-i="${i}">
        <div class="ag-pro-top">
          <span class="ag-av" style="background:${agEsc(p.color || AG_COLORS[i % AG_COLORS.length])}">${agEsc(initials)}</span>
          <div class="ag-pro-id">
            <input class="ag-pro-name" data-pro="name" value="${agEsc(p.name)}" placeholder="Nome do profissional" maxlength="30" aria-label="Nome do profissional">
            <small>${on ? 'Recebendo agendamentos' : 'Pausado: não aparece para os clientes'}${svcs.length ? ` · ${nSvc} de ${svcs.length} serviço${svcs.length > 1 ? 's' : ''}` : ''}</small>
          </div>
          <label class="ag-pro-on" title="${on ? 'Pausar agendamentos' : 'Voltar a atender'}"><span>Atendendo</span><input type="checkbox" class="ag-switch" data-pro="active"${on ? ' checked' : ''}></label>
          <button type="button" class="ag-icon-btn" data-act="del-pro" title="Remover profissional" aria-label="Remover profissional">${AG_ICON.x}</button>
        </div>

        <div class="ag-pro-sec">
          <div class="ag-pro-lbl">Serviços</div>
          <div class="ag-chips" role="group" aria-label="Serviços que ${agEsc(p.name)} faz">
            ${svcs.length ? svcs.map((s) => `<button type="button" class="ag-chip" data-act="pro-svc" data-svc-id="${agEsc(s.id)}" aria-pressed="${(p.services || []).indexOf(s.id) >= 0}">${agEsc(s.name || 'Sem nome')}</button>`).join('') : '<span class="ag-muted">Cadastre os serviços acima.</span>'}
          </div>
        </div>

        <div class="ag-pro-sec">
          <div class="ag-pro-lbl">Horário</div>
          <div class="ag-pro-val">
            <div class="ag-tog" role="group" aria-label="Horário de ${agEsc(p.name)}">
              <button type="button" data-act="pro-hours" data-mode="store" aria-pressed="${!own}">Igual ao da loja</button>
              <button type="button" data-act="pro-hours" data-mode="own" aria-pressed="${own}">Horário próprio</button>
            </div>
            ${own ? agHoursEditor(p.hours, i) : `<div class="ag-hsum">${agHoursSummary(c.hours)}</div>`}
          </div>
        </div>

        <div class="ag-pro-sec">
          <div class="ag-pro-lbl">Agenda no celular</div>
          <div class="ag-pro-val">${agStaffBlock(p)}</div>
        </div>
      </div>`;
  }

  function agRender() {
    const root = document.getElementById('agenda-root');
    if (!root) return;
    const c = agCfg();
    const url = getBookingPublicUrl();
    const issues = agReadiness();
    const pend = AG.pendingCount;
    root.innerHTML = `
      <section class="panel-card ag-head">
        <div class="ag-head-top">
          <div>
            <h2 class="ag-h">Agenda</h2>
            <p class="ag-sub">${issues.length ? '<span class="ag-dot is-warn"></span>Falta configurar' : c.enabled === false ? '<span class="ag-dot is-off"></span>Fechada para novos pedidos' : '<span class="ag-dot"></span>Recebendo pedidos pela sua página'}</p>
          </div>
          <div class="ag-link">
            <span class="ag-link-url" title="${agEsc(url)}">${agEsc(url.replace(/^https?:\/\//, ''))}</span>
            <button type="button" class="ag-icon-btn" data-act="copy-url" title="Copiar link da agenda" aria-label="Copiar link da agenda">${AG_ICON.copy}</button>
            <a class="ag-icon-btn" href="${agEsc(url)}" target="_blank" rel="noopener" title="Abrir a tela de agendamento" aria-label="Abrir a tela de agendamento">${AG_ICON.open}</a>
          </div>
        </div>
        <div class="ag-seg" role="tablist" aria-label="Seções da agenda">
          <button type="button" role="tab" data-view="pedidos" aria-selected="${AG.view === 'pedidos'}">Pedidos${pend ? `<b>${pend}</b>` : ''}</button>
          <button type="button" role="tab" data-view="semana" aria-selected="${AG.view === 'semana'}">Semana</button>
          <button type="button" role="tab" data-view="config" aria-selected="${AG.view === 'config'}">Configurar${issues.length ? '<i class="ag-warn-dot" aria-label="pendências"></i>' : ''}</button>
        </div>
      </section>
      <section class="panel-card ag-body">${AG.view === 'config' ? agRenderConfig() : agRenderDataView()}</section>`;
  }

  function agRenderDataView() {
    if (AG.error === 'setup') {
      return `<div class="ag-empty">${AG_ICON.lock}<b>Falta ativar a agenda no banco de dados</b><p>Abra o Supabase → SQL Editor, cole o conteúdo do arquivo <code>supabase_agenda.sql</code> e clique em Run. Depois volte aqui e atualize.</p><button type="button" class="ag-btn" data-act="reload">Já rodei, atualizar</button></div>`;
    }
    if (AG.error === 'senha') {
      return `<div class="ag-empty">${AG_ICON.lock}<b>Confirme sua senha para ver os agendamentos</b><p>Os dados dos seus clientes ficam protegidos pela senha da loja.</p><button type="button" class="ag-btn" data-act="reload">Digitar senha</button></div>`;
    }
    if (AG.error) {
      return `<div class="ag-empty">${AG_ICON.inbox}<b>Não foi possível carregar</b><p>${agEsc(AG.error)}</p><button type="button" class="ag-btn" data-act="reload">Tentar de novo</button></div>`;
    }
    if (AG.loading && !AG.loadedKey) return `<div class="ag-empty"><span class="ag-spin"></span><p>Carregando agenda…</p></div>`;
    return AG.view === 'pedidos' ? agRenderRequests() : agRenderWeek();
  }

  function agDateBlock(key) {
    return `<div class="ag-date"><small>${AG_WD[agDow(key)]}</small><b>${agDay(key)}</b><small>${AG_MON[agMon(key)]}</small></div>`;
  }

  function agRenderRequests() {
    const now = Date.now();
    const list = AG.bookings
      .filter((b) => Date.parse(b.starts_at) > now && (b.status === 'pendente' || AG.acted[b.id]))
      .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
    if (!list.length) {
      return `<div class="ag-empty">${AG_ICON.inbox}<b>Nenhum pedido esperando</b><p>Quando um cliente pedir um horário pela sua página, ele aparece aqui para você aprovar.</p>${agReadiness().length ? '<button type="button" class="ag-btn" data-view="config">Terminar de configurar</button>' : `<button type="button" class="ag-btn ag-btn--ghost" data-view="semana">Ver a semana</button>`}</div>`;
    }
    const multi = agActivePros().length > 1;
    return `<div class="ag-list-head"><h3>${list.filter((b) => b.status === 'pendente').length} pedido(s) para aprovar</h3><button type="button" class="ag-link-btn" data-act="reload">Atualizar</button></div>
      <div class="ag-reqs">${list.map((b) => {
        const s = agLocal(b.starts_at), e = agLocal(b.ends_at);
        const done = AG.acted[b.id];
        const st = AG_STATUS[b.status] || { txt: b.status, cls: 'off' };
        const actions = b.status === 'pendente'
          ? `<button type="button" class="ag-btn" data-act="status" data-id="${agEsc(b.id)}" data-status="confirmado">Aprovar</button>
             <button type="button" class="ag-btn ag-btn--ghost" data-act="status" data-id="${agEsc(b.id)}" data-status="recusado">Recusar</button>
             <a class="ag-icon-btn ag-wa" href="${agEsc(agWaToCustomer(b, 'duvida'))}" target="_blank" rel="noopener" title="Conversar no WhatsApp" aria-label="Conversar no WhatsApp">${AG_ICON.wa}</a>`
          : `<span class="ag-pill is-${st.cls}">${st.txt}</span>
             <a class="ag-btn ag-btn--wa" href="${agEsc(agWaToCustomer(b, done))}" target="_blank" rel="noopener">${AG_ICON.wa}Avisar ${agEsc(String(b.customer_name).split(' ')[0])}</a>`;
        return `<article class="ag-req${done ? ' is-done' : ''}">
          ${agDateBlock(s.key)}
          <div class="ag-req-main">
            <div class="ag-req-time">${agHm(s.m)}–${agHm(e.m)} · ${agEsc(b.service_name)}${multi ? ` <span>com ${agEsc(b.pro_name)}</span>` : ''}</div>
            <div class="ag-req-who"><b>${agEsc(b.customer_name)}</b> · ${agEsc(agPhoneFmt(b.customer_phone))}</div>
            <div class="ag-req-meta">Pedido ${agAgo(b.created_at)}</div>
          </div>
          <div class="ag-req-act">${actions}</div>
        </article>`;
      }).join('')}</div>`;
  }

  const AG_STATUS_FILTER = {
    ok: { label: 'Confirmados', st: ['confirmado', 'concluido', 'faltou'] },
    wait: { label: 'Aguardando', st: ['pendente'] },
    cancel: { label: 'Cancelados', st: ['cancelado', 'recusado'] },
    all: { label: 'Todos', st: null }
  };
  function agWeekSum(n, active) {
    const f = AG.statusFilter;
    if (f === 'cancel') return n ? `${n} cancelado(s) ou recusado(s) nesta semana` : 'Nenhum cancelamento nesta semana';
    if (f === 'wait') return n ? `${n} pedido(s) aguardando aprovação nesta semana` : 'Nenhum pedido aguardando nesta semana';
    if (f === 'all') return n ? `${n} agendamento(s) nesta semana, de todas as situações` : 'Nenhum agendamento nesta semana';
    return n ? `${n} horário(s) confirmado(s) nesta semana` : 'Nenhum horário confirmado nesta semana';
  }
  function agRenderWeek() {
    const wk = agWeekStart(AG.weekOffset), end = agAddDays(wk, 6), today = agToday();
    const pros = agActivePros();
    const multi = pros.length > 1;
    const inWeek = (iso) => { const k = agLocal(iso).key; return k >= wk && k <= end; };
    const byPro = (pid) => AG.proFilter === 'all' || pid === AG.proFilter || pid == null;
    const sf = AG_STATUS_FILTER[AG.statusFilter] || AG_STATUS_FILTER.ok;
    const bookings = AG.bookings.filter((b) => inWeek(b.starts_at) && byPro(b.pro_id) && (!sf.st || sf.st.indexOf(b.status) >= 0));
    const blocks = AG.statusFilter === 'cancel' ? [] : AG.blocks.filter((k) => byPro(k.pro_id));
    const active = bookings.filter((b) => b.status === 'pendente' || b.status === 'confirmado').length;

    let html = `<div class="ag-week-bar">
        <div class="ag-week-nav">
          <button type="button" class="ag-icon-btn" data-act="week" data-d="-1" aria-label="Semana anterior">${AG_ICON.left}</button>
          <b>${agDay(wk)} ${AG_MON[agMon(wk)]} – ${agDay(end)} ${AG_MON[agMon(end)]}</b>
          <button type="button" class="ag-icon-btn" data-act="week" data-d="1" aria-label="Próxima semana">${AG_ICON.right}</button>
          ${AG.weekOffset !== 0 ? '<button type="button" class="ag-link-btn" data-act="week" data-d="0">Hoje</button>' : ''}
        </div>
        <div class="ag-week-tools">
          <select class="ag-select" data-act="status-filter" aria-label="Filtrar por situação">${Object.keys(AG_STATUS_FILTER).map((k) => `<option value="${k}"${AG.statusFilter === k ? ' selected' : ''}>${AG_STATUS_FILTER[k].label}</option>`).join('')}</select>
          ${multi ? `<select class="ag-select" data-act="pro-filter" aria-label="Filtrar por profissional"><option value="all">Todos os profissionais</option>${pros.map((p) => `<option value="${agEsc(p.id)}"${AG.proFilter === p.id ? ' selected' : ''}>${agEsc(p.name)}</option>`).join('')}</select>` : ''}
          <button type="button" class="ag-btn ag-btn--ghost" data-act="block-toggle">${AG.blockForm ? 'Fechar' : 'Bloquear horário'}</button>
        </div>
      </div>
      <p class="ag-week-sum">${agWeekSum(bookings.length, active)}${AG.loading ? ' · atualizando…' : ''}</p>`;

    if (AG.blockForm) {
      html += `<form class="ag-block-form" data-act="block-form">
        <label><span>Profissional</span><select name="pro" class="ag-select"><option value="">Todos (loja fechada)</option>${pros.map((p) => `<option value="${agEsc(p.id)}">${agEsc(p.name)}</option>`).join('')}</select></label>
        <label><span>Dia</span><input type="date" name="day" class="ag-input" required value="${today}" min="${today}"></label>
        <label class="ag-check"><input type="checkbox" name="allday"> Dia inteiro</label>
        <label><span>Das</span><input type="time" name="from" class="ag-input" value="12:00" step="900"></label>
        <label><span>Até</span><input type="time" name="to" class="ag-input" value="13:00" step="900"></label>
        <label class="ag-wide"><span>Motivo (só você vê)</span><input name="reason" class="ag-input" maxlength="120" placeholder="Ex.: folga, feriado, consulta médica"></label>
        <button type="submit" class="ag-btn">Bloquear</button>
      </form>`;
    }

    for (let i = 0; i < 7; i++) {
      const key = agAddDays(wk, i);
      const dayB = bookings.filter((b) => agLocal(b.starts_at).key === key).map((b) => ({ t: 'b', s: agLocal(b.starts_at).m, b }));
      const dayStart = agInstant(key, 0), dayEnd = agInstant(key, 1440);
      const dayK = blocks.filter((k) => Date.parse(k.starts_at) < dayEnd && Date.parse(k.ends_at) > dayStart)
        .map((k) => ({ t: 'k', s: Math.max(0, Math.round((Date.parse(k.starts_at) - dayStart) / 60000)), k, e: Math.min(1440, Math.round((Date.parse(k.ends_at) - dayStart) / 60000)) }));
      const rows = dayB.concat(dayK).sort((a, b) => a.s - b.s);
      const isToday = key === today, past = key < today;
      const fp = AG.proFilter !== 'all' ? agCfg().pros.find((p) => p.id === AG.proFilter) : null;
      const ivs = ((fp && fp.hours && typeof fp.hours === 'object' ? fp.hours : agCfg().hours)[String(agDow(key))] || []);
      const hoursTxt = ivs.length ? ivs.map((iv) => iv[0] + '–' + iv[1]).join(', ') : 'Fechado';
      html += `<div class="ag-day${isToday ? ' is-today' : ''}${past ? ' is-past' : ''}">
        <div class="ag-day-head"><b>${AG_WD_LONG[agDow(key)]}, ${agDay(key)} ${AG_MON[agMon(key)]}</b>${isToday ? '<span class="ag-today">Hoje</span>' : ''}<small>${hoursTxt}</small></div>
        ${rows.length ? rows.map((r) => r.t === 'b' ? agRowBooking(r.b, multi) : agRowBlock(r.k, r.s, r.e, multi)).join('') : `<div class="ag-day-empty">${ivs.length && !past && (AG.statusFilter === 'ok' || AG.statusFilter === 'all') ? 'Livre' : '—'}</div>`}
      </div>`;
    }
    return html;
  }

  function agRowBooking(b, multi) {
    const s = agLocal(b.starts_at), e = agLocal(b.ends_at);
    const st = AG_STATUS[b.status] || { txt: b.status, cls: 'off' };
    const future = Date.parse(b.starts_at) > Date.now();
    const id = agEsc(b.id);
    const item = (status, label, danger) => `<button type="button" class="${danger ? 'is-danger' : ''}" data-act="status" data-id="${id}" data-status="${status}">${label}</button>`;
    let menu = '';
    if (b.status === 'pendente') menu = item('confirmado', 'Aprovar') + item('recusado', 'Recusar', true);
    else if (b.status === 'confirmado') menu = (future ? '' : item('concluido', 'Marcar como atendido')) + item('faltou', 'Cliente faltou') + item('cancelado', 'Cancelar horário', true);
    else if (b.status === 'faltou' || b.status === 'concluido') menu = item('confirmado', 'Voltar para confirmado');
    else if (future) menu = item('confirmado', 'Reativar e confirmar');
    const off = st.cls === 'off';
    return `<div class="ag-row${off ? ' is-off' : ''}">
      <span class="ag-row-time">${agHm(s.m)}<small>${agHm(e.m)}</small></span>
      <div class="ag-row-main"><b>${agEsc(b.customer_name)}</b><small>${agEsc(b.service_name)}${multi ? ' · ' + agEsc(b.pro_name) : ''} · ${agEsc(agPhoneFmt(b.customer_phone))}</small></div>
      <span class="ag-pill is-${st.cls}">${st.txt}</span>
      <a class="ag-icon-btn ag-wa" href="${agEsc(agWaToCustomer(b, AG.acted[b.id] || 'duvida'))}" target="_blank" rel="noopener" title="WhatsApp do cliente" aria-label="WhatsApp do cliente">${AG_ICON.wa}</a>
      ${menu ? `<details class="lk-more ag-more"><summary class="ag-icon-btn" aria-label="Mais ações">${AG_ICON.more}</summary><div class="lk-menu">${menu}</div></details>` : '<span></span>'}
    </div>`;
  }
  function agRowBlock(k, s, e, multi) {
    const pro = k.pro_id ? (agCfg().pros.find((p) => p.id === k.pro_id) || {}).name || 'Profissional' : 'Loja inteira';
    const allDay = s <= 0 && e >= 1440;
    return `<div class="ag-row is-block">
      <span class="ag-row-time">${allDay ? 'Dia<small>inteiro</small>' : `${agHm(s)}<small>${agHm(Math.min(e, 1439))}</small>`}</span>
      <div class="ag-row-main"><b>${AG_ICON.lock}Bloqueado</b><small>${agEsc(k.reason || 'Sem motivo')}${multi || k.pro_id ? ' · ' + agEsc(pro) : ''}</small></div>
      <span></span><span></span>
      <button type="button" class="ag-icon-btn" data-act="unblock" data-id="${agEsc(k.id)}" title="Remover bloqueio" aria-label="Remover bloqueio">${AG_ICON.x}</button>
    </div>`;
  }

  // ---------------------------------------------------------------- configurar
  // Editor de horários por dia da semana. scope = 'store' ou o índice do profissional.
  function agHoursEditor(hours, scope) {
    const order = [1, 2, 3, 4, 5, 6, 0];
    return `<div class="ag-hours" data-hours-scope="${scope}">
      ${order.map((d) => {
        const ivs = hours[String(d)] || [];
        const open = ivs.length > 0;
        return `<div class="ag-hour${open ? '' : ' is-closed'}" data-d="${d}">
          <label class="ag-hour-day"><input type="checkbox" data-act="day-toggle"${open ? ' checked' : ''}><b>${AG_WD_LONG[d]}</b></label>
          ${open ? `<div class="ag-hour-ivs">${ivs.map((iv, j) => `
            <span class="ag-iv" data-j="${j}">
              <input type="time" class="ag-input" data-iv="0" value="${agEsc(iv[0])}" step="900" aria-label="Começa">
              <span>às</span>
              <input type="time" class="ag-input" data-iv="1" value="${agEsc(iv[1])}" step="900" aria-label="Termina">
              ${j > 0 ? `<button type="button" class="ag-icon-btn" data-act="del-iv" aria-label="Remover período">${AG_ICON.x}</button>` : ''}
            </span>`).join('')}
            ${ivs.length < 2 ? '<button type="button" class="ag-link-btn" data-act="add-iv">+ pausa/2º período</button>' : ''}</div>` : '<span class="ag-muted">Não atende</span>'}
        </div>`;
      }).join('')}
    </div>`;
  }
  // Objeto de horários que um elemento do editor está editando
  function agHoursOf(el) {
    const c = agCfg();
    const sc = el.closest('[data-hours-scope]').getAttribute('data-hours-scope');
    if (sc === 'store') return c.hours;
    const p = c.pros[+sc];
    if (!p.hours || typeof p.hours !== 'object') p.hours = {};
    return p.hours;
  }

  function agRenderConfig() {
    const c = agCfg();
    if (AG.staff === null && !AG.staffLoading) setTimeout(agLoadStaff, 0);
    const issues = agReadiness();
    const svcs = c.services;
    const minOpts = [15, 20, 30, 40, 45, 60, 75, 90, 120, 150, 180, 240];
    const sel = (val, opts, attrs) => `<select class="ag-select" ${attrs}>${opts.map((o) => `<option value="${o[0]}"${String(o[0]) === String(val) ? ' selected' : ''}>${o[1]}</option>`).join('')}</select>`;

    return `
      ${issues.length ? `<div class="ag-alert"><b>Para a agenda funcionar:</b><ul>${issues.map((i) => `<li>${i}</li>`).join('')}</ul></div>` : ''}

      <div class="ag-cfg-block">
        <label class="ag-switch-row">
          <span><b>Receber pedidos pela página</b><small>Desligue para fechar a agenda sem apagar nada.</small></span>
          <input type="checkbox" class="ag-switch" data-cfg="enabled"${c.enabled !== false ? ' checked' : ''}>
        </label>
      </div>

      <div class="ag-cfg-block">
        <div class="ag-cfg-head"><h3>Serviços</h3><button type="button" class="ag-link-btn" data-act="add-svc">+ Adicionar serviço</button></div>
        <div class="ag-svc-list">
          ${svcs.length ? svcs.map((s, i) => `
            <div class="ag-svc" data-i="${i}">
              <input class="ag-input" data-svc="name" value="${agEsc(s.name)}" placeholder="Nome do serviço" maxlength="40" aria-label="Nome do serviço">
              ${sel(s.minutes || 30, minOpts.map((m) => [m, m < 60 ? m + ' min' : (m % 60 ? Math.floor(m / 60) + 'h' + (m % 60) : (m / 60) + 'h')]), 'data-svc="minutes" aria-label="Duração"')}
              <label class="ag-price"><span>R$</span><input class="ag-input" data-svc="price" type="number" min="0" step="0.01" value="${s.price ? agEsc(s.price) : ''}" placeholder="0" aria-label="Preço (opcional)"></label>
              <button type="button" class="ag-icon-btn" data-act="del-svc" title="Remover serviço" aria-label="Remover serviço">${AG_ICON.x}</button>
            </div>`).join('') : '<p class="ag-muted">Nenhum serviço ainda.</p>'}
        </div>
        <p class="ag-hint">O preço é opcional; se ficar vazio, não aparece para o cliente.</p>
      </div>

      <div class="ag-cfg-block">
        <div class="ag-cfg-head"><h3>Profissionais</h3><button type="button" class="ag-link-btn" data-act="add-pro">+ Adicionar profissional</button></div>
        <div class="ag-pro-list">
          ${c.pros.length ? c.pros.map((p, i) => `
            ${agProCard(p, i, c, svcs)}`).join('') : '<p class="ag-muted">Nenhum profissional ainda.</p>'}
        </div>
        <p class="ag-hint">O cliente escolhe o serviço e depois o profissional. Cada um tem a própria agenda: um horário marcado com um não ocupa o do outro.</p>
      </div>

      <div class="ag-cfg-block">
        <div class="ag-cfg-head"><h3>Horário da loja</h3>${storeConfig.scheduleData ? '<button type="button" class="ag-link-btn" data-act="copy-store-hours">Usar o horário da loja</button>' : ''}</div>
        <p class="ag-hint" style="margin:-4px 0 10px">Vale para quem não tem horário próprio.</p>
        ${agHoursEditor(c.hours, 'store')}
      </div>

      <div class="ag-cfg-block">
        <h3>Regras</h3>
        <div class="ag-rules">
          <label><span>Horários a cada</span>${sel(c.step || 30, [[15, '15 min'], [20, '20 min'], [30, '30 min'], [45, '45 min'], [60, '1 hora']], 'data-cfg="step"')}</label>
          <label><span>Antecedência para agendar</span>${sel(c.minNoticeMin != null ? c.minNoticeMin : 120, [[0, 'Nenhuma'], [30, '30 min'], [60, '1 hora'], [120, '2 horas'], [240, '4 horas'], [720, '12 horas'], [1440, '1 dia'], [2880, '2 dias']], 'data-cfg="minNoticeMin"')}</label>
          <label><span>Cliente pode cancelar até</span>${sel(c.cancelMinMin || 0, [[0, 'A hora marcada'], [30, '30 min antes'], [60, '1 hora antes'], [120, '2 horas antes'], [240, '4 horas antes'], [720, '12 horas antes'], [1440, '1 dia antes'], [2880, '2 dias antes']], 'data-cfg="cancelMinMin"')}</label>
          <label><span>Agendar até</span>${sel(c.maxWeeks || 4, [[1, '1 semana'], [2, '2 semanas'], [3, '3 semanas'], [4, '4 semanas'], [6, '6 semanas'], [8, '8 semanas']], 'data-cfg="maxWeeks"')}</label>
          <label><span>WhatsApp que recebe os avisos</span><input class="ag-input" data-cfg="whatsapp" inputmode="tel" value="${agEsc(c.whatsapp || '')}" placeholder="${agEsc((storeConfig.socialLinks || {}).whatsapp || '(11) 90000-0000')}"></label>
        </div>
        <p class="ag-hint"><b>Antecedência para agendar:</b> com 2 horas, às 14:00 o primeiro horário livre é 16:00. <b>Cancelar até:</b> depois desse prazo o cliente não cancela mais pela página e precisa falar com a loja; você continua podendo cancelar pelo painel.</p>
        <p class="ag-hint">Depois de pedir, o cliente pode tocar em "Avisar a loja no WhatsApp" com a mensagem pronta. Se o campo ficar vazio, usamos o WhatsApp das redes sociais da loja.</p>
      </div>
      <p class="ag-saved">As alterações são salvas sozinhas.</p>`;
  }

  // ---------------------------------------------------------------- eventos
  function agOnClick(e) {
    const t = e.target.closest('[data-view],[data-act]');
    if (!t || !document.getElementById('agenda-root').contains(t)) return;
    if (t.tagName === 'SELECT' || t.tagName === 'FORM' || (t.tagName === 'INPUT' && t.type !== 'checkbox')) return;
    const c = agCfg();

    if (t.hasAttribute('data-view')) {
      AG.view = t.getAttribute('data-view');
      agRender();
      if (AG.view !== 'config' && !AG.loadedKey) agLoad(false);
      return;
    }
    const act = t.getAttribute('data-act');
    if (act === 'copy-url') {
      navigator.clipboard.writeText(getBookingPublicUrl()).then(() => showToast('Link da agenda copiado!')).catch(() => showToast('Não foi possível copiar.', 'error'));
    } else if (act === 'reload') {
      AG.error = null; AG.loadedKey = ''; agLoad(false);
    } else if (act === 'week') {
      const d = +t.getAttribute('data-d');
      AG.weekOffset = d === 0 ? 0 : AG.weekOffset + d;
      agLoad(false);
    } else if (act === 'status') {
      const det = t.closest('details'); if (det) det.open = false;
      const id = t.getAttribute('data-id'), status = t.getAttribute('data-status');
      const run = () => { t.disabled = true; agSetStatus(id, status).then((ok) => { if (ok) { showToast(status === 'confirmado' ? 'Horário aprovado.' : 'Atualizado.'); } agRender(); }); };
      if (status === 'recusado' || status === 'cancelado') {
        showConfirm(status === 'recusado' ? 'Recusar pedido?' : 'Cancelar horário?', 'O horário fica livre de novo. Depois você pode avisar o cliente pelo WhatsApp.', status === 'recusado' ? 'Recusar' : 'Cancelar horário', 'Voltar', true)
          .then((yes) => { if (yes) run(); });
      } else run();
    } else if (act === 'block-toggle') {
      AG.blockForm = !AG.blockForm; agRender();
    } else if (act === 'unblock') {
      const id = t.getAttribute('data-id');
      showConfirm('Remover bloqueio?', 'O horário volta a ficar disponível para os clientes.', 'Remover', 'Voltar').then(async (yes) => {
        if (!yes) return;
        const pwd = await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha:'); if (!pwd) return;
        const { error } = await supabaseClient.rpc('booking_admin_remove_block', { p_store_id: activeStore, p_password: pwd, p_id: id });
        if (error) { showToast('Não foi possível remover.', 'error'); return; }
        AG.blocks = AG.blocks.filter((k) => k.id !== id); agRender();
      });
    } else if (act === 'add-svc') {
      c.services.push({ id: agUid('svc'), name: '', minutes: 30, price: 0 });
      agSave(); agRender();
      const ins = document.querySelectorAll('.ag-svc [data-svc="name"]'); if (ins.length) ins[ins.length - 1].focus();
    } else if (act === 'del-svc') {
      const i = +t.closest('.ag-svc').getAttribute('data-i'); const s = c.services[i];
      showConfirm('Remover serviço?', `"${s.name || 'Sem nome'}" deixa de aparecer para os clientes. Os horários já marcados continuam.`, 'Remover', 'Voltar', true).then((yes) => {
        if (!yes) return;
        c.services.splice(i, 1);
        c.pros.forEach((p) => { p.services = (p.services || []).filter((x) => x !== s.id); });
        agSave(); agRender();
      });
    } else if (act === 'add-pro') {
      c.pros.push({ id: agUid('pro'), name: '', color: AG_COLORS[c.pros.length % AG_COLORS.length], services: c.services.map((s) => s.id), active: true });
      agSave(); agRender();
      const ins = document.querySelectorAll('.ag-pro [data-pro="name"]'); if (ins.length) ins[ins.length - 1].focus();
    } else if (act === 'staff-edit') {
      AG.staffEdit = c.pros[+t.closest('.ag-pro').getAttribute('data-i')].id; agRenderKeepScroll();
      const f = document.querySelector('.ag-acc-form input[name="' + (AG.staff[AG.staffEdit] ? 'pin' : 'phone') + '"]'); if (f) f.focus();
    } else if (act === 'pro-hours') {
      const p = c.pros[+t.closest('.ag-pro').getAttribute('data-i')];
      const own = t.getAttribute('data-mode') === 'own';
      if (own === !!(p.hours && typeof p.hours === 'object')) return;
      if (own) p.hours = JSON.parse(JSON.stringify(c.hours)); else delete p.hours;
      agSave(); agRenderKeepScroll();
    } else if (act === 'staff-copy') {
      const url = agStaffUrl();
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => showToast('Link da agenda copiado!'), () => window.prompt('Copie o link:', url));
      const d = t.closest('details'); if (d) d.open = false;
    } else if (act === 'staff-cancel') {
      AG.staffEdit = null; agRenderKeepScroll();
    } else if (act === 'staff-share') {
      const pr = c.pros[+t.closest('.ag-pro').getAttribute('data-i')], st = AG.staff[pr.id];
      let d = agDigits(st.phone); if (d.length === 10 || d.length === 11) d = '55' + d;
      const msg = `Olá, ${pr.name}! Sua agenda na ${storeConfig.title || 'loja'} fica aqui: ${agStaffUrl()}\nEntre com este telefone e o PIN que combinamos. Lá você aprova os seus pedidos e bloqueia seus horários.\n\nDica: no celular, toque em "Instalar" (ou, no iPhone, Compartilhar → Adicionar à Tela de Início) para ter a agenda como app.`;
      window.open(`https://wa.me/${d}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    } else if (act === 'staff-remove') {
      const pr = c.pros[+t.closest('.ag-pro').getAttribute('data-i')];
      showConfirm('Remover acesso?', `${pr.name} não vai mais conseguir entrar na "Minha agenda". Os horários dele continuam.`, 'Remover acesso', 'Voltar', true).then(async (yes) => {
        if (!yes) return;
        const pwd = await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha:'); if (!pwd) return;
        const { error } = await supabaseClient.rpc('booking_admin_remove_staff', { p_store_id: activeStore, p_password: pwd, p_pro_id: pr.id });
        if (error) { showToast('Não foi possível remover.', 'error'); return; }
        delete AG.staff[pr.id]; showToast('Acesso removido.'); agRenderKeepScroll();
      });
    } else if (act === 'del-pro') {
      const i = +t.closest('.ag-pro').getAttribute('data-i'); const p = c.pros[i];
      showConfirm('Remover profissional?', `${p.name || 'Este profissional'} deixa de aparecer na agenda. Os horários já marcados continuam na lista.`, 'Remover', 'Voltar', true).then((yes) => {
        if (!yes) return; c.pros.splice(i, 1); agSave(); agRender();
        if (AG.staff && AG.staff[p.id] && currentUserPasswordCache) {
          supabaseClient.rpc('booking_admin_remove_staff', { p_store_id: activeStore, p_password: currentUserPasswordCache, p_pro_id: p.id }).then(() => { delete AG.staff[p.id]; });
        }
      });
    } else if (act === 'pro-svc') {
      const p = c.pros[+t.closest('.ag-pro').getAttribute('data-i')];
      const sid = t.getAttribute('data-svc-id');
      p.services = p.services || [];
      const k = p.services.indexOf(sid);
      if (k >= 0) p.services.splice(k, 1); else p.services.push(sid);
      t.setAttribute('aria-pressed', k < 0);
      const sm = t.closest('.ag-pro').querySelector('.ag-pro-id small');
      if (sm) { const tot = c.services.length, n = c.services.filter((x) => p.services.indexOf(x.id) >= 0).length; sm.textContent = sm.textContent.replace(/\d+ de \d+/, n + ' de ' + tot); }
      agSave(); agRefreshHead();
    } else if (act === 'day-toggle') {
      const d = t.closest('.ag-hour').getAttribute('data-d');
      const H = agHoursOf(t);
      H[d] = t.checked ? (c.hours[d] && c.hours[d].length && H !== c.hours ? JSON.parse(JSON.stringify(c.hours[d])) : [['09:00', '18:00']]) : [];
      agSave(); agRender();
    } else if (act === 'add-iv') {
      const d = t.closest('.ag-hour').getAttribute('data-d');
      const H = agHoursOf(t);
      const ivs = H[d] || [];
      // divide o período em dois com uma pausa de 1 h no meio, se couber
      const a = agToMin(ivs[0][0]), b = agToMin(ivs[0][1]);
      if (b - a >= 180) { const mid = Math.round((a + b) / 2 / 60) * 60; H[d] = [[ivs[0][0], agHm(mid - 60)], [agHm(mid), ivs[0][1]]]; }
      else H[d] = [ivs[0], [ivs[0][1], agHm(Math.min(1439, b + 120))]];
      agSave(); agRender();
    } else if (act === 'del-iv') {
      const d = t.closest('.ag-hour').getAttribute('data-d');
      const j = +t.closest('.ag-iv').getAttribute('data-j');
      agHoursOf(t)[d].splice(j, 1); agSave(); agRender();
    } else if (act === 'copy-store-hours') {
      c.hours = agDefaultHours(); agSave(); agRender(); showToast('Horário copiado da loja.');
    }
  }

  function agOnInput(e) {
    const t = e.target;
    const root = document.getElementById('agenda-root');
    if (!root || !root.contains(t)) return;
    if ((t.name === 'phone' && t.closest('.ag-acc-form')) || t.getAttribute('data-cfg') === 'whatsapp') {
      const v = agMaskPhone(t.value);
      if (v !== t.value) t.value = v;
      if (t.name === 'phone') return;
    }
    const c = agCfg();
    if (t.hasAttribute('data-svc')) {
      const s = c.services[+t.closest('.ag-svc').getAttribute('data-i')];
      const f = t.getAttribute('data-svc');
      s[f] = f === 'name' ? t.value.trimStart() : (parseFloat(t.value) || 0);
      if (f === 'name') document.querySelectorAll(`.ag-chip[data-svc-id="${CSS.escape(s.id)}"]`).forEach((ch) => { ch.textContent = s.name || 'Sem nome'; });
      agSave();
    } else if (t.hasAttribute('data-pro')) {
      const p = c.pros[+t.closest('.ag-pro').getAttribute('data-i')];
      if (t.getAttribute('data-pro') === 'active') {
        p.active = t.checked;
        const card = t.closest('.ag-pro'); card.classList.toggle('is-off', !t.checked);
        const sm = card.querySelector('.ag-pro-id small');
        if (sm) sm.textContent = sm.textContent.replace(/^[^·]+/, (t.checked ? 'Recebendo agendamentos' : 'Pausado: não aparece para os clientes') + ' ');
      }
      else if (t.getAttribute('data-pro') === 'ownHours') {
        if (t.checked) p.hours = JSON.parse(JSON.stringify(c.hours)); else delete p.hours;
        agSave(); agRender(); return;
      }
      else p.name = t.value.trimStart();
      agSave();
    } else if (t.hasAttribute('data-iv')) {
      const d = t.closest('.ag-hour').getAttribute('data-d');
      const j = +t.closest('.ag-iv').getAttribute('data-j');
      if (t.value) { agHoursOf(t)[d][j][+t.getAttribute('data-iv')] = t.value; agSave(); }
    } else if (t.hasAttribute('data-cfg')) {
      const f = t.getAttribute('data-cfg');
      if (f === 'enabled') c.enabled = t.checked;
      else if (f === 'whatsapp') c.whatsapp = agDigits(t.value);
      else c[f] = parseInt(t.value, 10);
      agSave();
    } else if (t.getAttribute('data-act') === 'pro-filter') {
      AG.proFilter = t.value; agRender();
    } else if (t.getAttribute('data-act') === 'status-filter') {
      AG.statusFilter = t.value; agRender();
    }
  }

  // Atualiza só o topo (status e avisos) sem redesenhar os campos que estão sendo editados
  function agRefreshHead() {
    const body = document.querySelector('#agenda-root .ag-body');
    const scroll = window.scrollY;
    if (!body) return;
    const issues = agReadiness();
    const sub = document.querySelector('#agenda-root .ag-sub');
    if (sub) sub.innerHTML = issues.length ? '<span class="ag-dot is-warn"></span>Falta configurar' : agCfg().enabled === false ? '<span class="ag-dot is-off"></span>Fechada para novos pedidos' : '<span class="ag-dot"></span>Recebendo pedidos pela sua página';
    const alertEl = body.querySelector('.ag-alert');
    if (issues.length) {
      const html = `<b>Para a agenda funcionar:</b><ul>${issues.map((i) => `<li>${i}</li>`).join('')}</ul>`;
      if (alertEl) alertEl.innerHTML = html;
      else { const div = document.createElement('div'); div.className = 'ag-alert'; div.innerHTML = html; body.insertBefore(div, body.firstChild); }
    } else if (alertEl) alertEl.remove();
    const warn = document.querySelector('#agenda-root [data-view="config"] .ag-warn-dot');
    if (!issues.length && warn) warn.remove();
    window.scrollTo(0, scroll);
  }

  async function agOnStaffSubmit(f) {
    const proId = f.getAttribute('data-pro-id');
    const phone = agDigits(f.phone.value), pin = f.pin.value.trim();
    if (phone.length < 10) { showToast(AG_STAFF_ERR.telefone_invalido, 'error'); f.phone.focus(); return; }
    if (pin && !/^\d{4,6}$/.test(pin)) { showToast(AG_STAFF_ERR.pin_invalido, 'error'); f.pin.focus(); return; }
    const pwd = await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha para liberar o acesso:'); if (!pwd) return;
    const btn = f.querySelector('button[type="submit"]'); btn.disabled = true;
    // garante que o profissional já está salvo na loja antes de liberar o login
    if (typeof triggerAutosave === 'function') triggerAutosave(true);
    const { error } = await supabaseClient.rpc('booking_admin_set_staff', { p_store_id: activeStore, p_password: pwd, p_pro_id: proId, p_phone: phone, p_pin: pin || null });
    btn.disabled = false;
    if (error) {
      const code = Object.keys(AG_STAFF_ERR).find((k) => (error.message || '').includes(k));
      const t = agErrText(error); if (t === 'senha') currentUserPasswordCache = null;
      showToast(code ? AG_STAFF_ERR[code] : t === 'setup' ? 'Rode o supabase_agenda.sql no Supabase primeiro.' : 'Não foi possível salvar o acesso.', 'error');
      return;
    }
    AG.staff[proId] = Object.assign({}, AG.staff[proId] || {}, { pro_id: proId, phone, active: true });
    AG.staffEdit = null;
    showToast(pin ? 'Acesso liberado. Combine o PIN com o profissional.' : 'Telefone atualizado.');
    agRenderKeepScroll();
  }

  async function agOnSubmit(e) {
    const f = e.target;
    if (f.matches && f.matches('form[data-act="staff-form"]')) { e.preventDefault(); agOnStaffSubmit(f); return; }
    if (!f.matches || !f.matches('form[data-act="block-form"]')) return;
    e.preventDefault();
    const day = f.day.value; if (!day) return;
    const all = f.allday.checked;
    const s = all ? 0 : agToMin(f.from.value), en = all ? 1440 : agToMin(f.to.value);
    if (en <= s) { showToast('O fim precisa ser depois do início.', 'error'); return; }
    const pwd = await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha para bloquear o horário:'); if (!pwd) return;
    const btn = f.querySelector('button[type="submit"]'); btn.disabled = true;
    const { error } = await supabaseClient.rpc('booking_admin_add_block', {
      p_store_id: activeStore, p_password: pwd, p_pro_id: f.pro.value || null,
      p_starts_at: new Date(agInstant(day, s)).toISOString(), p_ends_at: new Date(agInstant(day, en)).toISOString(), p_reason: f.reason.value.trim()
    });
    btn.disabled = false;
    if (error) { const t = agErrText(error); if (t === 'senha') currentUserPasswordCache = null; showToast(t === 'setup' ? 'Rode o supabase_agenda.sql no Supabase primeiro.' : 'Não foi possível bloquear.', 'error'); return; }
    showToast('Horário bloqueado.');
    AG.blockForm = false;
    // pula para a semana do bloqueio
    const wk0 = agWeekStart(0);
    AG.weekOffset = Math.floor((Date.parse(day + 'T12:00:00Z') - Date.parse(wk0 + 'T12:00:00Z')) / (7 * 864e5));
    AG.loadedKey = '';
    agLoad(false);
  }

  document.addEventListener('click', agOnClick);
  document.addEventListener('input', agOnInput);
  // Ao terminar de editar um campo, atualiza os avisos de "falta configurar"
  document.addEventListener('change', (e) => {
    if (e.target && e.target.closest && e.target.closest('#agenda-root .ag-body') && !e.target.closest('.ag-block-form')) agRefreshHead();
  });
  document.addEventListener('submit', agOnSubmit);
  // Checkbox do bloqueio "dia inteiro" desativa os campos de hora
  document.addEventListener('change', (e) => {
    if (e.target && e.target.name === 'allday' && e.target.closest('.ag-block-form')) {
      const f = e.target.closest('form'); f.from.disabled = f.to.disabled = e.target.checked;
    }
  });
