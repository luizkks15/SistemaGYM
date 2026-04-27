// ===== DATA LAYER (troque estas funções por fetch() para integrar com backend) =====
const DB = {
  load() { return JSON.parse(localStorage.getItem('fitpro_alunos') || '[]'); },
  save(data) { localStorage.setItem('fitpro_alunos', JSON.stringify(data)); },
  nextId() {
    const d = this.load();
    return d.length ? Math.max(...d.map(x => x.id)) + 1 : 1;
  }
};
 
// ===== AUTH =====
const USERS = [
  { user: 'admin', pass: 'admin123', role: 'Administrador' },
  { user: 'recepcao', pass: '1234', role: 'Recepcionista' }
];
 
function doLogin() {
  const u = document.getElementById('login-user').value.trim();
  const p = document.getElementById('login-pass').value;
  const found = USERS.find(x => x.user === u && x.pass === p);
  if (found) {
    sessionStorage.setItem('fitpro_user', JSON.stringify(found));
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app').style.display = 'flex';
    document.getElementById('header-username').textContent = found.role;
    document.getElementById('header-avatar').textContent = found.user[0].toUpperCase();
    renderTable(); updateStats();
  } else {
    document.getElementById('login-error').style.display = 'block';
  }
}
 
document.getElementById('login-pass').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
 
function doLogout() {
  sessionStorage.removeItem('fitpro_user');
  document.getElementById('app').style.display = 'none';
  document.getElementById('login-screen').style.display = 'flex';
  document.getElementById('login-pass').value = '';
  document.getElementById('login-error').style.display = 'none';
}
 
// Check session on load
window.addEventListener('DOMContentLoaded', () => {
  seedData();
  const s = sessionStorage.getItem('fitpro_user');
  if (s) {
    const u = JSON.parse(s);
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app').style.display = 'flex';
    document.getElementById('header-username').textContent = u.role;
    document.getElementById('header-avatar').textContent = u.user[0].toUpperCase();
    renderTable(); updateStats();
  }
});
 

function seedData() {
  if (DB.load().length > 0) return;
  const names = ['Carlos Mendes','Ana Ferreira','Lucas Costa','Maria Oliveira','Pedro Alves','Juliana Santos','Rafael Lima','Fernanda Rocha','Thiago Nunes','Camila Souza','Bruno Torres','Isabela Dias','Gabriel Moreira','Larissa Carvalho','Matheus Barbosa'];
  const plans = ['Básico','Intermediário','Premium','Semestral','Anual'];
  const statuses = ['Ativo','Ativo','Ativo','Inativo','Pendente'];
  const goals = ['Emagrecimento','Hipertrofia','Condicionamento','Reabilitação','Qualidade de Vida'];
  const data = names.map((n, i) => ({
    id: i + 1,
    name: n,
    cpf: `${String(Math.random()*900+100|0)}.${String(Math.random()*900+100|0)}.${String(Math.random()*900+100|0)}-${String(Math.random()*90+10|0)}`,
    email: n.split(' ')[0].toLowerCase() + '@email.com',
    phone: `(85) 9${String(Math.random()*9000+1000|0)}-${String(Math.random()*9000+1000|0)}`,
    plan: plans[i % plans.length],
    status: statuses[i % statuses.length],
    birth: `${1980 + (i%30)}-${String((i%12)+1).padStart(2,'0')}-${String((i%28)+1).padStart(2,'0')}`,
    goal: goals[i % goals.length],
    obs: '',
    joined: `2024-${String((i%12)+1).padStart(2,'0')}-${String((i%28)+1).padStart(2,'0')}`
  }));
  DB.save(data);
}
 
// ===== STATE =====
let currentPage = 1;
let sortField = 'id';
let sortDir = 1;
let deleteTarget = null;
 
// ===== PREÇO E TIPO DE PLANOS =====
const planPrices = { 'Básico': 80, 'Intermediário': 120, 'Premium': 180, 'Semestral': 400/6, 'Anual': 700/12 };
 
// ===== STATS =====
function updateStats() {
  const d = DB.load();
  document.getElementById('stat-total').textContent = d.length;
  document.getElementById('stat-active').textContent = d.filter(x => x.status === 'Ativo').length;
  document.getElementById('stat-inactive').textContent = d.filter(x => x.status === 'Inativo').length;
  const rev = d.filter(x => x.status === 'Ativo').reduce((s, x) => s + (planPrices[x.plan] || 0), 0);
  document.getElementById('stat-revenue').textContent = rev.toLocaleString('pt-BR', {maximumFractionDigits: 0});
}
 
const avatarColors = ['#1a6fff','#e02020','#3d85ff','#ff4444','#5b9cf6','#c01010'];
 
function sortBy(field) {
  if (sortField === field) sortDir *= -1;
  else { sortField = field; sortDir = 1; }
  document.querySelectorAll('thead th').forEach(th => th.classList.remove('sorted'));
  renderTable();
}
 
function getFiltered() {
  let d = DB.load();
  const q = document.getElementById('search-input').value.toLowerCase();
  const st = document.getElementById('filter-status').value;
  const pl = document.getElementById('filter-plan').value;
  if (q) d = d.filter(x => x.name.toLowerCase().includes(q) || x.email.toLowerCase().includes(q) || (x.phone||'').includes(q));
  if (st) d = d.filter(x => x.status === st);
  if (pl) d = d.filter(x => x.plan === pl);
  d.sort((a, b) => {
    let va = a[sortField] ?? '', vb = b[sortField] ?? '';
    if (typeof va === 'number') return (va - vb) * sortDir;
    return String(va).localeCompare(String(vb)) * sortDir;
  });
  return d;
}
 
function renderTable() {
  const filtered = getFiltered();
  const perPage = +document.getElementById('per-page').value;
  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  if (currentPage > pages) currentPage = pages;
  const slice = filtered.slice((currentPage - 1) * perPage, currentPage * perPage);
  const tbody = document.getElementById('table-body');
 
  if (slice.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><span>🔍</span>Nenhum aluno encontrado.</div></td></tr>`;
  } else {
    tbody.innerHTML = slice.map(a => {
      const color = avatarColors[a.id % avatarColors.length];
      const ini = a.name.split(' ').slice(0,2).map(x=>x[0]).join('').toUpperCase();
      const badgeClass = a.status === 'Ativo' ? 'badge-active' : a.status === 'Inativo' ? 'badge-inactive' : 'badge-pending';
      const joined = a.joined ? new Date(a.joined + 'T00:00:00').toLocaleDateString('pt-BR') : '-';
      return `
      <tr>
        <td style="color:var(--muted);font-size:13px">${a.id}</td>
        <td><div class="td-name"><div class="td-avatar" style="background:${color}20;color:${color}">${ini}</div><div><div style="font-weight:500">${a.name}</div><div style="font-size:12px;color:var(--muted)">${a.goal||''}</div></div></div></td>
        <td style="color:var(--muted)">${a.email}</td>
        <td>${a.phone||'—'}</td>
        <td><span class="td-plan">${a.plan}</span></td>
        <td><span class="badge ${badgeClass}">${a.status}</span></td>
        <td style="color:var(--muted);font-size:13px">${joined}</td>
        <td><div class="actions">
          <button class="btn btn-success btn-sm" onclick="openModal(${a.id})">✎ Editar</button>
          <button class="btn btn-danger btn-sm" onclick="askDelete(${a.id})">✕</button>
        </div></td>
      </tr>`;
    }).join('');
  }
 

  const start = total === 0 ? 0 : (currentPage - 1) * perPage + 1;
  const end = Math.min(currentPage * perPage, total);
  document.getElementById('pag-info').textContent = total === 0 ? 'Nenhum registro' : `Mostrando ${start}–${end} de ${total} aluno(s)`;
 
  const pagBtns = document.getElementById('page-btns');
  pagBtns.innerHTML = '';
 
  const makeBtn = (label, page, active) => {
    const btn = document.createElement('button');
    btn.className = 'page-btn' + (active ? ' active' : '');
    btn.textContent = label;
    btn.onclick = () => { currentPage = page; renderTable(); };
    pagBtns.appendChild(btn);
  };
 
  if (currentPage > 1) makeBtn('‹', currentPage - 1, false);
  for (let i = 1; i <= pages; i++) {
    if (pages <= 7 || (i === 1 || i === pages || Math.abs(i - currentPage) <= 1)) makeBtn(i, i, i === currentPage);
    else if (Math.abs(i - currentPage) === 2) { const el = document.createElement('span'); el.textContent = '…'; el.style = 'padding:0 4px;color:var(--muted)'; pagBtns.appendChild(el); }
  }
  if (currentPage < pages) makeBtn('›', currentPage + 1, false);
 
  updateStats();
}
 

function openModal(id = null) {
  clearForm();
  if (id) {
    const a = DB.load().find(x => x.id === id);
    if (!a) return;
    document.getElementById('modal-title').textContent = 'EDITAR ALUNO';
    document.getElementById('form-id').value = a.id;
    document.getElementById('form-name').value = a.name;
    document.getElementById('form-cpf').value = a.cpf || '';
    document.getElementById('form-email').value = a.email;
    document.getElementById('form-phone').value = a.phone || '';
    document.getElementById('form-plan').value = a.plan;
    document.getElementById('form-status').value = a.status;
    document.getElementById('form-birth').value = a.birth || '';
    document.getElementById('form-goal').value = a.goal || '';
    document.getElementById('form-obs').value = a.obs || '';
  } else {
    document.getElementById('modal-title').textContent = 'NOVO ALUNO';
  }
  document.getElementById('modal-overlay').classList.add('open');
  setTimeout(() => document.getElementById('form-name').focus(), 100);
}
 
function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
}
 
function clearForm() {
  ['form-id','form-name','form-cpf','form-email','form-phone','form-birth','form-obs'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('form-plan').value = '';
  document.getElementById('form-status').value = 'Ativo';
  document.getElementById('form-goal').value = '';
  document.getElementById('form-error').style.display = 'none';
}
 
function saveAluno() {
  const name = document.getElementById('form-name').value.trim();
  const email = document.getElementById('form-email').value.trim();
  const plan = document.getElementById('form-plan').value;
  const status = document.getElementById('form-status').value;
  const errEl = document.getElementById('form-error');
 
  if (!name || !email || !plan) {
    errEl.textContent = 'Preencha os campos obrigatórios: Nome, Email e Plano.';
    errEl.style.display = 'block';
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errEl.textContent = 'Informe um email válido.';
    errEl.style.display = 'block';
    return;
  }
 
  errEl.style.display = 'none';
  const data = DB.load();
  const id = document.getElementById('form-id').value;
  const aluno = {
    name, email, plan, status,
    cpf: document.getElementById('form-cpf').value,
    phone: document.getElementById('form-phone').value,
    birth: document.getElementById('form-birth').value,
    goal: document.getElementById('form-goal').value,
    obs: document.getElementById('form-obs').value,
    joined: id ? data.find(x=>x.id==id)?.joined : new Date().toISOString().split('T')[0]
  };
 
  if (id) {
    const idx = data.findIndex(x => x.id == id);
    data[idx] = { ...data[idx], ...aluno };
    showToast('✓', 'Aluno atualizado com sucesso!');
  } else {
    aluno.id = DB.nextId();
    data.push(aluno);
    showToast('✓', 'Novo aluno cadastrado!');
  }
 
  DB.save(data);
  closeModal();
  renderTable();
}
 
// DELETE 
function askDelete(id) {
  deleteTarget = id;
  document.getElementById('confirm-overlay').classList.add('open');
}
 
function closeConfirm() {
  deleteTarget = null;
  document.getElementById('confirm-overlay').classList.remove('open');
}
 
function confirmDelete() {
  if (!deleteTarget) return;
  const data = DB.load().filter(x => x.id !== deleteTarget);
  DB.save(data);
  closeConfirm();
  renderTable();
  showToast('✓', 'Aluno removido com sucesso.');
}
 

let toastTimer;
function showToast(icon, msg) {
  const t = document.getElementById('toast');
  document.getElementById('toast-icon').textContent = icon;
  document.getElementById('toast-msg').textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
}
 

function maskCPF(el) {
  let v = el.value.replace(/\D/g,'').slice(0,11);
  v = v.replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2');
  el.value = v;
}
 
function maskPhone(el) {
  let v = el.value.replace(/\D/g,'').slice(0,11);
  if (v.length > 2) v = '(' + v.slice(0,2) + ') ' + v.slice(2);
  if (v.length > 10) v = v.slice(0,10) + '-' + v.slice(10);
  el.value = v;
}
 
document.getElementById('modal-overlay').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});
document.getElementById('confirm-overlay').addEventListener('click', function(e) {
  if (e.target === this) closeConfirm();
});
 

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeModal(); closeConfirm(); }
});