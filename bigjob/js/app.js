// BigJob - front-end simulation
// Stockage en localStorage. Assumptions: allowed domain = '@laplateforme.io'
const ALLOWED_DOMAIN = '@laplateforme.io';

// Utility helpers
const $ = (sel) => document.querySelector(sel);
const todayIso = () => new Date().toISOString().slice(0,10);

function seedDataIfNeeded() {
  // Try to load seed from data/requests.json when possible (runs when served via HTTP)
  if (!localStorage.getItem('bigjob_users') || !localStorage.getItem('bigjob_requests')) {
    // fallback seed
    const fallback = {
      users: [
        {id:1,name:'Admin LP',email:'admin@laplateforme.io',password:'admin',role:'admin'},
        {id:2,name:'Modérateur LP',email:'mod@laplateforme.io',password:'mod',role:'moderator'},
        {id:3,name:'Alice LP',email:'alice@laplateforme.io',password:'alice',role:'user'}
      ],
      requests: [
        {id:1,userId:3,date:todayIso(),motif:'Visite',status:'pending',createdAt:Date.now(),decisionAt:null}
      ]
    };
    // attempt fetch
    fetch('data/requests.json').then(res=>{
      if (!res.ok) throw new Error('no seed file');
      return res.json();
    }).then(json=>{
      const users = json.users || fallback.users;
      const requests = json.requests || fallback.requests;
      if (!localStorage.getItem('bigjob_users')) localStorage.setItem('bigjob_users', JSON.stringify(users));
      if (!localStorage.getItem('bigjob_requests')) localStorage.setItem('bigjob_requests', JSON.stringify(requests));
      renderUI();
    }).catch(()=>{
      if (!localStorage.getItem('bigjob_users')) localStorage.setItem('bigjob_users', JSON.stringify(fallback.users));
      if (!localStorage.getItem('bigjob_requests')) localStorage.setItem('bigjob_requests', JSON.stringify(fallback.requests));
      renderUI();
    });
  }
}

// Export current data as JSON file download
function exportData(){
  const payload = { users: getUsers(), requests: getRequests() };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'bigjob-data.json'; document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

// Import seed from server-side JSON (data/requests.json) and overwrite localStorage
function importSeed(){
  if (!confirm('Importer les données depuis data/requests.json écrasera les données locales. Continuer ?')) return;
  fetch('data/requests.json').then(res=>{
    if (!res.ok) throw new Error('Fichier seed introuvable');
    return res.json();
  }).then(json=>{
    if (json.users) localStorage.setItem('bigjob_users', JSON.stringify(json.users));
    if (json.requests) localStorage.setItem('bigjob_requests', JSON.stringify(json.requests));
    alert('Import terminé.');
    renderUI();
  }).catch(err=>{ alert('Erreur import : '+err.message); });
}

function getUsers(){ return JSON.parse(localStorage.getItem('bigjob_users')||'[]'); }
function saveUsers(u){ localStorage.setItem('bigjob_users', JSON.stringify(u)); }
function getRequests(){ return JSON.parse(localStorage.getItem('bigjob_requests')||'[]'); }
function saveRequests(r){ localStorage.setItem('bigjob_requests', JSON.stringify(r)); }

function currentUser(){ return JSON.parse(sessionStorage.getItem('bigjob_current')||'null'); }
function setCurrentUser(u){ sessionStorage.setItem('bigjob_current', JSON.stringify(u)); }
function clearCurrentUser(){ sessionStorage.removeItem('bigjob_current'); }

// Render functions
function renderUI(){
  const u = currentUser();
  if (u) {
    const openLogin = document.getElementById('btn-open-login');
    const openRegister = document.getElementById('btn-open-register');
    if (openLogin) openLogin.style.display = 'none';
    if (openRegister) openRegister.style.display = 'none';
    $('#btn-logout').style.display='inline-block';
    if (u.role === 'moderator' || u.role === 'admin') {
      $('#nav-backoffice-link').style.display='inline-block';
      $('#backoffice').style.display='block';
      $('#nav-backoffice-link').addEventListener('click', (e)=>{ e.preventDefault(); location.hash='backoffice'; });
      // show export for moderators/admins
      const btnExport = document.getElementById('btn-export-data');
      if (btnExport) btnExport.style.display = 'inline-block';
    }
    if (u.role === 'admin') {
      // admin sees user management
      // handled in renderBackoffice
      const btnImport = document.getElementById('btn-import-seed');
      if (btnImport) btnImport.style.display = 'inline-block';
    }
    // show welcome name
    const welcome = document.getElementById('welcome-name');
    if (welcome) welcome.textContent = u.name || u.email;
  } else {
    const openLogin = document.getElementById('btn-open-login');
    const openRegister = document.getElementById('btn-open-register');
    if (openLogin) openLogin.style.display = 'inline-block';
    if (openRegister) openRegister.style.display = 'inline-block';
    $('#btn-logout').style.display='none';
    $('#nav-backoffice-link').style.display='none';
    $('#backoffice').style.display='none';
    const btnExport = document.getElementById('btn-export-data'); if (btnExport) btnExport.style.display='none';
    const btnImport = document.getElementById('btn-import-seed'); if (btnImport) btnImport.style.display='none';
  }
  renderMyRequests();
  renderMiniCalendar();
  renderPending();
  renderUserManagement();
}

function renderMyRequests(){
  const u = currentUser();
  const container = $('#my-requests');
  container.innerHTML='';
  if (!u) { container.innerHTML='<div class="text-muted">Connectez-vous pour voir vos demandes.</div>'; return; }
  const requests = getRequests().filter(r=>r.userId===u.id).sort((a,b)=>a.date.localeCompare(b.date));
  if (!requests.length) { container.innerHTML='<div class="text-muted">Aucune demande.</div>'; return; }
  requests.forEach(r=>{
    const past = r.date < todayIso();
    const row = document.createElement('div');
    row.className='d-flex justify-content-between align-items-center mb-2 p-2 bg-white rounded';
    row.innerHTML=`<div><strong>${r.date}</strong><div class="small text-muted">${r.motif||''}</div></div>
                   <div class="text-end">
                     <div class="small">${r.status}</div>
                     ${(!past && r.status==='pending')? `<button class="btn btn-sm btn-link btn-cancel" data-id="${r.id}">Annuler</button>`: ''}
                   </div>`;
    container.appendChild(row);
  });
  container.querySelectorAll('.btn-cancel').forEach(btn=>btn.addEventListener('click', (e)=>{
    const id = Number(e.target.dataset.id);
    if (!confirm('Annuler cette demande ?')) return;
    let reqs = getRequests();
    reqs = reqs.filter(r=>r.id!==id);
    saveRequests(reqs);
    renderUI();
  }));
}

function renderMiniCalendar(){
  const c = $('#mini-calendar'); c.innerHTML='';
  const start = new Date();
  const requests = getRequests();
  for (let i=0;i<30;i++){
    const d = new Date(start); d.setDate(start.getDate()+i);
    const iso = d.toISOString().slice(0,10);
    const tile = document.createElement('div');
    const isPast = iso < todayIso();
    tile.className = 'calendar-tile' + (isPast? ' past':'');
    const count = requests.filter(r=>r.date===iso).length;
    tile.innerHTML = `
      <div>
        <div class="d-flex justify-content-between align-items-start">
          <div class="date">${d.getDate()}</div>
          ${count? `<div class="badge-count">${count}</div>`: ''}
        </div>
        <div class="weekday">${d.toLocaleDateString('fr-FR',{weekday:'short'})}</div>
      </div>`;
    // clicking a tile fills the date input
    tile.addEventListener('click', ()=>{ const inp = document.getElementById('date'); if(inp) inp.value = iso; });
    c.appendChild(tile);
  }
}

function renderPending(){
  const container = $('#pending-requests');
  const u = currentUser();
  if (!u || (u.role!=='moderator' && u.role!=='admin')) { container.innerHTML='<div class="text-muted">Backoffice accessible aux modérateurs/admins.</div>'; return; }
  const requests = getRequests().filter(r=>r.status==='pending').sort((a,b)=>a.date.localeCompare(b.date));
  if (!requests.length) { container.innerHTML='<div class="text-muted">Aucune demande en attente.</div>'; return; }
  const users = getUsers();
  // build table
  let html = `<table class="bigjob-table"><thead><tr><th>Date</th><th>Nom</th><th>Motif</th><th>Statut</th><th>Actions</th></tr></thead><tbody>`;
  requests.forEach(r=>{
    const user = users.find(x=>x.id===r.userId) || {name:'(inconnu)'};
    html += `<tr data-id="${r.id}"><td>${r.date}</td><td>${user.name}</td><td class="small-muted">${r.motif||''}</td><td>${r.status}</td><td><button class="btn btn-sm btn-success me-1" data-id="${r.id}" data-action="accept">Accepter</button><button class="btn btn-sm btn-danger" data-id="${r.id}" data-action="reject">Refuser</button></td></tr>`;
  });
  html += `</tbody></table>`;
  container.innerHTML = html;
  container.querySelectorAll('button').forEach(btn=>btn.addEventListener('click', (e)=>{
    const id = Number(e.target.dataset.id);
    const action = e.target.dataset.action;
    const reqs = getRequests();
    const idx = reqs.findIndex(r=>r.id===id);
    if (idx===-1) return;
    reqs[idx].status = (action==='accept')? 'accepted' : 'rejected';
    reqs[idx].decisionAt = Date.now();
    saveRequests(reqs);
    renderUI();
  }));
}

function renderUserManagement(){
  const container = $('#user-management');
  const u = currentUser();
  if (!u || u.role!=='admin') { container.innerHTML='<div class="text-muted">Gestion disponible aux administrateurs.</div>'; return; }
  const users = getUsers();
  container.innerHTML='';
  users.forEach(user=>{
    const row = document.createElement('div');
    row.className='d-flex justify-content-between align-items-center mb-2 p-2 bg-white rounded';
    row.innerHTML = `<div><strong>${user.name}</strong><div class="small">${user.email}</div></div>
      <div>
        <select class="form-select form-select-sm d-inline-block me-2 role-select" data-id="${user.id}" style="width:140px">
          <option value="user" ${user.role==='user'?'selected':''}>Utilisateur</option>
          <option value="moderator" ${user.role==='moderator'?'selected':''}>Modérateur</option>
          <option value="admin" ${user.role==='admin'?'selected':''}>Administrateur</option>
        </select>
      </div>`;
    container.appendChild(row);
  });
  container.querySelectorAll('.role-select').forEach(sel=>sel.addEventListener('change', (e)=>{
    const id = Number(e.target.dataset.id); const newRole = e.target.value;
    const users = getUsers();
    const idx = users.findIndex(x=>x.id===id);
    if (idx===-1) return;
    users[idx].role = newRole;
    saveUsers(users);
    renderUI();
  }));
}

// Handlers
function setupHandlers(){
  // register
  $('#register-form').addEventListener('submit', (e)=>{
    e.preventDefault();
    const name = $('#reg-name').value.trim();
    const email = $('#reg-email').value.trim();
    const password = $('#reg-password').value;
    if (!email.endsWith(ALLOWED_DOMAIN)) { alert('Email non autorisé. Utilisez un email La Plateforme.'); return; }
    const users = getUsers();
    if (users.find(u=>u.email===email)) { alert('Compte déjà existant.'); return; }
    const id = users.length? Math.max(...users.map(u=>u.id))+1:1;
    users.push({id,name,email,password,role:'user'});
    saveUsers(users);
    alert('Inscription enregistrée. Vous pouvez maintenant vous connecter.');
    // switch to login tab
    const tab = new bootstrap.Tab(document.querySelector('#login-tab'));
    tab.show();
  });

  // login
  $('#login-form').addEventListener('submit', (e)=>{
    e.preventDefault();
    const email = $('#login-email').value.trim();
    const password = $('#login-password').value;
    const users = getUsers();
    const u = users.find(x=>x.email===email && x.password===password);
    if (!u) { alert('Identifiants invalides.'); return; }
    setCurrentUser(u);
    const modal = bootstrap.Modal.getInstance(document.getElementById('authModal'));
    modal.hide();
    renderUI();
  });

  $('#btn-logout').addEventListener('click', (e)=>{ e.preventDefault(); clearCurrentUser(); renderUI(); });

  // open auth modal and switch to the correct tab when clicking header buttons
  const authModalEl = document.getElementById('authModal');
  const authModal = authModalEl ? new bootstrap.Modal(authModalEl) : null;
  const btnOpenLogin = document.getElementById('btn-open-login');
  const btnOpenRegister = document.getElementById('btn-open-register');
  if (btnOpenLogin) btnOpenLogin.addEventListener('click', (e)=>{ e.preventDefault(); if (authModal) authModal.show(); const tab = new bootstrap.Tab(document.getElementById('login-tab')); tab.show(); });
  if (btnOpenRegister) btnOpenRegister.addEventListener('click', (e)=>{ e.preventDefault(); if (authModal) authModal.show(); const tab = new bootstrap.Tab(document.getElementById('register-tab')); tab.show(); });

  // request form
  $('#request-form').addEventListener('submit', (e)=>{
    e.preventDefault();
    const u = currentUser();
    if (!u) { alert('Connectez-vous d\u00e9j\u00e0.'); return; }
    const date = $('#date').value;
    const motif = $('#motif').value.trim();
    if (!date) return alert('Choisissez une date.');
    if (date < todayIso()) return alert('La date est d\u00e9j\u00e0 pass\u00e9e.');
    const reqs = getRequests();
    const id = reqs.length? Math.max(...reqs.map(r=>r.id))+1:1;
    reqs.push({id,userId:u.id,date,motif,status:'pending',createdAt:Date.now(),decisionAt:null});
    saveRequests(reqs);
    renderUI();
    alert('Demande envoyée.');
  });

  // Export / Import buttons in backoffice
  const btnExport = document.getElementById('btn-export-data');
  const btnImport = document.getElementById('btn-import-seed');
  if (btnExport) btnExport.addEventListener('click', (e)=>{ e.preventDefault(); exportData(); });
  if (btnImport) btnImport.addEventListener('click', (e)=>{ e.preventDefault(); importSeed(); });
}

// Init
(function init(){
  seedDataIfNeeded();
  setupHandlers();
  renderUI();
})();
