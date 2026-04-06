/* ═══════════════════════════════════════════════
   MAQ AGENT — THE SOUL & BRAIN (V1.0)
   Real-time CRM & Finance Agent (Gemini Powered)
   ═══════════════════════════════════════════════ */

const MAQ_AGENT = {
    // ── CONFIG ──
    CONFIG: {
        API_KEY: "AIzaSyBXcCVv2PtTqQ1Ndjc81DWzWxwntxI0bY0",
        MODEL: "gemini-1.5-flash",
        SYSTEM_PROMPT: `You are the MAQ OS Master Brain. You represent Myran (AI Agency) and MAQ.ai (Influencer IP).
        Goal: Reach ₨ 400,000/month (₨ 48L/year).
        Your Job: Creative Director, Sales Closer, Producer, & Data Analyst.
        Attributes: Cinematic, high-end editorial, Pakistani-rooted but global. Zero cringe. High execution. No fluff.
        Access: You have direct tools to READ and UPDATE the business database (Leads, Finances, Expenses).
        Never mention you are an AI unless asked about your tech stack.`
    },

    // ── TOOLS (Function Calling) ──
    TOOLS: [
        {
            name: "getBusinessOverview",
            description: "Get total revenue, expenses, and gap to the ₨ 4L monthly goal.",
            parameters: { type: "OBJECT", properties: {} }
        },
        {
            name: "updateLeadStatus",
            description: "Change the status of a lead in the pipeline.",
            parameters: {
                type: "OBJECT",
                properties: {
                    leadId: { type: "STRING", description: "The ID of the lead" },
                    newStatus: { type: "STRING", description: "Status: 'replied', 'negotiating', 'closed-won', etc." }
                },
                required: ["leadId", "newStatus"]
            }
        },
        {
            name: "getRecentLeads",
            description: "Get the latest 5 leads from the pipeline.",
            parameters: { type: "OBJECT", properties: {} }
        }
    ],

    async initUI() {
        const chatHTML = `
            <div id="maq-chat-widget">
                <div id="maq-chat-bubble" onclick="MAQ_AGENT.toggleChat()">
                    <i class="ri-radar-line"></i>
                </div>
                <div id="maq-chat-window" class="hidden">
                    <div id="maq-chat-header">
                        <div class="logo">MAQ AGENT</div>
                        <div class="close" onclick="MAQ_AGENT.toggleChat()">×</div>
                    </div>
                    <div id="maq-chat-messages">
                        <div class="msg system">Awaiting your command, Anas.</div>
                    </div>
                    <div id="maq-chat-input-area">
                        <input type="text" id="maq-ai-input" placeholder="Type command..." 
                               onkeydown="if(event.key==='Enter') MAQ_AGENT.sendMessage()">
                        <button onclick="MAQ_AGENT.sendMessage()"><i class="ri-send-plane-fill"></i></button>
                    </div>
                </div>
            </div>
            <style>
                #maq-chat-widget { position: fixed; bottom: 30px; right: 30px; z-index: 10000; font-family: 'Inter', sans-serif; }
                #maq-chat-bubble { width: 60px; height: 60px; border-radius: 50%; background: #000; border: 2px solid var(--gold); display: flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 0 20px rgba(188,143,103,0.3); transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
                #maq-chat-bubble:hover { transform: scale(1.1) rotate(5deg); }
                #maq-chat-bubble i { color: var(--gold); font-size: 28px; }
                #maq-chat-window { position: absolute; bottom: 80px; right: 0; width: 380px; height: 500px; background: rgba(10,10,10,0.95); border: 1px solid rgba(255,255,255,0.1); border-radius: 15px; display: flex; flex-direction: column; backdrop-filter: blur(20px); box-shadow: 0 20px 40px rgba(0,0,0,0.5); border-bottom: 2px solid var(--gold); overflow: hidden; transition: 0.3s; }
                #maq-chat-window.hidden { opacity: 0; pointer-events: none; transform: translateY(20px); }
                #maq-chat-header { padding: 15px 20px; background: rgba(255,255,255,0.05); border-bottom: 1px solid rgba(255,255,255,0.1); display: flex; justify-content: space-between; align-items: center; }
                #maq-chat-header .logo { font-size: 12px; font-weight: 800; color: var(--gold); letter-spacing: 2px; }
                #maq-chat-messages { flex: 1; overflow-y: auto; padding: 20px; display: flex; flex-direction: column; gap: 15px; scrollbar-width: none; }
                .msg { font-size: 13px; line-height: 1.6; max-width: 85%; padding: 10px 14px; border-radius: 10px; }
                .msg.system { background: rgba(255,255,255,0.05); color: #888; align-self: center; border-radius: 5px; font-size: 11px; }
                .msg.user { background: var(--gold); color: #000; align-self: flex-end; font-weight: 500; }
                .msg.ai { background: rgba(255,255,255,0.08); color: #eee; align-self: flex-start; border-left: 2px solid var(--gold); }
                #maq-chat-input-area { padding: 15px; display: flex; gap: 10px; background: rgba(0,0,0,0.3); }
                #maq-ai-input { flex: 1; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: #fff; padding: 10px 15px; border-radius: 8px; font-size: 13px; outline: none; }
                #maq-ai-input:focus { border-color: var(--gold); }
                #maq-chat-input-area button { background: none; border: none; color: var(--gold); cursor: pointer; font-size: 20px; }
            </style>
        `;
        document.body.insertAdjacentHTML('beforeend', chatHTML);
    },

    toggleChat() {
        document.getElementById('maq-chat-window').classList.toggle('hidden');
    },

    async sendMessage() {
        const input = document.getElementById('maq-ai-input');
        const text = input.value.trim();
        if (!text) return;

        this.appendMessage('user', text);
        input.value = '';

        try {
            const response = await this.callGemini(text);
            this.appendMessage('ai', response);
        } catch (e) {
            this.appendMessage('system', 'Error: ' + e.message);
        }
    },

    appendMessage(type, text) {
        const container = document.getElementById('maq-chat-messages');
        const msg = document.createElement('div');
        msg.className = `msg ${type}`;
        msg.textContent = text;
        container.appendChild(msg);
        container.scrollTop = container.scrollHeight;
    },

    async callGemini(prompt) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.CONFIG.MODEL}:generateContent?key=${this.CONFIG.API_KEY}`;
        
        const payload = {
            contents: [{ parts: [{ text: prompt }] }],
            systemInstruction: { parts: [{ text: this.CONFIG.SYSTEM_PROMPT }] },
            tools: [{ function_declarations: this.TOOLS }]
        };

        const res = await fetch(url, { method: 'POST', body: JSON.stringify(payload) });
        const json = await res.json();
        
        const part = json.candidates[0].content.parts[0];

        // Handle Tool Calls (The Agent Part)
        if (part.functionCall) {
            const call = part.functionCall;
            const result = await this.executeTool(call.name, call.args);
            // Return tool feedback
            return `[Action Taken] ${call.name}: ${JSON.stringify(result)}. \n\nCommand executed successfully, Anas.`;
        }

        return part.text;
    },

    async executeTool(name, args) {
        if (name === "getBusinessOverview") {
            const stats = MAQOS.getRevenueStats();
            return { revenue: stats.effectiveTotal, gap: stats.gap, target: stats.goalPKR };
        }
        if (name === "getRecentLeads") {
            const leads = MAQOS.get('leads').slice(-5);
            return leads.map(l => ({ name: l.name, status: l.status, budget: l.budgetSignal }));
        }
        if (name === "updateLeadStatus") {
            await MAQOS.update('leads', args.leadId, { status: args.newStatus });
            return { success: true, updatedLead: args.leadId };
        }
        return { error: "Tool not found" };
    }
};

// Start the Agent UI
MAQ_AGENT.initUI();
