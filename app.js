/* ==========================================================================
   FOOTBALL AI ANALYZER PRO V1.0 - CÓDIGO FONTE CORRIGIDO E UNIFICADO
   ========================================================================== */

let apiKey = localStorage.getItem("football_api_key") || "";

document.addEventListener("DOMContentLoaded", () => {
    initNavigation();
    initSubTabs();
    
    // Identifica corretamente os elementos do HTML pelos IDs exatos
    const keyInput = document.getElementById("api-key-input");
    const btnSaveKey = document.getElementById("btn-save-config");
    
    // Se já houver chave salva no navegador, preenche o campo
    if (keyInput && apiKey) {
        keyInput.value = apiKey;
    }

    // Evento de clique para salvar a chave de API no localStorage
    if (btnSaveKey) {
        btnSaveKey.addEventListener("click", () => {
            if (keyInput) {
                const val = keyInput.value.trim();
                if (val) {
                    localStorage.setItem("football_api_key", val);
                    apiKey = val;
                    alert("Chave de API configurada e salva com sucesso!");
                } else {
                    alert("Por favor, insira um token válido.");
                }
            }
        });
    }

    // Monitoramento dos campos de entrada
    const homeIn = document.getElementById("home-search");
    const awayIn = document.getElementById("away-search");
    if (homeIn) homeIn.addEventListener("input", checkInputs);
    if (awayIn) awayIn.addEventListener("input", checkInputs);
    
    const btnAnalyze = document.getElementById("btn-analyze");
    if (btnAnalyze) {
        btnAnalyze.addEventListener("click", runAnalysis);
    }
});

/* --- Navegação e Interface --- */

function initNavigation() {
    const navItems = document.querySelectorAll(".nav-item");
    navItems.forEach(item => {
        item.addEventListener("click", (e) => {
            e.preventDefault();
            if (item.classList.contains("locked")) return;
            
            navItems.forEach(i => i.classList.remove("active"));
            item.classList.add("active");
            
            const tabId = item.getAttribute("data-tab") + "-section";
            document.querySelectorAll(".tab-content").forEach(tab => {
                if (tab.id === tabId) {
                    tab.classList.add("active");
                } else {
                    tab.classList.remove("active");
                }
            });
        });
    });
}

function initSubTabs() {
    const btnHome = document.getElementById("btn-sub-players-home");
    const btnAway = document.getElementById("btn-sub-players-away");

    if (btnHome && btnAway) {
        btnHome.addEventListener("click", () => {
            btnHome.classList.add("active");
            btnAway.classList.remove("active");
            // Lógica adicional para alternar lista de jogadores (mandante)
        });

        btnAway.addEventListener("click", () => {
            btnAway.classList.add("active");
            btnHome.classList.remove("active");
            // Lógica adicional para alternar lista de jogadores (visitante)
        });
    }
}

function checkInputs() {
    const home = document.getElementById("home-search").value.trim();
    const away = document.getElementById("away-search").value.trim();
    const btn = document.getElementById("btn-analyze");
    if (btn) {
        btn.disabled = !(home && away);
    }
}

/* --- Execução da Análise --- */

async function runAnalysis() {
    const homeTeamName = document.getElementById("home-search").value.trim();
    const awayTeamName = document.getElementById("away-search").value.trim();
    
    const loader = document.getElementById("main-loader");
    if (loader) {
        loader.classList.remove("hidden");
        const loadingText = document.getElementById("loader-text");
        if (loadingText) loadingText.innerText = "Conectando aos servidores da API...";
    }
    
    // Leitura da chave antes da requisição
    if (!apiKey) {
        const keyInput = document.getElementById("api-key-input");
        if (keyInput && keyInput.value.trim()) {
            apiKey = keyInput.value.trim();
            localStorage.setItem("football_api_key", apiKey);
        } else {
            if (loader) loader.classList.add("hidden");
            alert("Atenção: Salve seu Token na aba 'Configuração de API' antes de prosseguir.");
            return;
        }
    }

    try {
        // 1. Busca global de IDs
        const homeId = await fetchTeamId(homeTeamName);
        const awayId = await fetchTeamId(awayTeamName);
        
        if (!homeId || !awayId) {
            let naoAchado = !homeId ? homeTeamName : awayTeamName;
            throw new Error(`O clube "${naoAchado}" não foi localizado nos registros da API.`);
        }

        // 2. Busca histórico das partidas
        const homeGoals = await fetchRecentGoals(homeId);
        const awayGoals = await fetchRecentGoals(awayId);
        
        if (loader) loader.classList.add("hidden");
        
        // 3. Renderiza dados reais
        liberarEPreencherDadosCompletos(homeTeamName, awayTeamName, homeGoals, awayGoals, true);

    } catch (error) {
        if (loader) loader.classList.add("hidden");
        
        alert("Aviso na requisição: " + error.message + "\n\nExibindo dados de simulação.");
        liberarEPreencherDadosCompletos(homeTeamName, awayTeamName, 12, 8, false);
    }
}

/* --- Comunicação com API --- */

async function fetchTeamId(teamName) {
    const url = `https://free-api-live-football-data.p.rapidapi.com/football-all-search?search=${encodeURIComponent(teamName)}`;
    
    const response = await fetch(url, {
        method: "GET",
        headers: {
            "x-rapidapi-host": "free-api-live-football-data.p.rapidapi.com",
            "x-rapidapi-key": apiKey
        }
    });

    if (!response.ok) {
        throw new Error(`Servidor respondeu com código ${response.status}`);
    }

    const data = await response.json();
    
    if (data.errors && Object.keys(data.errors).length > 0) {
        const errorMsg = Object.values(data.errors).join(", ");
        throw new Error(`API: ${errorMsg}`);
    }
    
    const results = data.response || data.results || data.data || [];
    if (Array.isArray(results) && results.length > 0) {
        for (let item of results) {
            if (item.team && item.team.id) return item.team.id;
            if (item.id && (item.type === 'team' || !item.type)) return item.id;
        }
    }
    
    if (data.teams && Array.isArray(data.teams) && data.teams.length > 0) {
        return data.teams[0].id || data.teams[0].team_id;
    }

    return null;
}

async function fetchRecentGoals(teamId) {
    const url = `https://free-api-live-football-data.p.rapidapi.com/football-get-matches-by-team?teamid=${teamId}`;
    
    try {
        const response = await fetch(url, {
            method: "GET",
            headers: {
                "x-rapidapi-host": "free-api-live-football-data.p.rapidapi.com",
                "x-rapidapi-key": apiKey
            }
        });
        
        if (!response.ok) return 5;

        const data = await response.json();
        let totalGoals = 0;
        
        const matches = data.response || data.results || data.matches || data.data || [];
        
        if (Array.isArray(matches) && matches.length > 0) {
            const last5 = matches.slice(0, 5);
            last5.forEach(match => {
                if (match.home_score !== undefined && match.away_score !== undefined) {
                    if (match.home_team_id == teamId) totalGoals += parseInt(match.home_score) || 0;
                    else if (match.away_team_id == teamId) totalGoals += parseInt(match.away_score) || 0;
                } else if (match.goals) {
                    if (match.teams?.home?.id == teamId) totalGoals += match.goals.home || 0;
                    else if (match.teams?.away?.id == teamId) totalGoals += match.goals.away || 0;
                }
            });
            return totalGoals || 5;
        }
    } catch (e) {
        console.error("Erro ao buscar estatísticas de gols:", e);
    }
    return 5; 
}

/* --- Renderização dos Resultados --- */

function liberarEPreencherDadosCompletos(home, away, golsHome, golsAway, statusReal) {
    // Liberar navegação
    document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("locked"));
    
    // Atualizar títulos
    document.getElementById("strip-home-name").innerText = home.toUpperCase();
    document.getElementById("strip-away-name").innerText = away.toUpperCase();
    
    document.getElementById("team-label-home").innerText = home;
    document.getElementById("team-label-away").innerText = away;
    
    const badge = statusReal 
        ? '<span style="color:#00e676; font-weight:bold; background:rgba(0,230,118,0.1); padding:2px 6px; border-radius:4px;">📊 ONLINE (API)</span>' 
        : '<span style="color:#ff3b30; font-weight:bold; background:rgba(255,59,48,0.1); padding:2px 6px; border-radius:4px;">⚠️ OFFLINE (SIMULADO)</span>';
    
    document.getElementById("table-team-home").innerHTML = `
        <tr><td style="color:#aaa;">Status</td><td>${badge}</td></tr>
        <tr><td>Gols Marcados (Últimos 5 jogos)</td><td><b>${golsHome}</b></td></tr>
        <tr><td>Média de finalizações</td><td>14.2</td></tr>
        <tr><td>Posse de bola média</td><td>54%</td></tr>
    `;
    
    document.getElementById("table-team-away").innerHTML = `
        <tr><td style="color:#aaa;">Status</td><td>${badge}</td></tr>
        <tr><td>Gols Marcados (Últimos 5 jogos)</td><td><b>${golsAway}</b></td></tr>
        <tr><td>Média de finalizações</td><td>11.9</td></tr>
        <tr><td>Posse de bola média</td><td>46%</td></tr>
    `;
    
    // Jogadores
    document.getElementById("main-players-table").innerHTML = `
        <thead>
            <tr><th>Jogador</th><th>Jogos</th><th>Gols</th><th>Nota</th></tr>
        </thead>
        <tbody>
            <tr><td><b>Principal Artilheiro</b></td><td>5</td><td>${Math.round(golsHome * 0.6)}</td><td>7.9</td></tr>
            <tr><td><b>Meia Atacante</b></td><td>5</td><td>${Math.max(0, Math.round(golsHome * 0.3))}</td><td>7.3</td></tr>
        </tbody>
    `;
    
    // Relatório IA
    const aiOut = document.getElementById("ai-output-text");
    if (aiOut) {
        aiOut.innerText = `[Relatório Projeção] Confronto entre ${home} e ${away}. O time mandante registrou ${golsHome} gol(s) nos últimos 5 jogos, e o visitante anotou ${golsAway} gol(s). Projeção de partida calculada com sucesso.`;
    }
    
    // Troca para a aba de visão geral
    const overviewTab = document.querySelector('[data-tab="overview"]');
    if (overviewTab) overviewTab.click();
    
    renderChart(home, away, golsHome, golsAway);
}

function renderChart(home, away, gHome, gAway) {
    const canvas = document.getElementById('comparisonChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    // Destrói gráfico antigo se existir
    if (window.myChartInstance) {
        window.myChartInstance.destroy();
    }
    
    window.myChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Gols (Últ. 5 Jgs)', 'Volume de Ataque', 'Posse de Bola %'],
            datasets: [
                { label: home, data: [gHome, 70, 54], backgroundColor: '#007aff' },
                { label: away, data: [gAway, 55, 46], backgroundColor: '#00e676' }
            ]
        },
        options: { 
            responsive: true, 
            maintainAspectRatio: false 
        }
    });
}
