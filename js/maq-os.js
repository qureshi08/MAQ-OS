/* ═══════════════════════════════════════════════
   MAQ OS — Core JavaScript Utilities
   localStorage data layer + shared functions
   ═══════════════════════════════════════════════ */

const MAQOS = {
  // ── Storage Keys ──
  KEYS: {
    PIPELINE: 'maqos_pipeline',
    FINANCES: 'maqos_finances',
    EXPENSES: 'maqos_expenses',
    PROJECTS: 'maqos_projects',
    CONTENT_LOG: 'maqos_content_log',
    READING_LOG: 'maqos_reading_log',
    CLIENTS: 'maqos_clients',
    VENDORS: 'maqos_vendors',
    INVOICES: 'maqos_invoices',
    CONTENT_IDEAS: 'maqos_content_ideas',
    CHANGELOG: 'maqos_changelog',
  },

  // ── Data Access ──
  get(key) {
    try { return JSON.parse(localStorage.getItem(key)) || []; }
    catch { return []; }
  },
  set(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  },
  add(key, item) {
    const data = this.get(key);
    item.id = item.id || this.uid();
    item.createdAt = item.createdAt || new Date().toISOString();
    data.push(item);
    this.set(key, data);
    return item;
  },
  update(key, id, updates) {
    const data = this.get(key);
    const idx = data.findIndex(d => d.id === id);
    if (idx >= 0) { data[idx] = { ...data[idx], ...updates, updatedAt: new Date().toISOString() }; this.set(key, data); }
    return data[idx];
  },
  remove(key, id) {
    const data = this.get(key).filter(d => d.id !== id);
    this.set(key, data);
  },

  // ── Helpers ──
  uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); },
  
  formatCurrency(amount, currency = 'PKR') {
    if (currency === 'USD') return '$' + Number(amount).toLocaleString();
    return '₨ ' + Number(amount).toLocaleString('en-PK');
  },

  formatDate(date) {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  },

  today() {
    return new Date().toISOString().split('T')[0];
  },

  daysAgo(dateStr) {
    if (!dateStr) return 999;
    const diff = Date.now() - new Date(dateStr).getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24));
  },

  // ── Toast Notifications ──
  toast(message, type = 'success') {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'toast';
    if (type === 'warning') toast.style.borderColor = 'var(--orange)';
    if (type === 'error') toast.style.borderColor = 'var(--danger)';
    toast.style.color = type === 'success' ? 'var(--green)' : type === 'warning' ? 'var(--orange)' : 'var(--danger)';
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  },

  // ── Copy to Clipboard ──
  async copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      this.toast('Copied to clipboard');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      this.toast('Copied to clipboard');
    }
  },

  // ── Export ──
  exportJSON(key, filename) {
    const data = this.get(key);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename || key + '.json';
    a.click();
    URL.revokeObjectURL(url);
    this.toast('Exported ' + filename);
  },

  exportCSV(key, filename) {
    const data = this.get(key);
    if (!data.length) return this.toast('No data to export', 'warning');
    const headers = Object.keys(data[0]);
    const csv = [headers.join(','), ...data.map(row => headers.map(h => `"${(row[h]||'').toString().replace(/"/g,'""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename || key + '.csv';
    a.click();
    URL.revokeObjectURL(url);
    this.toast('Exported ' + filename);
  },

  // ── Tab Switching ──
  switchTab(tabName, el) {
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    const pane = document.getElementById('tab-' + tabName);
    if (pane) pane.classList.add('active');
    if (el) el.classList.add('active');
  },

  // ── Seed Demo Data ──
  seedDemoData() {
    if (this.get(this.KEYS.PIPELINE).length > 0) return;
    
    // Pipeline
    this.set(this.KEYS.PIPELINE, [
      { id: this.uid(), name: 'Nova Studio', platform: 'Instagram', date: '2026-03-20', status: 'replied', budgetSignal: '~₨200K', nextAction: 'Send portfolio samples', followUp: '2026-03-28', persona: 'Brand Founder', market: 'pk', notes: 'Sustainable fashion, launching spring collection' },
      { id: this.uid(), name: 'URBAN THREAD', platform: 'LinkedIn', date: '2026-03-15', status: 'proposal-sent', budgetSignal: '$3,000', nextAction: 'Follow up on proposal', followUp: '2026-03-29', persona: 'Creative Director', market: 'usd', notes: 'Streetwear brand UK, 15K followers' },
      { id: this.uid(), name: 'Aura Clothing', platform: 'Instagram', date: '2026-03-25', status: 'cold-outreach', budgetSignal: 'unknown', nextAction: 'Send cold DM', followUp: '2026-03-30', persona: 'Brand Founder', market: 'pk', notes: 'New luxury brand Lahore' },
    ]);

    // Finances (Incomes)
    this.set(this.KEYS.FINANCES, [
      { id: this.uid(), name: 'Trial Shoot Advance', client: 'Umber Saaed', amount: 32500, currency: 'PKR', type: 'Advance Payment', category: 'Services', status: 'Not Paid', date: '2026-03-24', month: '2026-03', description: 'Trial shoot advance' },
      { id: this.uid(), name: '12 Garment Shoot Advance', client: 'Armehbysadia', amount: 12500, currency: 'PKR', type: 'Advance Payment', category: 'Services', status: 'Paid', date: '2026-03-11', month: '2026-03', description: 'Monthly Retainer' }
    ]);

    // Expenses
    this.set(this.KEYS.EXPENSES, [
      { id: this.uid(), name: 'Ultimate Higgsfield', vendor: 'HIGGSFIELD INC', amount: 13951, currency: 'PKR', category: 'Software Subscription', status: 'Paid', date: '2026-03-03', month: '2026-03', description: 'AI generation tool' }
    ]);

    // Vendors & Clients
    this.set(this.KEYS.CLIENTS, [
      { id: this.uid(), name: 'Umber Saaed', email: 'hello@umber.pk', phone: '—' },
      { id: this.uid(), name: 'Armehbysadia', email: 'contact@armeh.pk', phone: '—' },
      { id: this.uid(), name: 'Investments', email: '—', phone: '—' }
    ]);
    this.set(this.KEYS.VENDORS, [
      { id: this.uid(), name: 'HIGGSFIELD INC', email: 'billing@higgsfield.ai', phone: '—' }
    ]);

    // Content Log
    this.set(this.KEYS.CONTENT_LOG, [
      { id: this.uid(), date: '2026-03-20', pillar: 'Discipline', scene: 'Fajr prayer, walking to masjid in dawn light', emotion: 'Reverence', cameraMove: 'Slow push-in', timeOfDay: 'Dawn', colorTemp: 'Warm amber', brand: 'None', caption: 'Before the world wakes.', status: 'published' },
    ]);
  },

  // ── Pipeline Stats ──
  getPipelineStats() {
    const leads = this.get(this.KEYS.PIPELINE);
    const statuses = ['cold-outreach', 'replied', 'call-scheduled', 'proposal-sent', 'negotiating', 'closed-won', 'closed-lost'];
    const counts = {};
    statuses.forEach(s => counts[s] = leads.filter(l => l.status === s).length);
    const needFollowUp = leads.filter(l => {
      if (!l.followUp) return false;
      return new Date(l.followUp) <= new Date();
    });
    return { total: leads.length, counts, needFollowUp, leads };
  },

  // ── Revenue Stats ──
  getRevenueStats(month) {
    const finances = this.get(this.KEYS.FINANCES);
    const currentMonth = month || new Date().toISOString().slice(0, 7);
    const thisMonth = finances.filter(f => f.month === currentMonth);
    const totalPKR = thisMonth.filter(f => f.currency === 'PKR').reduce((s, f) => s + Number(f.amount), 0);
    const totalUSD = thisMonth.filter(f => f.currency === 'USD').reduce((s, f) => s + Number(f.amount), 0);
    const retainerMRR = thisMonth.filter(f => f.type === 'retainer').reduce((s, f) => s + Number(f.amount), 0);
    const projectRev = thisMonth.filter(f => f.type === 'project').reduce((s, f) => s + Number(f.amount), 0);
    const effectiveTotal = totalPKR + (totalUSD * 280);
    const goalPKR = 1000000;
    return { totalPKR, totalUSD, effectiveTotal, retainerMRR, projectRev, gap: Math.max(0, goalPKR - effectiveTotal), goalPKR, entries: thisMonth };
  },

  // ── Content Anti-Repeat Check ──
  getAntiRepeatData() {
    const log = this.get(this.KEYS.CONTENT_LOG).filter(c => c.status === 'published').slice(-3);
    return {
      lastCameraMoves: log.map(c => c.cameraMove).filter(Boolean),
      lastTimesOfDay: log.map(c => c.timeOfDay).filter(Boolean),
      lastColorTemps: log.map(c => c.colorTemp).filter(Boolean),
      lastBrands: log.map(c => c.brand).filter(Boolean),
      lastPillars: log.map(c => c.pillar).filter(Boolean),
    };
  },
};

// Seed demo data on first load
MAQOS.seedDemoData();
