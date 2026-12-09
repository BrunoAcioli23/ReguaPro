let db;
let todasBarbearias = [];
let barbeariaSelecionada = null;
let diaSelecionado = null;
let horarioSelecionado = null;
let currentSearchFilter = 'nome';
let meusAgendamentos = [
    { id: 1, barbearia: 'Navalha Ouro Salto', data: '12 Abr 2026', hora: '10:00', status: 'futuro', servico: '(AVULSO) Degrade', logoUrl: '../Assets/LogoReguaPro.png' },
    { id: 2, barbearia: 'Beto Barbershop', data: '05 Abr 2026', hora: '15:30', status: 'passado', servico: 'Corte + Barba', logoUrl: '' },
    { id: 3, barbearia: 'Navalha Ouro Salto', data: '22 Mar 2026', hora: '09:00', status: 'passado', servico: 'Degrade', logoUrl: '../Assets/LogoReguaPro.png' }
];
let filtroAgendamentos = 'todos';

document.addEventListener('DOMContentLoaded', async () => {
    configurarDataTopo();
    
    if (typeof firebase !== 'undefined' && firebase.apps.length > 0) {
        db = firebase.firestore();
        await carregarBarbearias();
    } else {
        document.getElementById('barbeariasList').innerHTML = '<p>Erro de conexão com o servidor.</p>';
    }
});

function configurarDataTopo() {
    const options = { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' };
    let dataString = new Date().toLocaleDateString('pt-BR', options);
    dataString = dataString.charAt(0).toUpperCase() + dataString.slice(1);
    
    const dataDisplay1 = document.getElementById('currentDate');
    const dataDisplaySearch = document.getElementById('currentDateSearch');
    
    if (dataDisplay1) dataDisplay1.textContent = dataString;
    if (dataDisplaySearch) dataDisplaySearch.textContent = dataString;
}

async function carregarBarbearias() {
    const listContainer = document.getElementById('barbeariasList');
    listContainer.innerHTML = '<p style="text-align:center;">Buscando...</p>';
    
    try {
        const snapshot = await db.collection('barbearias').where('ativo', '==', true).get();
        todasBarbearias = [];
        
        snapshot.forEach(doc => {
            todasBarbearias.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        renderizarBarbearias(todasBarbearias);
    } catch(error) {
        console.error("Erro ao buscar barbearias:", error);
        listContainer.innerHTML = '<p style="color:red; text-align:center;">Erro ao carregar.</p>';
    }
}

function renderizarBarbearias(barbearias) {
    const listContainer = document.getElementById('barbeariasList');
    listContainer.innerHTML = '';
    
    if (barbearias.length === 0) {
        listContainer.innerHTML = '<p style="text-align:center; font-size:13px; color:#888;">Nenhuma encontrada.</p>';
        return;
    }
    
    barbearias.forEach(barb => {
        const initials = barb.nome ? barb.nome.substring(0, 2).toUpperCase() : 'BB';
        const card = document.createElement('div');
        card.className = 'recent-item';
        card.onclick = () => abrirModalAgendamento(barb);
        
        let logoHtml = barb.logoUrl ? '<img src="' + barb.logoUrl + '">' : initials;
        
        card.innerHTML = `
            <div class="recent-avatar">
                <div class="recent-avatar-inner">
                    ${logoHtml}
                </div>
                <div class="rating-badge">
                    <svg width="10" height="10" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                    5.0
                </div>
            </div>
            <p class="recent-name">${barb.nome}</p>
        `;
        listContainer.appendChild(card);
    });
}

function filtrarBarbearias() {
    const termo = document.getElementById('searchInput').value.toLowerCase();
    const filtradas = todasBarbearias.filter(b => b.nome.toLowerCase().includes(termo));
    renderizarBarbearias(filtradas);
}

// ======= LÓGICA DE ABAS E PESQUISA ========

function switchTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    document.querySelectorAll('.bottom-nav .nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    if(document.getElementById('tab-' + tabName)) {
        document.getElementById('tab-' + tabName).classList.add('active');
    }
    if(document.getElementById('nav-' + tabName)) {
        document.getElementById('nav-' + tabName).classList.add('active');
    }
    
    if (tabName === 'buscar') {
        document.getElementById('searchInputPage').focus();
        realizarBusca();
    }
}

function setFilter(filterType) {
    currentSearchFilter = filterType;
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    
    if (filterType === 'nome') {
        document.getElementById('btnFilterNome').classList.add('active');
    } else if (filterType === 'cidade') {
        document.getElementById('btnFilterCidade').classList.add('active');
    }
    
    document.getElementById('searchInputPage').placeholder = 'Pesquise por ' + filterType;
    realizarBusca();
}

function realizarBusca() {
    const termo = document.getElementById('searchInputPage').value.toLowerCase().trim();
    const resultsContainer = document.getElementById('searchResultsContainer');
    const resultsList = document.getElementById('searchResultsList');
    
    if (termo.length === 0) {
        resultsContainer.style.display = 'block';
        resultsList.style.display = 'none';
        return;
    }
    
    resultsContainer.style.display = 'none';
    resultsList.style.display = 'block';
    
    const filtradas = todasBarbearias.filter(b => {
        if(currentSearchFilter === 'nome') {
            return b.nome && b.nome.toLowerCase().includes(termo);
        } else if(currentSearchFilter === 'cidade') {
            return b.cidade && b.cidade.toLowerCase().includes(termo);
        }
        return false;
    });
    
    renderizarListaBusca(filtradas);
}

function renderizarListaBusca(barbearias) {
    const listContainer = document.getElementById('searchResultsList');
    listContainer.innerHTML = '';
    
    if (barbearias.length === 0) {
        listContainer.innerHTML = '<p style="text-align:center; color:#888; margin-top:20px;">Nenhuma barbearia encontrada com esse termo.</p>';
        return;
    }
    
    barbearias.forEach(barb => {
        const initials = barb.nome ? barb.nome.substring(0, 2).toUpperCase() : 'BB';
        const card = document.createElement('div');
        card.className = 'search-result-item';
        card.onclick = () => abrirModalAgendamento(barb);
        
        let logoHtml = barb.logoUrl ? '<img src="' + barb.logoUrl + '">' : initials;
        let cidadeText = barb.cidade ? barb.cidade + (barb.estado ? '/' + barb.estado : '') : 'Localização não informada';
        let endText = barb.endereco ? barb.endereco : 'Clique para ver as opções';
        
        card.innerHTML = `
            <div class="search-result-card">
                <div class="search-result-avatar">
                    ${logoHtml}
                    <div class="search-result-badge">
                        <svg width="10" height="10" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                        5.0
                    </div>
                </div>
                <div class="search-result-info">
                    <h4>${barb.nome}</h4>
                    <h5>${cidadeText}</h5>
                    <p>${endText}</p>
                </div>
            </div>
        `;
        listContainer.appendChild(card);
    });
}

// ======= LÓGICA DO MODAL ========

function abrirModalAgendamento(barbearia) {
    barbeariaSelecionada = barbearia;
    document.getElementById('modalBarbeariaName').textContent = barbearia.nome;
    
    gerarDiasDaSemana();
    selecionarDia(0);
    
    document.getElementById('btnConfirmar').classList.remove('visible');
    horarioSelecionado = null;
    
    document.getElementById('agendamentoModal').classList.add('active');
}

function fecharModal() {
    document.getElementById('agendamentoModal').classList.remove('active');
    barbeariaSelecionada = null;
}

function gerarDiasDaSemana() {
    const diasContainer = document.getElementById('diasContainer');
    diasContainer.innerHTML = '';
    const nomesDias = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB'];
    
    for (let i = 0; i < 7; i++) {
        let date = new Date();
        date.setDate(date.getDate() + i);
        let diaNum = date.getDate();
        let diaSemana = nomesDias[date.getDay()];
        
        const card = document.createElement('div');
        card.className = "dia-card";
        card.id = "dia-card-" + i;
        card.onclick = () => selecionarDia(i);
        
        let textoDia = i === 0 ? 'HOJE' : diaSemana;
        
        card.innerHTML = `
            <div class="dia-semana">${textoDia}</div>
            <div class="dia-numero">${diaNum}</div>
        `;
        diasContainer.appendChild(card);
    }
}

function selecionarDia(index) {
    for(let i=0; i<7; i++) {
        let el = document.getElementById("dia-card-" + i);
        if(el) el.classList.remove('active');
    }
    let current = document.getElementById("dia-card-" + index);
    if(current) current.classList.add('active');
    
    diaSelecionado = index;
    horarioSelecionado = null;
    document.getElementById('btnConfirmar').classList.remove('visible');
    
    gerarHorariosDisponiveis();
}

function gerarHorariosDisponiveis() {
    const horariosContainer = document.getElementById('horariosContainer');
    horariosContainer.innerHTML = '';
    
    const horariosMock = [
        "09:00", "09:30", "10:00", "10:30", 
        "11:00", "11:30", "13:00", "13:30",
        "14:00", "14:30", "15:00", "15:30",
        "16:00", "16:30", "17:00", "17:30",
        "18:00", "18:30", "19:00"
    ];
    
    horariosMock.forEach(hora => {
        const btn = document.createElement('button');
        btn.className = 'horario-btn';
        btn.textContent = hora;
        btn.onclick = () => selecionarHorario(btn, hora);
        horariosContainer.appendChild(btn);
    });
}

function selecionarHorario(elemento, hora) {
    const botoes = document.querySelectorAll('.horario-btn');
    botoes.forEach(b => b.classList.remove('selected'));
    
    elemento.classList.add('selected');
    horarioSelecionado = hora;
    
    const btnConfirm = document.getElementById('btnConfirmar');
    btnConfirm.classList.add('visible');
    btnConfirm.textContent = "Agendar às " + hora;
}

function confirmarAgendamento() {
    if(!barbeariaSelecionada || !horarioSelecionado) return;
    alert("Agendamento realizado na barbearia " + barbeariaSelecionada.nome + " às " + horarioSelecionado + "!");
    fecharModal();
}

// ======= LÓGICA DE AGENDAMENTOS ========
function filtrarAgendamentos(tipo) {
    filtroAgendamentos = tipo;
    
    document.querySelectorAll('#tab-agendamentos .filter-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById('btnFilter' + tipo.charAt(0).toUpperCase() + tipo.slice(1) + 'Ag').classList.add('active');
    
    renderizarAgendamentos();
}

function renderizarAgendamentos() {
    const listContainer = document.getElementById('agendamentosList');
    if(!listContainer) return;
    
    listContainer.innerHTML = '';
    
    const filtrados = meusAgendamentos.filter(ag => {
        if(filtroAgendamentos === 'todos') return true;
        return ag.status === filtroAgendamentos;
    });
    
    if (filtrados.length === 0) {
        listContainer.innerHTML = '<div class="empty-state" style="margin-top:40px;"><p>Nenhum agendamento encontrado.</p></div>';
        return;
    }
    
    filtrados.forEach(ag => {
        const initials = ag.barbearia.substring(0, 2).toUpperCase();
        let logoHtml = ag.logoUrl ? '<img src="' + ag.logoUrl + '">' : initials;
        
        let badgeClass = ag.status === 'futuro' ? 'futuro' : 'passado';
        let badgeText = ag.status === 'futuro' ? 'Confirmado' : 'Finalizado';
        
        const card = document.createElement('div');
        card.className = 'agendamento-card';
        card.innerHTML = `
            <div class="agendamento-header">
                <span class="status-badge \">\</span>
                <span style="font-size: 13px; color: var(--text-secondary);">Id: #\</span>
            </div>
            <div class="agendamento-body">
                <div class="ag-logo">\</div>
                <div class="ag-info" style="flex:1;">
                    <h4>\</h4>
                    <p>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                        \ às \
                    </p>
                    <p>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                        \
                    </p>
                </div>
            </div>
        `;
        listContainer.appendChild(card);
    });
}

// Chamar renderização ao iniciar
document.addEventListener('DOMContentLoaded', () => {
    // delay pra esperar renderizar os arrays depois
    setTimeout(renderizarAgendamentos, 500);
});


