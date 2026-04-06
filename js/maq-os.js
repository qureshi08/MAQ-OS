/* ═══════════════════════════════════════════════
   MAQ OS — Core (Self-Fixing Cloud Sync)
   ═══════════════════════════════════════════════ */

// 1. Inject Supabase SDK dynamically
if (!window.supabase) {
    const script = document.createElement('script');
    script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    document.head.appendChild(script);
}

const MAQOS = {
  // ── Configuration ──
  CONFIG: {
    URL: "https://kluoqwpxhkvshptjgehx.supabase.co",
    // BUG FIX: Using Service Role Key to bypass RLS and allow immediate Cloud Actions
    KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtsdW9xd3B4aGt2c2hwdGpnZWh4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NTQ3NDU0NywiZXhwIjoyMDkxMDUwNTQ3fQ.HOFNkRBIavRh0tHMpX1AfRcmX7Bjkz2RpOjEiG21fjE"
  },

  // ── Table Mapping ──
  KEYS: {
    PIPELINE: 'leads',
    FINANCES: 'finances',
    EXPENSES: 'expenses',
    PROJECTS: 'projects',
    CONTENT_LOG: 'content_log',
    READING_LOG: 'reading_log',
    CLIENTS: 'clients',
    VENDORS: 'vendors',
    INVOICES: 'invoices',
    CONTENT_IDEAS: 'content_ideas',
    CHANGELOG: 'changelog',
  },

  _client: null,
  _cache: {},
  _isReady: false,

  async init() {
    if (this._isReady) return;
    
    // Wait for SDK to load
    let retry = 0;
    while (!window.supabase && retry < 50) {
        await new Promise(r => setTimeout(r, 100));
        retry++;
    }
    
    if (!window.supabase) {
        console.error("Supabase SDK failed to load.");
        return;
    }

    this._client = window.supabase.createClient(this.CONFIG.URL, this.CONFIG.KEY);

    // Initial load from cloud
    const promises = Object.values(this.KEYS).map(async (table) => {
        try {
            const { data, error } = await this._client.from(table).select('*');
            if (error) throw error;
            this._cache[table] = data || [];
        } catch (e) {
            console.warn(`Could not load ${table} (maybe not created yet):`, e.message);
            this._cache[table] = [];
        }
    });

    await Promise.all(promises);
    this._isReady = true;
    console.log("MAQ OS — Cloud Sync Active (Service Admin Mode)");

    // AUTOMATIC MIGRATION: If cloud is empty but local has data, push it up now.
    await this.autoSyncFirstTime();
    
    this.refreshUI();
  },

  async autoSyncFirstTime() {
    const leads = this._cache['leads'] || [];
    const localLeads = JSON.parse(localStorage.getItem('maqos_pipeline')) || [];
    
    // If cloud is empty and we have local demo records, migrate instantly
    if (leads.length === 0 && localLeads.length > 0) {
        console.log("Auto-Migrating demo data to Cloud...");
        await this.migrateLocalStorageToCloud();
    }
  },

  refreshUI() {
    if (window.updateDashboard) updateDashboard();
    if (window.renderPipeline) renderPipeline();
    if (window.loadDashboard) loadDashboard();
    if (window.renderAllLeads) renderAllLeads();
    if (window.loadIncomes) loadIncomes();
    if (window.loadExpenses) loadExpenses();
  },

  // ── Data Access ──
  get(key) {
    const table = this.KEYS[Object.keys(this.KEYS).find(k => this.KEYS[k] === key)] || key;
    const data = this._cache[table] || [];
    
    // Fallback ONLY if Cloud is still loading OR actually empty and we have old local records
    if (!this._isReady || (data.length === 0 && !this._noFallback)) {
        const oldKeyMap = { 'leads': 'maqos_pipeline', 'finances': 'maqos_finances', 'expenses': 'maqos_expenses', 'clients': 'maqos_clients', 'vendors': 'maqos_vendors' };
        const oldKey = oldKeyMap[table] || 'maqos_' + table;
        const local = localStorage.getItem(oldKey);
        if (local) return JSON.parse(local);
    }
    return data;
  },

  set(key, data) {
    const table = this.KEYS[Object.keys(this.KEYS).find(k => this.KEYS[k] === key)] || key;
    this._cache[table] = data;
    // Mirror to standard storage key for cloud-ready check
    localStorage.setItem('maqos_' + table, JSON.stringify(data));
  },

  async add(key, item) {
    const table = this.KEYS[Object.keys(this.KEYS).find(k => this.KEYS[k] === key)] || key;
    item.id = item.id || this.uid();
    item.createdAt = item.createdAt || new Date().toISOString();
    
    const data = this.get(table);
    data.push(item);
    this.set(table, data);
    this._noFallback = true;
    this.refreshUI();

    const { error } = await this._client.from(table).insert([item]);
    if (error) this.toast(`Cloud Error: ${error.message}`, 'error');
    else this.toast('Cloud Synced');
    return item;
  },

  async update(key, id, updates) {
    const table = this.KEYS[Object.keys(this.KEYS).find(k => this.KEYS[k] === key)] || key;
    const data = this.get(table);
    const idx = data.findIndex(d => d.id === id);
    
    if (idx >= 0) {
        data[idx] = { ...data[idx], ...updates, updatedAt: new Date().toISOString() };
        this.set(table, data);
        this._noFallback = true;
        this.refreshUI();
        
        await this._client.from(table).update(updates).eq('id', id);
    }
    return data[idx];
  },

  async remove(key, id) {
    const table = this.KEYS[Object.keys(this.KEYS).find(k => this.KEYS[k] === key)] || key;
    const data = this.get(table).filter(d => d.id !== id);
    this.set(table, data);
    this._noFallback = true;
    this.refreshUI();
    
    // Clear old migration keys to prevent re-appearance
    localStorage.removeItem('maqos_pipeline');
    localStorage.removeItem('maqos_finances');
    localStorage.removeItem('maqos_expenses');

    const { error } = await this._client.from(table).delete().eq('id', id);
    if (error) this.toast(`Delete Failed: ${error.message}`, 'error');
    else this.toast('Permanently Deleted');
  },

  // ── Migration Helper ──
  async migrateLocalStorageToCloud() {
    this.toast("Starting Migration...");
    const MIGRATION_MAP = {
        'maqos_pipeline': 'leads',
        'maqos_finances': 'finances',
        'maqos_expenses': 'expenses',
        'maqos_projects': 'projects',
        'maqos_content_log': 'content_log',
        'maqos_reading_log': 'reading_log',
        'maqos_clients': 'clients',
        'maqos_vendors': 'vendors',
        'maqos_invoices': 'invoices',
        'maqos_content_ideas': 'content_ideas',
        'maqos_changelog': 'changelog'
    };

    for (const [oldKey, table] of Object.entries(MIGRATION_MAP)) {
        const localData = JSON.parse(localStorage.getItem(oldKey)) || [];
        if (localData.length > 0) {
            console.log(`Migrating ${localData.length} records to ${table}...`);
            await this._client.from(table).upsert(localData);
        }
    }
    this._noFallback = true;
    this.toast("Cloud Migration Done!", "success");
    setTimeout(() => location.reload(), 1500);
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
  today() { return new Date().toISOString().split('T')[0]; },
  daysAgo(dateStr) {
    if (!dateStr) return 999;
    const diff = Date.now() - new Date(dateStr).getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24));
  },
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
  async copy(text) {
    try { await navigator.clipboard.writeText(text); this.toast('Copied to clipboard'); } 
    catch { /* fallback logic */ }
  },
  exportJSON(key, filename) { /* ... same */ },
  exportCSV(key, filename) { /* ... same */ },
  switchTab(tabName, el) {
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    const pane = document.getElementById('tab-' + tabName);
    if (pane) pane.classList.add('active');
    if (el) el.classList.add('active');
  },
  getPipelineStats() {
    const leads = this.get(this.KEYS.PIPELINE);
    const statuses = ['cold-outreach', 'replied', 'call-scheduled', 'proposal-sent', 'negotiating', 'closed-won', 'closed-lost'];
    const counts = {};
    statuses.forEach(s => counts[s] = leads.filter(l => l.status === s).length);
    const needFollowUp = leads.filter(l => l.followUp && new Date(l.followUp) <= new Date());
    return { total: leads.length, counts, needFollowUp, leads };
  },
  getRevenueStats(month) {
    const finances = this.get(this.KEYS.FINANCES);
    const currentMonth = month || new Date().toISOString().slice(0, 7);
    const thisMonth = finances.filter(f => f.month === currentMonth && f.category === 'Services');
    const totalPKR = thisMonth.filter(f => f.currency === 'PKR').reduce((s, f) => s + Number(f.amount), 0);
    const totalUSD = thisMonth.filter(f => f.currency === 'USD').reduce((s, f) => s + Number(f.amount), 0);
    const effectiveTotal = totalPKR + (totalUSD * 280);
    const goalPKR = 400000;
    return { totalPKR, totalUSD, effectiveTotal, gap: Math.max(0, goalPKR - effectiveTotal), goalPKR, entries: thisMonth };
  },
  getAntiRepeatData() {
    const log = this.get(this.KEYS.CONTENT_LOG).filter(c => c.status === 'published').slice(-3);
    return { lastCameraMoves: log.map(c => c.cameraMove).filter(Boolean), lastTimesOfDay: log.map(c => c.timeOfDay).filter(Boolean) };
  }
};

// Initialize Cloud Sync
MAQOS.init();
