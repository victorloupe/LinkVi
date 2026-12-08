// ============================================================================
// LinksVi — Painel: aba "Agenda"
// ----------------------------------------------------------------------------
// Aparece no menu quando a loja tem um link "Agendar Horário".
//   • Pedidos   → aprovar ou recusar pedidos novos (a loja aprova cada um).
//   • Semana    → todos os horários da semana, bloqueios e ações rápidas (inclui "Receber").
//   • Relatório → recebido, comissões, o que fica para a loja e o que falta receber.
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
    clOpen: false,
    cl: { q: '', list: null, off: false, seq: 0, timer: 0, page: 0 },
    store: null,
    pollTimer: null,
    pays: [],           // recebimentos dos atendimentos da semana carregada
    payOff: false,      // true = parte de recebimentos do supabase_agenda.sql ainda não rodou
    proSet: null,       // pro_id -> { pix_key, pix_key_type, pix_name, pix_city, commission_pct }
    payModal: null,     // janela "Receber" aberta
    rep: { period: 'month', pro: 'all', bookings: [], pays: [], loaded: false, loading: false, key: '' },
    tmr: null,          // horários de amanhã, quando amanhã cai fora da semana aberta (lembrete)
    miss: { list: null, off: false, loading: false, at: 0, all: false }, // clientes sumidos
    card: null          // ficha do cliente aberta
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
      AG.store = activeStore; AG.bookings = []; AG.blocks = []; AG.loadedKey = ''; AG.pendingCount = 0; AG.seenPend = null; AG.liveIds = null; AG.acted = {}; AG.error = null; AG.staff = null; AG.staffErr = null; AG.staffEdit = null;
      AG.pays = []; AG.payOff = false; AG.proSet = null; AG.rep = { period: 'month', pro: 'all', bookings: [], pays: [], loaded: false, loading: false, key: '' };
      if (AG.payModal) agClosePay();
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
    if (AG.view === 'relatorio') agLoadReport(false);
    else if (AG.view !== 'config') agLoad(false);
    clearInterval(AG.pollTimer);
    AG.pollTimer = setInterval(() => {
      const panel = document.getElementById('tab-panel-agenda');
      if (!panel || panel.classList.contains('tab-panel-hidden')) { clearInterval(AG.pollTimer); return; }
      if (document.visibilityState !== 'visible' || !currentUserPasswordCache || AG.payModal) return;
      if (AG.view === 'relatorio') agLoadReport(true); else if (AG.view !== 'config') agLoad(true);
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
      // Amanhã fora da semana aberta (ex.: hoje é domingo): busca à parte para o lembrete
      const tk = agAddDays(agToday(), 1), needT = AG.weekOffset === 0 && (tk < wk || tk > agAddDays(wk, 6));
      const [b, k, pays, tm] = await Promise.all([
        supabaseClient.rpc('booking_admin_list', { p_store_id: activeStore, p_password: pwd, p_from: from, p_to: to }),
        supabaseClient.rpc('booking_admin_blocks', { p_store_id: activeStore, p_password: pwd, p_from: from, p_to: to }),
        agLoadPays(pwd, from, to).catch(() => null),
        needT ? supabaseClient.rpc('booking_admin_list', { p_store_id: activeStore, p_password: pwd, p_from: new Date(agInstant(tk, 0)).toISOString(), p_to: new Date(agInstant(tk, 1440)).toISOString() }).catch(() => null) : null
      ]);
      AG.tmr = tm && !tm.error ? (tm.data || []) : null;
      const err = b.error || k.error;
      if (err) {
        AG.error = agErrText(err);
        if (AG.error === 'senha') currentUserPasswordCache = null;
      } else {
        AG.error = null;
        AG.bookings = b.data || [];
        AG.blocks = k.data || [];
        if (pays) AG.pays = pays;
        const sameWeek = AG.loadedKey === key;
        AG.loadedKey = key;
        const pend = AG.bookings.filter((x) => x.status === 'pendente' && Date.parse(x.starts_at) > Date.now());
        AG.pendingCount = pend.length;
        agBadge();
        // Pedido novo desde a última atualização: som próprio do LinksVi
        if (AG.seenPend && quiet && sameWeek) {
          const fresh = pend.filter((x) => !AG.seenPend.has(x.id));
          if (fresh.length) {
            showToast(fresh.length > 1 ? fresh.length + ' novos pedidos de horário!' : 'Novo pedido de ' + String(fresh[0].customer_name || 'cliente').trim().split(' ')[0] + '!');
            if (window.LinksViSom) LinksViSom.novoPedido();
          }
        } else if (!AG.seenPend) AG.seenPend = new Set();
        pend.forEach((x) => AG.seenPend.add(x.id));
        // Horário que estava de pé e foi cancelado fora deste painel (cliente pela página ou profissional)
        if (AG.liveIds && quiet && sameWeek) {
          const gone = AG.bookings.filter((x) => x.status === 'cancelado' && AG.liveIds.has(x.id) && AG.acted[x.id] !== 'cancelado');
          if (gone.length) {
            const g = gone[0], w = agLocal(g.starts_at);
            showToast(gone.length > 1 ? gone.length + ' horários foram cancelados.' : String(g.customer_name || 'Cliente').trim().split(' ')[0] + ' cancelou ' + AG_WD_LONG[agDow(w.key)].toLowerCase() + ' às ' + agHm(w.m) + '.', 'error');
            if (window.LinksViSom) LinksViSom.cancelado();
          }
        }
        AG.liveIds = new Set(AG.bookings.filter((x) => (x.status === 'pendente' || x.status === 'confirmado') && Date.parse(x.starts_at) > Date.now()).map((x) => x.id));
      }
    } catch (e) {
      AG.error = 'Sem conexão com o servidor.';
    }
    AG.loading = false;
    const panel = document.getElementById('tab-panel-agenda');
    const ae = document.activeElement, root = document.getElementById('agenda-root');
    const typing = quiet && ((ae && root && root.contains(ae) && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName)));
    if (panel && !panel.classList.contains('tab-panel-hidden') && !(quiet && AG.view === 'config') && !typing) agRender();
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
    if (window.LinksViSom) LinksViSom.status(status);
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
    else if (kind === 'lembrete') msg += `Passando para lembrar do seu horário de ${b.service_name}${pro} amanhã, às ${agHm(w.m)}. Se não puder vir, é só avisar por aqui. Até amanhã! — ${shop}`;
    else if (kind === 'cancelado') msg += `Precisamos cancelar seu horário de ${b.service_name} em ${when}. Desculpe! Escolha outro horário aqui: ${getBookingPublicUrl()}`;
    else msg += `Sobre seu horário de ${b.service_name} em ${when}: `;
    return `https://wa.me/${d}?text=${encodeURIComponent(msg)}`;
  }

  // ---------------------------------------------------------------- render
  const AG_ICON = {
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
    snd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
    sndOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/></svg>',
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

        <div class="ag-pro-sec">
          <div class="ag-pro-lbl">Recebimentos</div>
          <div class="ag-pro-val">${agProPayBlock(p)}</div>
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
            ${window.LinksViSom ? (LinksViSom.ligado()
              ? `<button type="button" class="ag-icon-btn" data-act="sound" title="Sons ligados: toque para desligar" aria-label="Desligar sons" aria-pressed="true">${AG_ICON.snd}</button>`
              : `<button type="button" class="ag-icon-btn is-muted" data-act="sound" title="Sons desligados: toque para ligar" aria-label="Ligar sons" aria-pressed="false">${AG_ICON.sndOff}</button>`) : ''}
          </div>
        </div>
        <div class="ag-seg" role="tablist" aria-label="Seções da agenda">
          <button type="button" role="tab" data-view="pedidos" aria-selected="${AG.view === 'pedidos'}">Pedidos${pend ? `<b>${pend}</b>` : ''}</button>
          <button type="button" role="tab" data-view="semana" aria-selected="${AG.view === 'semana'}">Semana</button>
          <button type="button" role="tab" data-view="relatorio" aria-selected="${AG.view === 'relatorio'}">Relatório</button>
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
    if (AG.view === 'relatorio') { setTimeout(agDrawMissing, 0); return agRenderReport(); }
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

    const acts = `<div class="ag-acts">
          <button type="button" class="ag-btn" data-act="new-open">+ Agendar</button>
          <button type="button" class="ag-btn ag-btn--ghost" data-act="block-open">Bloquear</button>
          <button type="button" class="ag-btn ag-btn--ghost${AG.clOpen ? ' is-on' : ''}" data-act="cl-toggle">${AG.clOpen ? 'Ver agenda' : 'Clientes'}</button>
        </div>`;
    // Clientes abertos: só a lista, sem a agenda da semana
    if (AG.clOpen) return acts + agClientsHtml();
    const rem = agRemindHtml();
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
        </div>
        ${acts}
      </div>
      ${rem}
      <p class="ag-week-sum">${agWeekSum(bookings.length, active)}${AG.loading ? ' · atualizando…' : ''}</p>`;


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
    if (agCanReceive(b)) menu = `<button type="button" data-act="pay" data-id="${id}">${agDueOf(b) > 0 || !agPriceOf(b) ? 'Receber pagamento' : 'Ver recebimentos'}</button>` + menu;
    const off = st.cls === 'off';
    return `<div class="ag-row${off ? ' is-off' : ''}">
      <span class="ag-row-time">${agHm(s.m)}<small>${agHm(e.m)}</small></span>
      <div class="ag-row-main"><b>${agEsc(b.customer_name)}</b><small>${agEsc(b.service_name)}${multi ? ' · ' + agEsc(b.pro_name) : ''}</small><small>${agEsc(agPhoneFmt(b.customer_phone))}</small></div>
      <span class="ag-row-st"><span class="ag-pill is-${st.cls}">${st.txt}</span>${agPayTag(b)}</span>
      ${String(b.customer_phone || '').replace(/\D/g, '').length >= 10 ? `<a class="ag-icon-btn ag-wa" href="${agEsc(agWaToCustomer(b, AG.acted[b.id] || 'duvida'))}" target="_blank" rel="noopener" title="WhatsApp do cliente" aria-label="WhatsApp do cliente">${AG_ICON.wa}</a>` : '<span></span>'}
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

  // ---------------------------------------------------------------- recebimentos (ver supabase_agenda.sql)
  const AG_METHODS = { pix: 'PIX', dinheiro: 'Dinheiro', debito: 'Débito', credito: 'Crédito', outro: 'Outro' };
  const AG_PERIODS = { today: 'Hoje', week: 'Esta semana', month: 'Este mês', last: 'Mês passado' };
  const AG_PAY_ERR = {
    status_invalido: 'Só dá para receber de horário confirmado, atendido ou com falta.',
    valor_invalido: 'Confira o valor.',
    forma_invalida: 'Escolha a forma de pagamento.',
    nao_encontrado: 'Esse agendamento não existe mais.',
    comissao_invalida: 'A comissão precisa ficar entre 0 e 100%.',
    dados_invalidos: 'Confira a chave PIX.'
  };
  const agMoney = (v) => (+v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const agMoneyIn = (n) => (n > 0 ? n.toFixed(2).replace('.', ',') : '');
  function agParseMoney(t) {
    t = String(t || '').replace(/[^\d,.]/g, '');
    if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    const n = Math.round(parseFloat(t) * 100) / 100;
    return isFinite(n) ? n : 0;
  }
  function agPayErr(error) {
    const msg = (error && error.message) || '';
    const code = Object.keys(AG_PAY_ERR).find((k) => msg.includes(k));
    const t = agErrText(error);
    if (t === 'senha') currentUserPasswordCache = null;
    return code ? AG_PAY_ERR[code] : t === 'senha' ? 'Senha incorreta.' : t === 'setup' ? 'Rode o supabase_agenda.sql no Supabase primeiro.' : 'Não foi possível salvar agora.';
  }
  function agPriceOf(b) {
    if (b.price != null && b.price !== '') return +b.price || 0;
    const s = agCfg().services.find((x) => x.id === b.service_id);
    return s && +s.price > 0 ? +s.price : 0;
  }
  function agAllPays() {
    const seen = {}, out = [];
    AG.pays.concat(AG.rep.pays).forEach((p) => { if (!seen[p.id]) { seen[p.id] = 1; out.push(p); } });
    return out;
  }
  const agPaysFor = (bid) => agAllPays().filter((p) => p.booking_id === bid);
  const agPaidOf = (b) => agPaysFor(b.id).reduce((t, p) => t + (+p.amount || 0), 0);
  const agDueOf = (b) => Math.max(0, Math.round((agPriceOf(b) - agPaidOf(b)) * 100) / 100);
  function agCanReceive(b) {
    if (AG.payOff) return false;
    return b.status === 'concluido' || b.status === 'faltou' || b.status === 'confirmado';
  }
  function agPayTag(b) {
    if (AG.payOff || (b.status !== 'concluido' && b.status !== 'faltou' && !agPaidOf(b))) return '';
    const paid = agPaidOf(b), price = agPriceOf(b);
    if (paid && (!price || paid >= price)) return `<small class="ag-paytag is-paid">Pago ${agMoney(paid)}</small>`;
    if (b.status === 'faltou' && !paid) return '';
    return `<small class="ag-paytag is-due">${price ? 'A receber ' + agMoney(price - paid) : 'Sem recebimento'}</small>`;
  }
  const agFindBooking = (id) => AG.bookings.find((x) => x.id === id) || AG.rep.bookings.find((x) => x.id === id) || null;
  function agMissing(error) { return agErrText(error) === 'setup'; }
  async function agLoadPays(pwd, from, to) {
    const { data, error } = await supabaseClient.rpc('booking_admin_payments', { p_store_id: activeStore, p_password: pwd, p_from: from, p_to: to });
    if (error) { if (agMissing(error)) { AG.payOff = true; return []; } throw error; }
    AG.payOff = false;
    return data || [];
  }
  async function agLoadProSet(force) {
    if (!activeStore || AG.proSetLoading || (AG.proSet && !force)) return;
    const pwd = currentUserPasswordCache; if (!pwd) return;
    AG.proSetLoading = true;
    const { data, error } = await supabaseClient.rpc('booking_admin_pro_settings', { p_store_id: activeStore, p_password: pwd });
    AG.proSetLoading = false;
    AG.proSet = {};
    if (error) { if (agMissing(error)) AG.payOff = true; }
    else (data || []).forEach((r) => { AG.proSet[r.pro_id] = r; });
    if (AG.view === 'config') agRenderKeepScroll();
    if (AG.payModal) agRenderPayModal();
  }

  // ---- janela "Receber" do dono
  function agPixCode(b, amount) {
    const ps = AG.proSet && AG.proSet[b.pro_id];
    if (!ps || !ps.pix_key || !window.LinksViPix) return '';
    return LinksViPix.payload({ key: ps.pix_key, type: ps.pix_key_type, name: ps.pix_name || b.pro_name, city: ps.pix_city, amount,
      txid: 'LV' + String(b.id).replace(/-/g, '').slice(0, 20).toUpperCase() });
  }
  let agQrLib = null;
  function agLoadQr() {
    if (window.LinksViQR) return Promise.resolve();
    if (!agQrLib) agQrLib = new Promise((ok, no) => { const el = document.createElement('script'); el.src = '/assets/qr.js'; el.onload = ok; el.onerror = () => { agQrLib = null; no(); }; document.head.appendChild(el); });
    return agQrLib;
  }
  function agDrawQr() {
    const M = AG.payModal, img = document.getElementById('ag-pay-qr');
    if (!M || !img) return;
    const code = agPixCode(agFindBooking(M.id), M.amount);
    agLoadQr().then(() => { if (document.getElementById('ag-pay-qr') === img && code) img.src = window.LinksViQR.toDataURL(code, { size: 420, margin: 2 }); }).catch(() => {});
  }
  // Cancelar: pergunta se o horário fica livre ou continua bloqueado
  function agAskCancel(id) {
    const b = agFindBooking(id); if (!b) return;
    const w = agLocal(b.starts_at), first = String(b.customer_name || 'Cliente').trim().split(' ')[0];
    let pick = 'livre';
    const cPays = AG.pays.filter((p) => p.booking_id === id);
    const cPaid = cPays.reduce((a, p) => a + (+p.amount || 0), 0);
    const el = document.createElement('div');
    el.className = 'ag-modal'; el.id = 'ag-cancel-modal';
    el.innerHTML = `<div class="ag-modal-card" role="dialog" aria-modal="true" aria-labelledby="ag-cancel-t">
      <h3 id="ag-cancel-t">Cancelar horário?</h3>
      <p class="ag-modal-sub">${agEsc(first)} · ${AG_WD_LONG[agDow(w.key)]}, ${agDay(w.key)} ${AG_MON[agMon(w.key)]} às ${agHm(w.m)}${agCfg().pros.length > 1 ? ' · ' + agEsc(b.pro_name) : ''}. Depois você pode avisar o cliente pelo WhatsApp.</p>
      <div class="ag-choice">
        <button type="button" data-v="livre" aria-pressed="true"><b>Deixar o horário livre</b><small>Outro cliente pode marcar nele.</small></button>
        <button type="button" data-v="bloquear" aria-pressed="false"><b>Manter o horário bloqueado</b><small>Ninguém marca nesse horário.</small></button>
      </div>
      ${cPaid > 0 ? `<label class="ag-check"><input type="checkbox" data-x="unpay" checked><span>Desfazer também o recebimento de ${agMoney(cPaid)}<small>Marque se devolveu o dinheiro ao cliente.</small></span></label>` : ''}
      <div class="ag-modal-btns ag-modal-btns--2"><button type="button" class="ag-btn ag-btn--ghost" data-v="voltar">Voltar</button><button type="button" class="ag-btn ag-btn--danger" data-v="ok">Sim, cancelar</button></div>
    </div>`;
    document.body.appendChild(el);
    const close = () => { el.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    el.querySelector('[data-v="voltar"]').focus();
    el.addEventListener('click', async (e) => {
      if (e.target === el) return close();
      const btn = e.target.closest('button'); if (!btn) return;
      const v = btn.getAttribute('data-v');
      if (v === 'livre' || v === 'bloquear') {
        pick = v;
        el.querySelectorAll('.ag-choice button').forEach((x) => x.setAttribute('aria-pressed', String(x === btn)));
        return;
      }
      if (v === 'voltar') return close();
      if (v !== 'ok') return;
      const xb = el.querySelector('[data-x="unpay"]'), undo = !!(xb && xb.checked);
      close();
      const ok = await agSetStatus(id, 'cancelado');
      if (!ok) { agRender(); return; }
      agPushPro(id, 'cancelado');
      if (undo) {
        const pwd = currentUserPasswordCache || await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha:');
        let fail = !pwd;
        for (const p of (pwd ? cPays : [])) {
          const { error } = await supabaseClient.rpc('booking_admin_unpay', { p_store_id: activeStore, p_password: pwd, p_id: p.id });
          if (error) fail = true; else { AG.pays = AG.pays.filter((x) => x.id !== p.id); AG.rep.pays = AG.rep.pays.filter((x) => x.id !== p.id); }
        }
        if (fail) showToast('Cancelado, mas não deu para desfazer o recebimento. Desfaça pelo Relatório.', 'error');
      }
      if (pick === 'bloquear') {
        const pwd = currentUserPasswordCache || await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha para bloquear o horário:');
        const { error } = pwd ? await supabaseClient.rpc('booking_admin_add_block', {
          p_store_id: activeStore, p_password: pwd, p_pro_id: b.pro_id,
          p_starts_at: b.starts_at, p_ends_at: b.ends_at, p_reason: 'Cancelado (' + first + ')'
        }) : { error: true };
        showToast(error ? 'Cancelado, mas não deu para bloquear. Use "Bloquear horário".' : 'Horário cancelado e mantido bloqueado.', error ? 'error' : undefined);
        AG.loadedKey = ''; agLoad(true);
      } else {
        showToast('Horário cancelado. Ficou livre.');
      }
      agRender();
    });
  }
  function agOpenPay(id) {
    const b = agFindBooking(id); if (!b) return;
    AG.payModal = { id, method: 'pix', amount: agDueOf(b) || (agPaidOf(b) ? 0 : agPriceOf(b)), note: '', busy: false };
    agRenderPayModal();
    if (!AG.proSet) agLoadProSet();
  }
  function agClosePay() {
    AG.payModal = null;
    const el = document.getElementById('ag-pay-modal'); if (el) el.remove();
    document.body.style.overflow = '';
  }
  function agRenderPayModal() {
    const M = AG.payModal; const b = M && agFindBooking(M.id);
    if (!b) return agClosePay();
    let el = document.getElementById('ag-pay-modal');
    if (!el) { el = document.createElement('div'); el.id = 'ag-pay-modal'; el.className = 'ag-modal'; document.body.appendChild(el); document.body.style.overflow = 'hidden'; }
    const w = agLocal(b.starts_at), price = agPriceOf(b), paid = agPaidOf(b), list = agPaysFor(b.id);
    const ps = AG.proSet && AG.proSet[b.pro_id];
    let pix = '';
    if (M.method === 'pix') {
      pix = ps && ps.pix_key
        ? `<div class="ag-pixbox"><img id="ag-pay-qr" alt="QR do PIX" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><div><p>PIX de <b>${agEsc(b.pro_name)}</b> com o valor preenchido. O cliente aponta a câmera do app do banco.</p>
           <button type="button" class="ag-btn ag-btn--ghost ag-btn--sm" data-pay="copy">${AG_ICON.copy}Copiar código PIX</button><small>${agEsc((LinksViPix.TYPES[ps.pix_key_type] || 'Chave') + ': ' + ps.pix_key)}</small></div></div>`
        : `<p class="ag-pixbox is-empty">${AG.proSet ? `${agEsc(b.pro_name)} ainda não tem chave PIX cadastrada. Dá para cadastrar em Configurar → Profissionais → Recebimentos, ou o próprio profissional cadastra na "Minha agenda".` : 'Carregando chave PIX…'}</p>`;
    }
    el.innerHTML = `<div class="ag-modal-card" role="dialog" aria-modal="true" aria-labelledby="ag-pay-t">
      <button type="button" class="ag-icon-btn ag-modal-x" data-pay="close" aria-label="Fechar">${AG_ICON.x}</button>
      <h3 id="ag-pay-t">Receber</h3>
      <p class="ag-modal-sub"><b>${agEsc(b.customer_name)}</b> · ${agEsc(b.service_name)} com ${agEsc(b.pro_name)}<br>${agNiceDate(w.key)} às ${agHm(w.m)}</p>
      ${price || paid ? `<div class="ag-pay-due"><span>Serviço <b>${price ? agMoney(price) : 'sem preço'}</b></span><span>Já recebido <b>${agMoney(paid)}</b></span></div>` : ''}
      ${list.length ? `<ul class="ag-pay-list">${list.map((p) => `<li><span><b>${agMoney(p.amount)}</b> · ${AG_METHODS[p.method] || agEsc(p.method)}${p.note ? ' · ' + agEsc(p.note) : ''} · ${p.created_by === 'dono' ? 'você' : agEsc(b.pro_name)}</span><button type="button" class="ag-link-btn is-danger" data-pay="undo" data-pid="${agEsc(p.id)}">Desfazer</button></li>`).join('')}</ul>` : ''}
      <label class="ag-pay-field"><span>Valor recebido agora</span><input class="ag-input" id="ag-pay-amount" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${agMoneyIn(M.amount)}"></label>
      <div class="ag-pay-methods" role="group" aria-label="Forma de pagamento">${Object.keys(AG_METHODS).map((m) => `<button type="button" data-pay="method" data-m="${m}" aria-pressed="${M.method === m}">${AG_METHODS[m]}</button>`).join('')}</div>
      ${pix}
      <label class="ag-pay-field"><span>Observação (opcional)</span><input class="ag-input" id="ag-pay-note" maxlength="120" placeholder="Ex.: gorjeta, desconto" value="${agEsc(M.note)}"></label>
      <div class="ag-modal-btns"><button type="button" class="ag-btn" data-pay="confirm"${M.busy ? ' disabled' : ''}>${M.amount > 0 ? 'Confirmar ' + agMoney(M.amount) + ' recebido' : 'Confirmar recebimento'}</button></div>
      <p class="ag-hint">Fica no relatório e conta para a comissão de ${agEsc(b.pro_name)}.${b.status === 'confirmado' ? (Date.parse(b.starts_at) <= Date.now() ? ' O horário passa para "Concluído".' : ' Pago antes do horário: o atendimento continua marcado.') : ''}</p>
    </div>`;
    if (M.method === 'pix') agDrawQr();
  }
  async function agConfirmPay() {
    const M = AG.payModal, b = agFindBooking(M.id);
    if (!(M.amount > 0)) { showToast('Digite o valor recebido.', 'error'); return; }
    const pwd = await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha para registrar o recebimento:'); if (!pwd) return;
    M.busy = true; agRenderPayModal();
    const complete = Date.parse(b.starts_at) <= Date.now();
    const { data, error } = await supabaseClient.rpc('booking_admin_pay', { p_store_id: activeStore, p_password: pwd, p_booking_id: b.id, p_amount: M.amount, p_method: M.method, p_note: M.note, p_complete: complete });
    if (error) { M.busy = false; agRenderPayModal(); showToast(agPayErr(error), 'error'); return; }
    const pct = (AG.proSet && AG.proSet[b.pro_id] && +AG.proSet[b.pro_id].commission_pct) || 0;
    AG.pays.push({ id: data, booking_id: b.id, pro_id: b.pro_id, amount: M.amount, method: M.method, note: M.note, commission_pct: pct, created_by: 'dono', paid_at: new Date().toISOString() });
    if (complete && b.status === 'confirmado') b.status = 'concluido';
    showToast(agMoney(M.amount) + ' recebido.');
    if (window.LinksViSom) LinksViSom.pagamento();
    agClosePay(); agRender();
    agLoad(true); if (AG.rep.loaded) agLoadReport(true);
  }
  async function agUndoPay(pid) {
    const yes = await showConfirm('Desfazer recebimento?', 'Ele sai do relatório e da comissão.', 'Desfazer', 'Voltar', true); if (!yes) return;
    const pwd = await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha:'); if (!pwd) return;
    const { error } = await supabaseClient.rpc('booking_admin_unpay', { p_store_id: activeStore, p_password: pwd, p_id: pid });
    if (error) { showToast(agPayErr(error), 'error'); return; }
    AG.pays = AG.pays.filter((p) => p.id !== pid); AG.rep.pays = AG.rep.pays.filter((p) => p.id !== pid);
    showToast('Recebimento desfeito.'); if (window.LinksViSom) LinksViSom.desfeito();
    if (AG.payModal) agRenderPayModal();
    agRender();
  }
  document.addEventListener('click', (e) => {
    const modal = document.getElementById('ag-pay-modal');
    if (!modal || !modal.contains(e.target)) return;
    if (e.target === modal) { agClosePay(); return; }
    const t = e.target.closest('[data-pay]'); if (!t) return;
    const a = t.getAttribute('data-pay');
    if (a === 'close') agClosePay();
    else if (a === 'method') { AG.payModal.method = t.getAttribute('data-m'); agRenderPayModal(); }
    else if (a === 'confirm') agConfirmPay();
    else if (a === 'undo') agUndoPay(t.getAttribute('data-pid'));
    else if (a === 'copy') {
      const code = agPixCode(agFindBooking(AG.payModal.id), AG.payModal.amount);
      (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(() => { showToast('Código PIX copiado.'); if (window.LinksViSom) LinksViSom.copiado(); }, () => window.prompt('Copie o código PIX:', code));
    }
  });
  document.addEventListener('input', (e) => {
    if (!AG.payModal) return;
    if (e.target.id === 'ag-pay-amount') {
      AG.payModal.amount = agParseMoney(e.target.value);
      const btn = document.querySelector('#ag-pay-modal [data-pay="confirm"]');
      if (btn) btn.textContent = AG.payModal.amount > 0 ? 'Confirmar ' + agMoney(AG.payModal.amount) + ' recebido' : 'Confirmar recebimento';
      clearTimeout(agDrawQr._t); agDrawQr._t = setTimeout(agDrawQr, 250);
    } else if (e.target.id === 'ag-pay-note') AG.payModal.note = e.target.value;
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && AG.payModal) agClosePay(); });

  // ---- PIX e comissão no cartão do profissional (Configurar)
  function agProPayBlock(p) {
    if (AG.payOff) return '<p class="ag-muted">Para usar recebimentos e comissão, rode o <code>supabase_agenda.sql</code> no Supabase.</p>';
    if (!AG.proSet) return '<p class="ag-muted">Carregando…</p>';
    const ps = AG.proSet[p.id] || {};
    const type = ps.pix_key_type || 'telefone';
    return `<form class="ag-paycfg" data-act="pro-pay-form" data-pro-id="${agEsc(p.id)}">
      <label><span>Comissão</span><span class="ag-pct"><input class="ag-input" name="pct" type="number" min="0" max="100" step="0.5" value="${ps.commission_pct != null ? agEsc(+ps.commission_pct) : ''}" placeholder="0"><i>%</i></span></label>
      <label><span>Tipo de chave PIX</span><select class="ag-select" name="type">${Object.keys(LinksViPix.TYPES).map((k) => `<option value="${k}"${k === type ? ' selected' : ''}>${LinksViPix.TYPES[k]}</option>`).join('')}</select></label>
      <label class="ag-wide2"><span>Chave PIX de ${agEsc(p.name || 'profissional')}</span><input class="ag-input" name="key" autocomplete="off" maxlength="77" value="${agEsc(ps.pix_key || '')}" placeholder="Vazio = sem PIX"></label>
      <label><span>Nome no banco</span><input class="ag-input" name="name" maxlength="25" value="${agEsc(ps.pix_name || '')}" placeholder="${agEsc(p.name || '')}"></label>
      <label><span>Cidade</span><input class="ag-input" name="city" maxlength="15" value="${agEsc(ps.pix_city || '')}" placeholder="Ex.: São Paulo"></label>
      <div class="ag-acc-btns"><button type="submit" class="ag-btn ag-btn--sm">Salvar</button></div>
      <p class="ag-hint">A comissão é a % do que ${agEsc(String(p.name || 'o profissional').split(' ')[0])} recebe; vale para os próximos recebimentos. Com a chave PIX, a tela de receber mostra um QR com o valor, e o dinheiro cai direto na conta do profissional.</p>
    </form>`;
  }
  async function agOnProPaySubmit(f) {
    const proId = f.getAttribute('data-pro-id');
    const type = f.type.value, key = f.key.value.trim();
    const pct = f.pct.value === '' ? 0 : parseFloat(String(f.pct.value).replace(',', '.'));
    if (!(pct >= 0 && pct <= 100)) { showToast(AG_PAY_ERR.comissao_invalida, 'error'); f.pct.focus(); return; }
    if (key) { const err = LinksViPix.validate(type, key); if (err) { showToast(err, 'error'); f.key.focus(); return; } }
    const pwd = await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha para salvar:'); if (!pwd) return;
    const btn = f.querySelector('button[type="submit"]'); btn.disabled = true;
    const norm = key ? LinksViPix.normalizeKey(type, key) : '';
    const { error } = await supabaseClient.rpc('booking_admin_set_pro_settings', { p_store_id: activeStore, p_password: pwd, p_pro_id: proId,
      p_key: norm, p_key_type: type, p_name: f.name.value.trim(), p_city: f.city.value.trim(), p_commission_pct: pct });
    btn.disabled = false;
    if (error) { showToast(agPayErr(error), 'error'); return; }
    AG.proSet[proId] = { pro_id: proId, pix_key: norm || null, pix_key_type: norm ? type : null, pix_name: f.name.value.trim(), pix_city: f.city.value.trim(), commission_pct: pct };
    showToast('Recebimentos de ' + ((agCfg().pros.find((x) => x.id === proId) || {}).name || 'profissional') + ' salvos.'); if (window.LinksViSom) LinksViSom.salvo();
    agRenderKeepScroll();
  }

  // ---- relatório
  function agMonthStart(k, off) { return agYmdUTC(new Date(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1 + off, 1, 12))); }
  function agPeriodRange(p) {
    const t = agToday();
    if (p === 'today') return [t, agAddDays(t, 1)];
    if (p === 'week') return [agWeekStart(0), agAddDays(agWeekStart(0), 7)];
    if (p === 'last') return [agMonthStart(t, -1), agMonthStart(t, 0)];
    return [agMonthStart(t, 0), agMonthStart(t, 1)];
  }
  async function agLoadReport(quiet) {
    if (!activeStore || !supabaseClient) return;
    let pwd = currentUserPasswordCache;
    if (!pwd) {
      if (quiet) return;
      pwd = await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha para ver o relatório:');
      if (!pwd) { AG.error = 'senha'; agRender(); return; }
    }
    const R = AG.rep, rg = agPeriodRange(R.period), key = activeStore + '|' + R.period + '|' + rg[0];
    const from = new Date(agInstant(rg[0], 0)).toISOString(), to = new Date(agInstant(rg[1], 0)).toISOString();
    R.loading = true;
    if (!quiet && R.key !== key) { R.loaded = false; agRender(); }
    try {
      const [b, pays] = await Promise.all([
        supabaseClient.rpc('booking_admin_list', { p_store_id: activeStore, p_password: pwd, p_from: from, p_to: to }),
        agLoadPays(pwd, from, to)
      ]);
      if (b.error) throw b.error;
      if (activeStore + '|' + R.period + '|' + agPeriodRange(R.period)[0] === key) {
        R.bookings = b.data || []; R.pays = pays; R.loaded = true; R.key = key; AG.error = null;
      }
    } catch (e) {
      AG.error = agErrText(e); if (AG.error === 'senha') currentUserPasswordCache = null;
    }
    R.loading = false;
    if (!AG.proSet) agLoadProSet();
    const panel = document.getElementById('tab-panel-agenda');
    if (panel && !panel.classList.contains('tab-panel-hidden') && AG.view === 'relatorio') agRender();
  }
  // Números do período (filtrados pelo profissional escolhido)
  function agReportData() {
    const R = AG.rep, rg = agPeriodRange(R.period);
    const byPro = (pid) => R.pro === 'all' || pid === R.pro;
    const inP = R.bookings.filter((b) => { const k = agLocal(b.starts_at).key; return k >= rg[0] && k < rg[1] && byPro(b.pro_id); });
    const byId = {}; inP.forEach((b) => { byId[b.id] = b; });
    const pays = R.pays.filter((p) => byId[p.booking_id]);
    const sum = (arr, f) => arr.reduce((t, x) => t + f(x), 0);
    const comm = (p) => (+p.amount || 0) * (+p.commission_pct || 0) / 100;
    const open = inP.filter((b) => b.status === 'concluido' && (agDueOf(b) > 0 || (!agPriceOf(b) && !agPaidOf(b))))
      .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
    const pros = {};
    inP.forEach((b) => {
      const r = pros[b.pro_id] = pros[b.pro_id] || { id: b.pro_id, name: b.pro_name, done: 0, miss: 0, got: 0, comm: 0, due: 0 };
      if (b.status === 'concluido') r.done++;
      if (b.status === 'faltou') r.miss++;
    });
    pays.forEach((p) => { const r = pros[byId[p.booking_id].pro_id]; r.got += +p.amount || 0; r.comm += comm(p); });
    open.forEach((b) => { pros[b.pro_id].due += agDueOf(b); });
    return {
      inP, byId, pays, open,
      got: sum(pays, (p) => +p.amount || 0), comm: sum(pays, comm), due: sum(open, agDueOf),
      done: inP.filter((b) => b.status === 'concluido').length, miss: inP.filter((b) => b.status === 'faltou').length,
      pros: Object.values(pros).sort((a, b) => b.got - a.got)
    };
  }
  function agRenderReport() {
    const R = AG.rep, pros = agActivePros();
    const allPros = agCfg().pros.filter((p) => p.name);
    let html = `<div class="ag-rep-tools">
          <select class="ag-select" data-act="rep-period" aria-label="Período">${Object.keys(AG_PERIODS).map((k) => `<option value="${k}"${R.period === k ? ' selected' : ''}>${AG_PERIODS[k]}</option>`).join('')}</select>
          ${allPros.length > 1 ? `<select class="ag-select" data-act="rep-pro" aria-label="Profissional"><option value="all">Todos os profissionais</option>${allPros.map((p) => `<option value="${agEsc(p.id)}"${R.pro === p.id ? ' selected' : ''}>${agEsc(p.name)}</option>`).join('')}</select>` : ''}
          <button type="button" class="ag-btn ag-btn--ghost" data-act="rep-csv"${R.loaded ? '' : ' disabled'}>Baixar planilha</button>
          ${R.loading && R.loaded ? '<small class="ag-muted">atualizando…</small>' : ''}
      </div>`;
    if (AG.payOff) return html + `<div class="ag-empty">${AG_ICON.lock}<b>Falta ativar os recebimentos no banco de dados</b><p>Abra o Supabase → SQL Editor, cole o conteúdo do arquivo <code>supabase_agenda.sql</code> e clique em Run. Depois volte aqui e atualize.</p><button type="button" class="ag-btn" data-act="rep-reload">Já rodei, atualizar</button></div>`;
    if (!R.loaded) return html + '<div class="ag-empty"><span class="ag-spin"></span><p>Montando o relatório…</p></div>';
    const d = agReportData();
    const store = d.got - d.comm;
    html += `<div class="ag-kpis">
        <div class="ag-kpi is-main"><small>Recebido</small><b>${agMoney(d.got)}</b><i>${d.done} atendimento(s)${d.miss ? ' · ' + d.miss + ' falta(s)' : ''}</i></div>
        <div class="ag-kpi"><small>Comissões</small><b>${agMoney(d.comm)}</b><i>para os profissionais</i></div>
        <div class="ag-kpi"><small>Fica para a loja</small><b>${agMoney(store)}</b><i>recebido − comissões</i></div>
        <div class="ag-kpi${d.due > 0 ? ' is-warn' : ''}"><small>A receber</small><b>${agMoney(d.due)}</b><i>${d.open.length ? d.open.length + ' atendimento(s)' + (d.due ? '' : ' sem preço') : 'nada pendente'}</i></div>
      </div>`;
    if (d.pros.length) {
      html += `<h4 class="ag-rep-h">Por profissional</h4><div class="ag-table-wrap"><table class="ag-table">
        <thead><tr><th>Profissional</th><th>Atendidos</th><th>Recebido</th><th>Comissão</th><th>Loja</th><th>A receber</th></tr></thead>
        <tbody>${d.pros.map((r) => {
          const pct = AG.proSet && AG.proSet[r.id] ? +AG.proSet[r.id].commission_pct : null;
          return `<tr><td><b>${agEsc(r.name)}</b>${pct ? `<small>${pct.toLocaleString('pt-BR')}%</small>` : ''}</td><td>${r.done}${r.miss ? `<small>${r.miss} falta${r.miss > 1 ? 's' : ''}</small>` : ''}</td><td>${agMoney(r.got)}</td><td>${agMoney(r.comm)}</td><td>${agMoney(r.got - r.comm)}</td><td>${r.due ? agMoney(r.due) : '—'}</td></tr>`;
        }).join('')}</tbody></table></div>`;
    }
    if (d.open.length) {
      html += `<h4 class="ag-rep-h">Falta receber <span>${d.open.length}</span></h4><div class="ag-rep-list">${d.open.map((b) => {
        const w = agLocal(b.starts_at), due = agDueOf(b);
        return `<div class="ag-row"><span class="ag-row-time">${agDay(w.key)} ${AG_MON[agMon(w.key)]}<small>${agHm(w.m)}</small></span>
          <div class="ag-row-main"><b>${agEsc(b.customer_name)}</b><small>${agEsc(b.service_name)} · ${agEsc(b.pro_name)}</small></div>
          <span class="ag-rep-val">${due ? agMoney(due) : 'sem preço'}</span><span></span>
          <button type="button" class="ag-btn ag-btn--sm" data-act="pay" data-id="${agEsc(b.id)}">Receber</button></div>`;
      }).join('')}</div>`;
    }
    if (d.pays.length) {
      const by = {}; d.pays.forEach((p) => { by[p.method] = (by[p.method] || 0) + (+p.amount || 0); });
      html += `<h4 class="ag-rep-h">Por forma de pagamento</h4><div class="ag-bars">${Object.keys(AG_METHODS).filter((m) => by[m]).sort((a, b) => by[b] - by[a]).map((m) =>
        `<div class="ag-bar"><span>${AG_METHODS[m]}</span><b>${agMoney(by[m])}</b><i style="--w:${Math.max(2, Math.round(by[m] / d.got * 100))}%"></i></div>`).join('')}</div>`;
      html += `<h4 class="ag-rep-h">Recebimentos <span>${d.pays.length}</span></h4><div class="ag-rep-list">${d.pays.slice().sort((a, b) => Date.parse(d.byId[b.booking_id].starts_at) - Date.parse(d.byId[a.booking_id].starts_at)).map((p) => {
        const b = d.byId[p.booking_id], w = agLocal(b.starts_at);
        return `<div class="ag-row"><span class="ag-row-time">${agDay(w.key)} ${AG_MON[agMon(w.key)]}<small>${agHm(w.m)}</small></span>
          <div class="ag-row-main"><b>${agEsc(b.customer_name)}</b><small>${agEsc(b.service_name)} · ${agEsc(b.pro_name)} · ${AG_METHODS[p.method] || agEsc(p.method)}${p.note ? ' · ' + agEsc(p.note) : ''}${p.created_by === 'pro' ? ' · lançado por ' + agEsc(String(b.pro_name).split(' ')[0]) : ''}${b.status === 'cancelado' || b.status === 'recusado' ? ' · <span class="ag-rep-warn">horário cancelado</span>' : ''}</small></div>
          <span class="ag-rep-val">${agMoney(p.amount)}</span><span></span>
          <button type="button" class="ag-icon-btn" data-act="rep-undo" data-pid="${agEsc(p.id)}" title="Desfazer recebimento" aria-label="Desfazer recebimento">${AG_ICON.x}</button></div>`;
      }).join('')}</div>`;
    } else if (!d.open.length) {
      html += `<div class="ag-empty">${AG_ICON.inbox}<b>Nenhum recebimento neste período</b><p>Na Semana, abra as ações de um atendimento e toque em "Receber pagamento". Os profissionais também lançam pela "Minha agenda".</p></div>`;
    }
    if (pros.length && AG.proSet && !pros.some((p) => AG.proSet[p.id] && +AG.proSet[p.id].commission_pct > 0)) {
      html += '<p class="ag-hint">Para calcular comissões, defina a % de cada profissional em Configurar → Profissionais → Recebimentos.</p>';
    }
    html += '<div data-miss></div>';
    return html;
  }
  function agReportCsv() {
    const d = agReportData(), R = AG.rep, rg = agPeriodRange(R.period);
    const num = (v) => (+v || 0).toFixed(2).replace('.', ',');
    const cell = (v) => { const s = String(v == null ? '' : v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const rows = [['Data', 'Hora', 'Profissional', 'Cliente', 'Serviço', 'Situação', 'Preço', 'Recebido', 'Forma', 'Comissão %', 'Comissão R$', 'Observação', 'Lançado por']];
    d.inP.slice().sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at)).forEach((b) => {
      if (b.status === 'pendente' || b.status === 'recusado') return;
      const w = agLocal(b.starts_at), date = w.key.split('-').reverse().join('/');
      const base = [date, agHm(w.m), b.pro_name, b.customer_name, b.service_name, (AG_STATUS[b.status] || {}).txt || b.status, agPriceOf(b) ? num(agPriceOf(b)) : ''];
      const ps = d.pays.filter((p) => p.booking_id === b.id);
      if (!ps.length) rows.push(base.concat(['', '', '', '', '', '']));
      ps.forEach((p) => rows.push(base.concat([num(p.amount), AG_METHODS[p.method] || p.method, num(p.commission_pct), num((+p.amount || 0) * (+p.commission_pct || 0) / 100), p.note || '', p.created_by === 'dono' ? 'Loja' : 'Profissional'])));
    });
    const csv = '﻿' + rows.map((r) => r.map(cell).join(';')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `recebimentos-${activeStore}-${rg[0]}${R.pro !== 'all' ? '-' + R.pro : ''}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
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
    // A senha é pedida pelos acessos da equipe (logo acima); quando chega, esta tela é redesenhada e carrega aqui.
    if (AG.proSet === null && !AG.proSetLoading && currentUserPasswordCache) setTimeout(() => agLoadProSet(), 0);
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
      if (AG.view === 'relatorio') agLoadReport(AG.rep.loaded);
      else if (AG.view !== 'config' && !AG.loadedKey) agLoad(false);
      return;
    }
    const act = t.getAttribute('data-act');
    if (act === 'copy-url') {
      navigator.clipboard.writeText(getBookingPublicUrl()).then(() => { showToast('Link da agenda copiado!'); if (window.LinksViSom) LinksViSom.copiado(); }).catch(() => showToast('Não foi possível copiar.', 'error'));
    } else if (act === 'sound') {
      const on = !LinksViSom.ligado();
      LinksViSom.ligar(on);
      agRender();
      showToast(on ? 'Sons ligados.' : 'Sons desligados. Os avisos continuam aparecendo na tela.');
      if (on) LinksViSom.aprovado();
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
      if (status === 'cancelado') {
        agAskCancel(id);
      } else if (status === 'recusado') {
        showConfirm('Recusar pedido?', 'O horário fica livre de novo. Depois você pode avisar o cliente pelo WhatsApp.', 'Recusar', 'Voltar', true)
          .then((yes) => { if (yes) run(); });
      } else run();
    } else if (act === 'pay') {
      const det = t.closest('details'); if (det) det.open = false;
      agOpenPay(t.getAttribute('data-id'));
    } else if (act === 'rep-undo') {
      agUndoPay(t.getAttribute('data-pid'));
    } else if (act === 'rep-csv') {
      agReportCsv();
    } else if (act === 'rep-reload') {
      AG.payOff = false; AG.rep.key = ''; AG.proSet = null; agLoadReport(false);
    } else if (act === 'block-open') {
      agOpenBlock();
    } else if (act === 'new-open') {
      agOpenNew();
    } else if (act === 'cl-toggle') {
      AG.clOpen = !AG.clOpen; AG.cl.page = 0; agRender();
      if (AG.clOpen) agLoadClients(AG.cl.q);
    } else if (act === 'cl-pg') {
      AG.cl.page += +t.getAttribute('data-d'); agRender();
      const cp = document.querySelector('#agenda-root .ag-clp'); if (cp) cp.scrollIntoView({ block: 'start', behavior: 'smooth' });
    } else if (act === 'cl-del') {
      agDeleteClient(t.getAttribute('data-ph'), t.getAttribute('data-nm'));
    } else if (act === 'cl-book') {
      agOpenNew(t.getAttribute('data-ph'), t.getAttribute('data-nm'));
    } else if (act === 'cl-card') {
      agOpenCard(t.getAttribute('data-ph'), t.getAttribute('data-nm'));
    } else if (act === 'rem-open') {
      agOpenRemind();
    } else if (act === 'miss-all') {
      AG.miss.all = !AG.miss.all; agDrawMissing();
    } else if (act === 'unblock') {
      const id = t.getAttribute('data-id');
      showConfirm('Remover bloqueio?', 'O horário volta a ficar disponível para os clientes.', 'Remover', 'Voltar').then(async (yes) => {
        if (!yes) return;
        const pwd = await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha:'); if (!pwd) return;
        const { error } = await supabaseClient.rpc('booking_admin_remove_block', { p_store_id: activeStore, p_password: pwd, p_id: id });
        if (error) { showToast('Não foi possível remover.', 'error'); return; }
        AG.blocks = AG.blocks.filter((k) => k.id !== id); if (window.LinksViSom) LinksViSom.desfeito(); agRender();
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
    } else if (t.getAttribute('data-act') === 'rep-period') {
      AG.rep.period = t.value; agLoadReport(false);
    } else if (t.getAttribute('data-act') === 'rep-pro') {
      AG.rep.pro = t.value; agRender();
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

  // ---- agendar pelo painel (cliente pediu pelo WhatsApp, ligou ou chegou na hora) ----
  function agSvcsOf(proId) {
    const p = agCfg().pros.find((x) => x.id === proId), ids = (p && p.services) || [];
    return agCfg().services.filter((x) => ids.indexOf(x.id) >= 0);
  }
  function agSvcOptions(proId) {
    const list = agSvcsOf(proId);
    return list.length ? list.map((x) => `<option value="${agEsc(x.id)}">${agEsc(x.name)} · ${+x.minutes || 30} min${+x.price ? ' · ' + agMoney(+x.price) : ''}</option>`).join('')
      : '<option value="">Sem serviços marcados</option>';
  }
  function agNewFormHtml(today, pros) {
    const act = pros.filter((p) => p.active !== false);
    if (!act.length) return '<p class="ag-muted">Cadastre um profissional em Configurar para agendar.</p>';
    const pro0 = AG.proFilter !== 'all' && act.some((p) => p.id === AG.proFilter) ? AG.proFilter : act[0].id;
    const nowM = Math.min(1425, Math.ceil(agLocal(new Date(Date.now() + 15 * 60000).toISOString()).m / 15) * 15);
    return `<form class="ag-block-form" data-act="new-form" autocomplete="off">
      <label class="ag-wide"><span>WhatsApp do cliente</span><input name="phone" type="tel" inputmode="tel" class="ag-input" placeholder="(00) 00000-0000"></label>
      <label class="ag-wide"><span>Nome do cliente</span><input name="name" class="ag-input" maxlength="80" required placeholder="Digite o WhatsApp ou o nome"></label>
      <div class="ag-sug ag-wide" data-new-sug hidden></div>
      ${act.length > 1 ? `<label><span>Profissional</span><select name="pro" class="ag-select">${act.map((p) => `<option value="${agEsc(p.id)}"${p.id === pro0 ? ' selected' : ''}>${agEsc(p.name)}</option>`).join('')}</select></label>` : `<input type="hidden" name="pro" value="${agEsc(pro0)}">`}
      <label><span>Serviço</span><select name="svc" class="ag-select">${agSvcOptions(pro0)}</select></label>
      <label><span>Dia</span><input type="date" name="day" class="ag-input" required value="${today}" min="${agAddDays(today, -7)}"></label>
      <label><span>Hora</span><input type="time" name="time" class="ag-input" required value="${agHm(nowM)}" step="300"></label>
      <div class="ag-slots ag-wide" data-new-slots></div>
      <p class="ag-hint-line" data-new-hint>Entra já confirmado na agenda.</p>
      <button type="submit" class="ag-btn">Agendar</button>
    </form>`;
  }
  function agOpenNew(ph, nm) {
    agCloseNew();
    AG_CL.auto = ''; AG_SL.key = ''; AG_SL.cache = {};
    const pros = agCfg().pros, today = agToday();
    const el = document.createElement('div');
    el.className = 'ag-modal'; el.id = 'ag-new-modal';
    el.innerHTML = `<div class="ag-modal-card" role="dialog" aria-modal="true" aria-labelledby="ag-new-t">
      <button type="button" class="ag-icon-btn ag-modal-x" data-new="close" aria-label="Fechar">${AG_ICON.x}</button>
      <h3 id="ag-new-t">Agendar cliente</h3>
      <p class="ag-modal-sub">Cliente pediu pelo WhatsApp, ligou ou chegou na hora.</p>
      ${agNewFormHtml(today, pros)}
    </div>`;
    document.body.appendChild(el); document.body.style.overflow = 'hidden';
    const f = el.querySelector('form'); if (!f) return;
    if (ph) {
      f.phone.value = agFmtPhone(ph); f.name.value = AG_CL.auto = nm || '';
      agClientSearch(f, 'phone'); f.svc.focus();
    } else f.phone.focus();
    agNewCheck(f);
  }
  function agOpenBlock() {
    agCloseNew();
    const pros = agCfg().pros, today = agToday();
    const el = document.createElement('div');
    el.className = 'ag-modal'; el.id = 'ag-new-modal';
    el.innerHTML = `<div class="ag-modal-card" role="dialog" aria-modal="true" aria-labelledby="ag-blk-t">
      <button type="button" class="ag-icon-btn ag-modal-x" data-new="close" aria-label="Fechar">${AG_ICON.x}</button>
      <h3 id="ag-blk-t">Bloquear horário</h3>
      <p class="ag-modal-sub">Ninguém consegue marcar nesse horário.</p>
      <form class="ag-block-form" data-act="block-form">
        <label class="ag-wide"><span>Profissional</span><select name="pro" class="ag-select"><option value="">Todos (loja fechada)</option>${pros.map((p) => `<option value="${agEsc(p.id)}"${AG.proFilter === p.id ? ' selected' : ''}>${agEsc(p.name)}</option>`).join('')}</select></label>
        <label class="ag-wide"><span>Dia</span><input type="date" name="day" class="ag-input" required value="${today}" min="${today}"></label>
        <label class="ag-check ag-wide"><input type="checkbox" name="allday"> Dia inteiro</label>
        <label><span>Das</span><input type="time" name="from" class="ag-input" value="12:00" step="900"></label>
        <label><span>Até</span><input type="time" name="to" class="ag-input" value="13:00" step="900"></label>
        <label class="ag-wide"><span>Motivo (só você vê)</span><input name="reason" class="ag-input" maxlength="120" placeholder="Ex.: folga, feriado, consulta médica"></label>
        <button type="submit" class="ag-btn">Bloquear</button>
      </form>
    </div>`;
    document.body.appendChild(el); document.body.style.overflow = 'hidden';
  }
  async function agDeleteClient(ph, nm) {
    const yes = await showConfirm('Excluir ' + agEsc(nm) + '?', 'O nome e o telefone saem do cadastro e dos horários antigos. Os recebimentos continuam no relatório como "Cliente removido". Não dá para desfazer.', 'Excluir cliente', 'Voltar', true);
    if (!yes) return;
    const pwd = await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha para excluir o cliente:'); if (!pwd) return;
    const { error } = await supabaseClient.rpc('booking_admin_delete_client', { p_store_id: activeStore, p_password: pwd, p_phone: ph });
    if (error) {
      const msg = error.message || '';
      showToast(/tem_horario/.test(msg) ? nm.split(' ')[0] + ' tem horário marcado. Cancele o horário antes de excluir.' : agErrText(error) === 'setup' ? 'Rode o supabase_agenda.sql no Supabase.' : agErrText(error) === 'senha' ? 'Senha incorreta.' : 'Não foi possível excluir.', 'error');
      return;
    }
    showToast(nm.split(' ')[0] + ' excluído do cadastro.');
    if (window.LinksViSom) LinksViSom.desfeito();
    AG.cl.list = (AG.cl.list || []).filter((c) => c.phone !== ph);
    AG.bookings.forEach((b) => { if (b.customer_phone === ph) { b.customer_name = 'Cliente removido'; b.customer_phone = ''; } });
    agRender();
  }
  function agCloseNew() {
    const el = document.getElementById('ag-new-modal'); if (!el) return;
    const wasRem = !!el.querySelector('#ag-rem-t');
    el.remove(); AG.card = null; if (!document.getElementById('ag-pay-modal')) document.body.style.overflow = '';
    if (wasRem && AG.view === 'semana') agRenderKeepScroll();
  }
  document.addEventListener('click', (e) => {
    const el = document.getElementById('ag-new-modal'); if (!el || !el.contains(e.target)) return;
    if (e.target === el) return agCloseNew();
    const t = e.target.closest('[data-new],[data-act="cl-pick"]'); if (!t) return;
    const nv = t.getAttribute('data-new');
    if (nv === 'close') return agCloseNew();
    if (nv === 'slot') { const sf = t.closest('form'); sf.time.value = agHm(+t.getAttribute('data-m')); agNewCheck(sf); return; }
    if (nv === 'rem-send') { agRemMark(t.getAttribute('data-id')); t.classList.add('is-sent'); t.textContent = 'Enviado ✓'; if (window.LinksViSom) LinksViSom.copiado(); return; }
    if (nv === 'card-save') { agSaveCardNote(t); return; }
    if (nv === 'card-book') { agOpenNew(t.getAttribute('data-ph'), t.getAttribute('data-nm')); return; }
    const f = t.closest('form'); if (!f) return;
    f.phone.value = agFmtPhone(t.getAttribute('data-ph'));
    f.name.value = AG_CL.auto = t.getAttribute('data-nm');
    f.querySelector('[data-new-sug]').innerHTML = `<div class="ag-known"><b>Já é cliente</b> · ${agEsc(t.getAttribute('data-when') || '')}</div>`;
    agNewCheck(f);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.getElementById('ag-new-modal')) agCloseNew(); });

  // ---- lista de clientes ----
  function agClientsHtml() {
    const C = AG.cl;
    let h = `<div class="ag-clp"><input class="ag-input" data-cl-q type="search" placeholder="Buscar por nome ou telefone" value="${agEsc(C.q)}" autocomplete="off">`;
    if (C.off) return h + '<p class="ag-muted">Para ver os clientes, rode o supabase_agenda.sql no Supabase.</p></div>';
    if (!C.list) return h + '<p class="ag-muted">Carregando clientes…</p></div>';
    if (!C.list.length) return h + `<p class="ag-muted">${C.q ? 'Nenhum cliente encontrado.' : 'Os clientes aparecem aqui depois do primeiro agendamento.'}</p></div>`;
    h += `<p class="ag-muted">${C.q ? C.list.length + ' encontrado' + (C.list.length > 1 ? 's' : '') : C.list.length + (C.list.length >= 500 ? '+' : '') + ' cliente' + (C.list.length > 1 ? 's' : '') + ', os mais recentes primeiro'}</p>`;
    const per = window.matchMedia('(max-width: 640px)').matches ? 5 : 10, pages = Math.ceil(C.list.length / per);
    C.page = Math.min(C.page || 0, pages - 1);
    h += C.list.slice(C.page * per, C.page * per + per).map((c) => {
      const d = String(c.phone).replace(/\D/g, ''), wa = d.length === 10 || d.length === 11 ? '55' + d : d;
      return `<div class="ag-cl"><div class="ag-cl-main"><button type="button" class="ag-cl-nm" data-act="cl-card" data-ph="${agEsc(c.phone)}" data-nm="${agEsc(c.name)}" title="Abrir ficha">${agEsc(c.name)}</button><small>${agEsc(agFmtPhone(d))} · ${agEsc(agClientWhen(c))}</small></div>
        <a class="ag-icon-btn ag-wa" href="https://wa.me/${agEsc(wa)}" target="_blank" rel="noopener" aria-label="WhatsApp de ${agEsc(c.name)}">${AG_ICON.wa}</a>
        <button type="button" class="ag-btn ag-btn--sm" data-act="cl-book" data-ph="${agEsc(c.phone)}" data-nm="${agEsc(c.name)}">Agendar</button>
        <button type="button" class="ag-icon-btn ag-cl-del" data-act="cl-del" data-ph="${agEsc(c.phone)}" data-nm="${agEsc(c.name)}" title="Excluir cliente" aria-label="Excluir ${agEsc(c.name)}">${AG_ICON.trash}</button></div>`;
    }).join('');
    if (pages > 1) h += `<div class="ag-pager"><button type="button" class="ag-btn ag-btn--ghost ag-btn--sm" data-act="cl-pg" data-d="-1"${C.page ? '' : ' disabled'}>‹ Anterior</button><span>${C.page + 1} de ${pages}</span><button type="button" class="ag-btn ag-btn--ghost ag-btn--sm" data-act="cl-pg" data-d="1"${C.page < pages - 1 ? '' : ' disabled'}>Próxima ›</button></div>`;
    return h + '</div>';
  }
  async function agLoadClients(q) {
    const C = AG.cl; if (q !== C.q) C.page = 0; C.q = q; const seq = ++C.seq;
    const pwd = currentUserPasswordCache || await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha para ver os clientes:');
    if (!pwd) { AG.clOpen = false; agRender(); return; }
    const { data, error } = await supabaseClient.rpc('booking_admin_clients', { p_store_id: activeStore, p_password: pwd, p_q: q, p_limit: 500 });
    if (seq !== C.seq) return;
    if (error) { if (agErrText(error) === 'setup') C.off = true; else C.list = C.list || []; } else C.list = data || [];
    const box = document.querySelector('#agenda-root .ag-clp'); if (!box || !AG.clOpen) return;
    const inp = box.querySelector('[data-cl-q]'), focused = document.activeElement === inp, pos = inp ? inp.selectionStart : 0;
    const tmp = document.createElement('div'); tmp.innerHTML = agClientsHtml(); box.replaceWith(tmp.firstChild);
    if (focused) { const ni = document.querySelector('#agenda-root [data-cl-q]'); ni.focus(); try { ni.setSelectionRange(pos, pos); } catch (er) {} }
  }
  document.addEventListener('input', (e) => {
    if (!e.target.matches || !e.target.matches('#agenda-root [data-cl-q]')) return;
    clearTimeout(AG.cl.timer); const v = e.target.value.trim();
    AG.cl.timer = setTimeout(() => agLoadClients(v), 250);
  });

  function agNewCheck(f) {
    agDrawSlots(f);
    const hint = f.querySelector('[data-new-hint]'); if (!hint || !f.day.value || !f.time.value) return;
    const proId = f.pro.value, sv = agSvcsOf(proId).find((x) => x.id === f.svc.value) || {};
    const s = agToMin(f.time.value), e = s + (+sv.minutes || 30);
    const p = agCfg().pros.find((x) => x.id === proId);
    const ivs = ((p && p.hours && typeof p.hours === 'object' ? p.hours : agCfg().hours)[String(agDow(f.day.value))] || []);
    const inside = ivs.some((iv) => agToMin(iv[0]) <= s && (iv[1] === '24:00' || iv[1] === '00:00' ? 1440 : agToMin(iv[1])) >= e);
    const clash = AG.bookings.some((b) => b.pro_id === proId && (b.status === 'pendente' || b.status === 'confirmado') && Date.parse(b.starts_at) < agInstant(f.day.value, e) && Date.parse(b.ends_at) > agInstant(f.day.value, s));
    hint.classList.toggle('is-warn', clash || !inside);
    hint.textContent = clash ? 'Já tem cliente nesse horário.' : !inside ? 'Fora do horário de atendimento. Dá para agendar mesmo assim.' : 'Entra já confirmado na agenda.';
  }
  // Busca de clientes: o cadastro sai dos agendamentos já feitos na loja
  const AG_CL = { timer: 0, seq: 0, off: false, auto: '' };
  const agFmtPhone = (v) => { const d = String(v || '').replace(/\D/g, '').slice(-11); return d.length === 11 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7) : d.length === 10 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6) : d; };
  function agClientWhen(c) {
    const parts = [c.visits ? c.visits + (c.visits === 1 ? ' visita' : ' visitas') : 'nenhuma visita ainda'];
    if (c.last_at) { const l = agLocal(c.last_at); parts.push('última ' + agDay(l.key) + ' ' + AG_MON[agMon(l.key)]); }
    if (c.next_at) { const n = agLocal(c.next_at); parts.push('próximo ' + agDay(n.key) + ' ' + AG_MON[agMon(n.key)] + ' ' + agHm(n.m)); }
    return parts.join(' · ');
  }
  function agClientSearch(f, by) {
    clearTimeout(AG_CL.timer);
    const box = f.querySelector('[data-new-sug]'); if (!box || AG_CL.off || !currentUserPasswordCache) return;
    const ph = f.phone.value.replace(/\D/g, ''), nm = f.name.value.trim();
    const q = by === 'phone' ? (ph.length >= 4 ? ph : '') : (!ph && nm.length >= 2 && nm !== AG_CL.auto ? nm : '');
    if (!q) { if (by === 'phone' || !ph) { box.hidden = true; box.innerHTML = ''; } return; }
    AG_CL.timer = setTimeout(async () => {
      const seq = ++AG_CL.seq;
      const { data, error } = await supabaseClient.rpc('booking_admin_clients', { p_store_id: activeStore, p_password: currentUserPasswordCache, p_q: q });
      if (seq !== AG_CL.seq || !box.isConnected) return;
      if (error) { if (agErrText(error) === 'setup') AG_CL.off = true; return; }
      const list = data || [];
      const exact = by === 'phone' && ph.length >= 10 ? list.find((c) => c.phone === ph || c.phone.slice(-ph.length) === ph || ph.slice(-c.phone.length) === c.phone) : null;
      if (exact) {
        if (!nm || nm === AG_CL.auto) { f.name.value = exact.name; AG_CL.auto = exact.name; }
        box.innerHTML = `<div class="ag-known"><b>Já é cliente</b> · ${agEsc(agClientWhen(exact))}${nm && nm !== exact.name ? ' · no cadastro como ' + agEsc(exact.name) : ''}</div>`;
        box.hidden = false; return;
      }
      if (!list.length) {
        box.innerHTML = by === 'phone' && ph.length >= 10 ? '<div class="ag-known">Cliente novo: digite o nome.</div>' : '';
        box.hidden = !box.innerHTML; return;
      }
      box.innerHTML = list.map((c) => `<button type="button" data-act="cl-pick" data-ph="${agEsc(c.phone)}" data-nm="${agEsc(c.name)}" data-when="${agEsc(agClientWhen(c))}"><b>${agEsc(c.name)}</b><small>${agEsc(agFmtPhone(c.phone))} · ${agEsc(agClientWhen(c))}</small></button>`).join('');
      box.hidden = false;
    }, 250);
  }
  document.addEventListener('input', (e) => {
    const f = e.target.form; if (!f || !f.matches('form[data-act="new-form"]')) return;
    if (e.target.name === 'name') agClientSearch(f, 'name');
    if (e.target.name === 'phone') {
      const d = e.target.value.replace(/\D/g, '').slice(0, 11);
      e.target.value = d.length <= 2 ? (d ? '(' + d : '') : d.length <= 6 ? '(' + d.slice(0, 2) + ') ' + d.slice(2) : d.length <= 10 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6) : '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
    }
    if (e.target.name === 'phone') agClientSearch(f, 'phone');
    agNewCheck(f);
  });
  document.addEventListener('change', (e) => {
    const f = e.target.form; if (!f || !f.matches('form[data-act="new-form"]')) return;
    if (e.target.name === 'pro') f.svc.innerHTML = agSvcOptions(f.pro.value);
    agNewCheck(f);
  });
  // Avisa o celular do profissional mesmo com a "Minha agenda" fechada (ver api/push.js)
  function agPushPro(id, kind) {
    if (location.protocol === 'file:') return;
    try { fetch('/api/push', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, kind }) }).catch(() => {}); } catch (e) {}
  }

  // ---- horários livres no Agendar: toca no horário e ele vai para o campo Hora ----
  const AG_SL = { cache: {}, key: '', seq: 0 };
  async function agDayData(day) {
    const wk = agWeekStart(AG.weekOffset);
    if (AG.loadedKey === activeStore + '|' + wk && day >= wk && day <= agAddDays(wk, 6)) return { b: AG.bookings, k: AG.blocks };
    if (AG_SL.cache[day]) return AG_SL.cache[day];
    const pwd = currentUserPasswordCache; if (!pwd) throw new Error('senha');
    const a = { p_store_id: activeStore, p_password: pwd, p_from: new Date(agInstant(day, 0)).toISOString(), p_to: new Date(agInstant(day, 1440)).toISOString() };
    const [b, k] = await Promise.all([supabaseClient.rpc('booking_admin_list', a), supabaseClient.rpc('booking_admin_blocks', a)]);
    if (b.error || k.error) throw new Error('x');
    return (AG_SL.cache[day] = { b: b.data || [], k: k.data || [] });
  }
  function agMarkSlot(f) {
    const m = agToMin(f.time.value);
    f.querySelectorAll('[data-new="slot"]').forEach((b) => b.setAttribute('aria-pressed', String(+b.getAttribute('data-m') === m)));
  }
  async function agDrawSlots(f) {
    const box = f.querySelector('[data-new-slots]'); if (!box) return;
    const day = f.day.value, proId = f.pro.value, sv = agSvcsOf(proId).find((x) => x.id === f.svc.value) || {}, dur = +sv.minutes || 30;
    const key = day + '|' + proId + '|' + dur;
    if (key === AG_SL.key) { agMarkSlot(f); return; }
    AG_SL.key = key; const seq = ++AG_SL.seq;
    const p = agCfg().pros.find((x) => x.id === proId);
    const ivs = day ? ((p && p.hours && typeof p.hours === 'object' ? p.hours : agCfg().hours)[String(agDow(day))] || []) : [];
    if (!day) { box.innerHTML = ''; return; }
    if (day < agToday()) { box.innerHTML = '<p class="ag-slots-n">Dia que já passou: digite a hora do atendimento.</p>'; return; }
    if (!ivs.length) { box.innerHTML = '<p class="ag-slots-n">Não atende nesse dia. Para um encaixe, digite a hora.</p>'; return; }
    box.innerHTML = '<p class="ag-slots-n">Buscando horários livres…</p>';
    let data;
    try { data = await agDayData(day); } catch (e) { if (seq === AG_SL.seq) { AG_SL.key = ''; box.innerHTML = ''; } return; }
    if (seq !== AG_SL.seq || !box.isConnected) return;
    const busy = data.b.filter((b) => b.pro_id === proId && (b.status === 'pendente' || b.status === 'confirmado')).map((b) => ({ s: Date.parse(b.starts_at), e: Date.parse(b.ends_at) }))
      .concat(data.k.filter((k) => k.pro_id == null || k.pro_id === proId).map((k) => ({ s: Date.parse(k.starts_at), e: Date.parse(k.ends_at) })));
    const step = Math.max(5, +agCfg().step || 30), now = Date.now(), list = [];
    ivs.forEach((iv) => {
      const a = agToMin(iv[0]), z = iv[1] === '00:00' || iv[1] === '24:00' ? 1440 : agToMin(iv[1]);
      for (let m = a; m + dur <= z; m += step) {
        const st = agInstant(day, m), en = st + dur * 60000;
        if (st >= now && !busy.some((b) => b.s < en && b.e > st)) list.push(m);
      }
    });
    box.innerHTML = list.length
      ? `<span class="ag-slots-t">Horários livres · toque para escolher</span><div class="ag-slots-g">${list.map((m) => `<button type="button" class="ag-slot" data-new="slot" data-m="${m}" aria-pressed="false">${agHm(m)}</button>`).join('')}</div>`
      : '<p class="ag-slots-n">Sem horário livre nesse dia. Dá para digitar a hora mesmo assim.</p>';
    agMarkSlot(f);
  }

  // ---- lembrete de amanhã ----
  function agRemMap() { try { return JSON.parse(localStorage.getItem('lv_lemb_' + activeStore) || '{}') || {}; } catch (e) { return {}; } }
  function agRemMark(id) {
    const m = agRemMap(), lim = Date.now() - 3 * 864e5; m[id] = Date.now();
    Object.keys(m).forEach((k) => { if (m[k] < lim) delete m[k]; });
    try { localStorage.setItem('lv_lemb_' + activeStore, JSON.stringify(m)); } catch (e) {}
  }
  function agTmrList() {
    const tk = agAddDays(agToday(), 1);
    return (AG.tmr || AG.bookings).filter((b) => b.status === 'confirmado' && agLocal(b.starts_at).key === tk && (AG.proFilter === 'all' || b.pro_id === AG.proFilter))
      .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  }
  function agRemindHtml() {
    if (AG.weekOffset !== 0) return '';
    const list = agTmrList(); if (!list.length) return '';
    const m = agRemMap(), sent = list.filter((b) => m[b.id]).length, all = sent === list.length;
    return `<button type="button" class="ag-remind${all ? ' is-done' : ''}" data-act="rem-open">${AG_ICON.wa}<span><b>Lembrete de amanhã</b><small>${list.length} cliente${list.length > 1 ? 's' : ''}${sent ? ' · ' + sent + (sent > 1 ? ' avisados' : ' avisado') : ' · avise pelo WhatsApp'}</small></span><i>${all ? 'Enviados' : 'Enviar'}</i></button>`;
  }
  function agOpenRemind() {
    agCloseNew();
    const list = agTmrList(), m = agRemMap(), tk = agAddDays(agToday(), 1), multi = agCfg().pros.length > 1;
    const el = document.createElement('div');
    el.className = 'ag-modal'; el.id = 'ag-new-modal';
    el.innerHTML = `<div class="ag-modal-card" role="dialog" aria-modal="true" aria-labelledby="ag-rem-t">
      <button type="button" class="ag-icon-btn ag-modal-x" data-new="close" aria-label="Fechar">${AG_ICON.x}</button>
      <h3 id="ag-rem-t">Lembrete de amanhã</h3>
      <p class="ag-modal-sub">${agEsc(agNiceDate(tk))}. Toque em Enviar: o WhatsApp abre com a mensagem pronta.</p>
      ${list.length ? list.map((b) => {
        const w = agLocal(b.starts_at), ok = agDigits(b.customer_phone).length >= 10, sent = !!m[b.id];
        return `<div class="ag-rem-li"><span class="ag-rem-t">${agHm(w.m)}</span><span class="ag-rem-m"><b>${agEsc(b.customer_name)}</b><small>${agEsc(b.service_name)}${multi ? ' · ' + agEsc(b.pro_name) : ''}</small></span>
          ${ok ? `<a class="ag-btn ag-btn--sm ag-btn--wa${sent ? ' is-sent' : ''}" data-new="rem-send" data-id="${agEsc(b.id)}" href="${agEsc(agWaToCustomer(b, 'lembrete'))}" target="_blank" rel="noopener">${sent ? 'Enviado ✓' : 'Enviar'}</a>` : '<small class="ag-muted">sem WhatsApp</small>'}</div>`;
      }).join('') : '<p class="ag-muted">Nenhum horário confirmado para amanhã.</p>'}
    </div>`;
    document.body.appendChild(el); document.body.style.overflow = 'hidden';
  }

  // ---- ficha do cliente ----
  async function agOpenCard(ph, nm) {
    agCloseNew();
    AG.card = { ph, nm, data: null, err: null };
    const el = document.createElement('div');
    el.className = 'ag-modal'; el.id = 'ag-new-modal';
    el.innerHTML = '<div class="ag-modal-card ag-card" role="dialog" aria-modal="true" aria-labelledby="ag-card-t" data-card></div>';
    document.body.appendChild(el); document.body.style.overflow = 'hidden';
    agDrawCard();
    const pwd = currentUserPasswordCache || await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha para ver a ficha:');
    if (!pwd) { agCloseNew(); return; }
    const { data, error } = await supabaseClient.rpc('booking_admin_client_card', { p_store_id: activeStore, p_password: pwd, p_phone: ph });
    if (!AG.card || AG.card.ph !== ph) return;
    if (error) { AG.card.err = agErrText(error); if (AG.card.err === 'senha') currentUserPasswordCache = null; } else AG.card.data = data || {};
    agDrawCard();
  }
  function agDrawCard() {
    const box = document.querySelector('#ag-new-modal [data-card]'); if (!box || !AG.card) return;
    const C = AG.card, c = C.data, d = agDigits(C.ph), wa = d.length === 10 || d.length === 11 ? '55' + d : d;
    const since = c && c.first_at ? agLocal(c.first_at).key : null;
    let h = `<button type="button" class="ag-icon-btn ag-modal-x" data-new="close" aria-label="Fechar">${AG_ICON.x}</button>
      <h3 id="ag-card-t">${agEsc((c && c.name) || C.nm || 'Cliente')}</h3>
      <p class="ag-modal-sub">${agEsc(agFmtPhone(d))}${since ? ' · cliente desde ' + AG_MON[agMon(since)] + '/' + since.slice(0, 4) : ''}</p>`;
    if (C.err) { box.innerHTML = h + `<p class="ag-muted">${C.err === 'setup' ? 'Para ver a ficha, rode o supabase_agenda.sql no Supabase.' : C.err === 'senha' ? 'Senha incorreta.' : 'Não foi possível abrir a ficha agora.'}</p>`; return; }
    if (!c) { box.innerHTML = h + '<div class="ag-empty" style="border:0"><span class="ag-spin"></span><p>Abrindo a ficha…</p></div>'; return; }
    h += `<div class="ag-fstats"><div><b>${c.visits || 0}</b><small>${c.visits === 1 ? 'visita' : 'visitas'}</small></div><div><b>${agMoney(+c.spent || 0)}</b><small>gastou</small></div>
      <div${c.faltas ? ' class="is-bad"' : ''}><b>${c.faltas || 0}</b><small>${c.faltas === 1 ? 'falta' : 'faltas'}</small></div><div><b>${c.cancels || 0}</b><small>cancelou</small></div></div>`;
    if (c.next_at) { const n = agLocal(c.next_at); h += `<p class="ag-fnext">Próximo horário: <b>${agEsc(agNiceDate(n.key))} às ${agHm(n.m)}</b></p>`; }
    h += `<div class="ag-facts">${d.length >= 10 ? `<a class="ag-btn ag-btn--wa" href="https://wa.me/${agEsc(wa)}" target="_blank" rel="noopener">${AG_ICON.wa}WhatsApp</a>` : ''}<button type="button" class="ag-btn" data-new="card-book" data-ph="${agEsc(C.ph)}" data-nm="${agEsc((c && c.name) || C.nm)}">Agendar</button></div>
      <label class="ag-fnote"><span>Observações · a equipe toda vê</span><textarea class="ag-input" data-card-note maxlength="500" rows="3" placeholder="Ex.: prefere máquina 2, alergia a lâmina, gosta de café">${agEsc(c.note || '')}</textarea></label>
      <div class="ag-fnote-acts"><button type="button" class="ag-btn ag-btn--ghost ag-btn--sm" data-new="card-save">Salvar observação</button><small data-card-st></small></div>`;
    const hist = c.history || [], multi = agCfg().pros.length > 1;
    h += `<h4 class="ag-rep-h">Histórico <span>${hist.length >= 30 ? 'últimos 30' : hist.length}</span></h4>` + (hist.length ? hist.map((x) => {
      const w = agLocal(x.starts_at), st = AG_STATUS[x.status] || { txt: x.status, cls: '' };
      return `<div class="ag-fh"><span>${agEsc(x.service_name)}${multi ? ' · ' + agEsc(x.pro_name) : ''}${+x.paid ? ' · ' + agMoney(+x.paid) : ''}</span><span class="ag-pill is-${st.cls}">${st.txt}</span>
        <small>${AG_WD[agDow(w.key)]} ${agDay(w.key)} ${AG_MON[agMon(w.key)]} ${w.key.slice(0, 4)} · ${agHm(w.m)}</small></div>`;
    }).join('') : '<p class="ag-muted">Nenhum horário ainda.</p>');
    box.innerHTML = h;
  }
  async function agSaveCardNote(btn) {
    const ta = document.querySelector('#ag-new-modal [data-card-note]'), st = document.querySelector('#ag-new-modal [data-card-st]');
    if (!ta || !AG.card) return;
    const pwd = currentUserPasswordCache || await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha:'); if (!pwd) return;
    btn.disabled = true; if (st) st.textContent = 'Salvando…';
    const { error } = await supabaseClient.rpc('booking_admin_client_note', { p_store_id: activeStore, p_password: pwd, p_phone: AG.card.ph, p_note: ta.value });
    btn.disabled = false;
    if (error) { if (st) st.textContent = ''; showToast('Não foi possível salvar.', 'error'); return; }
    if (AG.card.data) AG.card.data.note = ta.value.trim();
    if (st) st.textContent = 'Salvo.';
    if (window.LinksViSom) LinksViSom.salvo();
  }

  // ---- clientes sumidos (no relatório) ----
  async function agLoadMissing() {
    const M = AG.miss; if (M.loading) return; M.loading = true;
    const pwd = currentUserPasswordCache;
    if (!pwd) { M.loading = false; return; }
    const { data, error } = await supabaseClient.rpc('booking_admin_missing', { p_store_id: activeStore, p_password: pwd, p_days: 30 });
    M.loading = false; M.at = Date.now();
    if (error) { if (agErrText(error) === 'setup') M.off = true; else M.list = M.list || []; } else M.list = data || [];
    agDrawMissing();
  }
  function agMissLink(c) {
    const d = agDigits(c.phone), first = String(c.name || '').trim().split(' ')[0], shop = storeConfig.title || 'a loja';
    const msg = `Olá, ${first}! Aqui é da ${shop}. Faz um tempinho que você não aparece por aqui. Quer marcar seu próximo ${c.last_service || 'horário'}? É só escolher o horário: ${getBookingPublicUrl()}`;
    return `https://wa.me/${d.length === 10 || d.length === 11 ? '55' + d : d}?text=${encodeURIComponent(msg)}`;
  }
  function agDrawMissing() {
    const box = document.querySelector('#agenda-root [data-miss]'); const M = AG.miss;
    if (!box || M.off) return;
    if (!M.loading && (!M.list || Date.now() - M.at > 5 * 60000)) agLoadMissing();
    if (!M.list) { box.innerHTML = '<h4 class="ag-rep-h">Clientes sumidos</h4><p class="ag-muted">Procurando…</p>'; return; }
    const pro = AG.rep.pro, pros = agCfg().pros, multi = pros.length > 1;
    const l = M.list.filter((c) => pro === 'all' || c.last_pro === pro);
    let h = `<h4 class="ag-rep-h">Clientes sumidos <span>${l.length}</span></h4><p class="ag-muted" style="margin:-2px 0 8px">Sem voltar há mais de 30 dias e sem horário marcado. Chame pelo WhatsApp com o link de agendar.</p>`;
    if (!l.length) { box.innerHTML = h + '<p class="ag-muted">Ninguém sumido por enquanto.</p>'; return; }
    const shown = M.all ? l : l.slice(0, 8);
    h += '<div class="ag-rep-list">' + shown.map((c) => {
      const w = agLocal(c.last_at), days = Math.floor((Date.now() - Date.parse(c.last_at)) / 864e5);
      const pn = multi ? (pros.find((p) => p.id === c.last_pro) || {}).name : '';
      return `<div class="ag-miss"><div class="ag-cl-main"><button type="button" class="ag-cl-nm" data-act="cl-card" data-ph="${agEsc(c.phone)}" data-nm="${agEsc(c.name)}">${agEsc(c.name)}</button>
        <small>há ${days} dias · ${agDay(w.key)} ${AG_MON[agMon(w.key)]} · ${agEsc(c.last_service || '')}${pn ? ' com ' + agEsc(pn) : ''} · ${c.visits} visita${c.visits === 1 ? '' : 's'}</small></div>
        ${agDigits(c.phone).length >= 10 ? `<a class="ag-btn ag-btn--sm ag-btn--wa" href="${agEsc(agMissLink(c))}" target="_blank" rel="noopener">${AG_ICON.wa}Chamar</a>` : ''}</div>`;
    }).join('') + '</div>';
    if (l.length > 8) h += `<button type="button" class="ag-btn ag-btn--ghost ag-btn--sm" data-act="miss-all" style="margin-top:8px">${M.all ? 'Mostrar menos' : 'Ver todos (' + l.length + ')'}</button>`;
    box.innerHTML = h;
  }

  const AG_NEW_ERR = {
    horario_ocupado: 'Já tem cliente nesse horário.',
    horario_bloqueado: 'Esse horário está bloqueado. Remova o bloqueio antes.',
    dados_invalidos: 'Confira o nome e o WhatsApp do cliente.',
    fora_do_prazo: 'Só dá para agendar a partir de 7 dias atrás.',
    servico_invalido: 'Escolha um serviço.',
    profissional_invalido: 'Escolha um profissional.'
  };
  async function agOnNewSubmit(f) {
    const name = f.name.value.trim(), ph = f.phone.value.replace(/\D/g, '');
    if (name.length < 2) { showToast('Digite o nome do cliente.', 'error'); f.name.focus(); return; }
    if (ph && (ph.length < 10 || ph.length > 11)) { showToast('WhatsApp com DDD, ex.: (11) 91234-5678.', 'error'); f.phone.focus(); return; }
    if (!f.svc.value) { showToast('Esse profissional não tem serviços. Marque em Configurar.', 'error'); return; }
    const day = f.day.value, s = agToMin(f.time.value); if (!day || !(s >= 0)) return;
    const pwd = await ensureCurrentPassword('Confirmar Identidade', 'Digite sua senha para agendar:'); if (!pwd) return;
    const btn = f.querySelector('button[type="submit"]'); btn.disabled = true;
    const { data: newId, error } = await supabaseClient.rpc('booking_admin_create', {
      p_store_id: activeStore, p_password: pwd, p_pro_id: f.pro.value, p_service_id: f.svc.value,
      p_starts_at: new Date(agInstant(day, s)).toISOString(), p_name: name, p_phone: ph
    });
    btn.disabled = false;
    if (error) {
      const t = agErrText(error), code = Object.keys(AG_NEW_ERR).find((k) => (error.message || '').indexOf(k) >= 0);
      if (t === 'senha') currentUserPasswordCache = null;
      showToast(t === 'setup' ? 'Rode o supabase_agenda.sql no Supabase primeiro.' : t === 'senha' ? 'Senha incorreta.' : code ? AG_NEW_ERR[code] : 'Não foi possível agendar.', 'error');
      return;
    }
    showToast(name.split(' ')[0] + ' agendado ' + agNiceDate(day) + ' às ' + agHm(s) + '.');
    if (newId) agPushPro(newId, 'novo');
    if (window.LinksViSom) LinksViSom.aprovado();
    agCloseNew();
    AG.weekOffset = Math.floor((Date.parse(day + 'T12:00:00Z') - Date.parse(agWeekStart(0) + 'T12:00:00Z')) / (7 * 864e5));
    if (AG.statusFilter !== 'ok' && AG.statusFilter !== 'all') AG.statusFilter = 'ok';
    AG.loadedKey = '';
    agLoad(false);
  }

  async function agOnSubmit(e) {
    const f = e.target;
    if (f.matches && f.matches('form[data-act="staff-form"]')) { e.preventDefault(); agOnStaffSubmit(f); return; }
    if (f.matches && f.matches('form[data-act="pro-pay-form"]')) { e.preventDefault(); agOnProPaySubmit(f); return; }
    if (f.matches && f.matches('form[data-act="new-form"]')) { e.preventDefault(); agOnNewSubmit(f); return; }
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
    showToast('Horário bloqueado.'); if (window.LinksViSom) LinksViSom.salvo();
    agCloseNew(); AG.clOpen = false;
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
