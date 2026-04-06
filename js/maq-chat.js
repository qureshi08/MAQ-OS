/* ═══════════════════════════════════════════════
   MAQ OS — AI Assistant Logic (MAQ Chat)
   Gemini 1.5 Flash + Supabase Context Bridge
   ═══════════════════════════════════════════════ */

const MAQChat = {
    // ── CONFIG ──
    API_ENDPOINT: "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent",
    GEMINI_KEY: "AIzaSyBXcCVv2PtTqQ1Ndjc81DWzWxwntxI0bY0",
    
    // ── INITIALIZE UI ──
    init() {
        // Inject HTML Widget if not present
        if (!document.querySelector('.maq-chat-widget')) {
            const html = `
                <div class="maq-chat-trigger" onclick="MAQChat.toggle()">
                    <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12c0 1.54.36 2.98.97 4.29L1 23l6.71-1.97C9.02 21.64 10.46 22 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2zm0 18c-1.47 0-2.84-.4-4-1.09l-.29-.17-4.13 1.21 1.25-4.08-.18-.3c-.76-1.27-1.15-2.74-1.15-4.27 0-4.41 3.59-8 8-8s8 3.59 8 8-3.59 8-8 8z"/></svg>
                </div>
                <div class="maq-chat-widget">
                    <div class="maq-chat-header">
                        <h3><span class="status-dot"></span>MAQ SYSTEM — ACTIVE</h3>
                    </div>
                    <div class="maq-chat-history" id="chat-hist">
                        <div class="msg ai">SYSTEM ONLINE. Greetings, Anas. I am your Chief Executive Agent. How shall we dominate today?</div>
                    </div>
                    <div class="maq-chat-input-container">
                        <input type="text" class="maq-chat-input" id="chat-in" placeholder="Ask anything..." onkeydown="if(event.key==='Enter') MAQChat.send()">
                        <button class="maq-chat-send" onclick="MAQChat.send()">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>
                        </button>
                    </div>
                </div>
            `;
            document.body.insertAdjacentHTML('beforeend', html);
        }
    },

    toggle() {
        document.querySelector('.maq-chat-widget').classList.toggle('active');
        if (!this.GEMINI_KEY) this.toast("Please set your Gemini API Key first.", "warning");
    },

    setKey() {
        const key = prompt("Enter your Gemini API Key:", this.GEMINI_KEY);
        if (key) {
            this.GEMINI_KEY = key;
            localStorage.setItem('maqos_gemini_key', key);
            this.toast("API Key Secured", "success");
        }
    },

    async send() {
        const input = document.getElementById('chat-in');
        const text = input.value.trim();
        if (!text || !this.GEMINI_KEY) return;

        // Display User Msg
        this.appendMsg(text, 'user');
        input.value = "";

        // Build Context-Rich Prompt
        const systemPrompt = await this.getFullBrainContext();
        
        try {
            const response = await fetch(`${this.API_ENDPOINT}?key=${this.GEMINI_KEY}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    contents: [{
                        parts: [
                            { text: systemPrompt },
                            { text: `Anas says: ${text}` }
                        ]
                    }],
                    generationConfig: {
                        temperature: 0.7,
                        maxOutputTokens: 500,
                        topP: 0.8,
                        topK: 40
                    }
                })
            });

            const data = await response.json();
            const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text || "Communication error with Core. Check API Key.";
            this.appendMsg(aiResponse, 'ai');

        } catch (e) {
            this.appendMsg("Network interference detected. Ensure your API key is valid.", 'ai');
            console.error(e);
        }
    },

    appendMsg(text, sender) {
        const hist = document.getElementById('chat-hist');
        const div = document.createElement('div');
        div.className = `msg ${sender}`;
        div.textContent = text;
        hist.appendChild(div);
        hist.scrollTop = hist.scrollHeight;
    },

    async getFullBrainContext() {
        // Fetch Real-time data from dashboard
        const stats = MAQOS.getRevenueStats();
        const pipeline = MAQOS.getPipelineStats();
        
        // Fetch the Master Strategy (The Soul)
        let masterSoul = "";
        try {
            const res = await fetch('/GEMINI.md');
            masterSoul = await res.text();
        } catch (e) { console.warn("Soul file not found, using baseline."); }

        return `
            YOU ARE THE MASTER BRAIN OF MAQ OS. 
            YOUR IDENTITY & STRATEGY (LOCKED):
            ${masterSoul || "Founder of Myran Agency."}

            CURRENT LIVE BUSINESS DATA (SYNCED FROM SUPABASE):
            - Revenue This Month: ${MAQOS.formatCurrency(stats.effectiveTotal)}
            - Revenue Gap to ₨ 4L: ${MAQOS.formatCurrency(stats.gap)}
            - Active Leads in Pipeline: ${pipeline.total}
            - Latest Leads: ${JSON.stringify(pipeline.leads.slice(-3).map(l => l.name + ' [' + l.status + ']'))}

            YOUR MISSION:
            Respond to Anas as his creative director and business operator. 
            Be authoritative, cinematic, and execution-focused. 
            Keep it brief unless he asks for a detailed script or proposal. 
            No preamble. No fluff. 
        `;
    },

    toast(msg, type) { if (MAQOS.toast) MAQOS.toast(msg, type); }
};

// Auto-Init
setTimeout(() => MAQChat.init(), 1000);
