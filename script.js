/* -----------------------
   Simple app core (localStorage)
   - Users: username, password (plain for demo), fullname, role ('user'|'admin')
   - items: id,type,category,title,body,date,contact
   - contacts: id,name,phone,notes
   ----------------------- */

const APP_KEY = 'cnb_app_v2';

// bootstrap default data if missing
function initApp(){
  if(!localStorage.getItem(APP_KEY)){
    const seed = {
      users: [
        {username:'admin', password:'admin123', fullname:'Administrator', role:'admin'},
        {username:'john', password:'john123', fullname:'John Doe', role:'user'}
      ],
      items: [
        {id:uid(), type:'announcement', category:'general', title:'Welcome to the Community Board', body:'This board is for residents to share updates.', date:new Date().toISOString(), contact:''},
        {id:uid(), type:'event', category:'meeting', title:'Residents Meeting', body:'Monthly meeting at clubhouse, 6 PM', date:new Date(Date.now()+7*24*3600*1000).toISOString(), contact:'Secretary'},
        {id:uid(), type:'market', category:'sell', title:'Study Table for Sale', body:'Good condition, BUY locally.', date:new Date().toISOString(), contact:'+91 98xxxxxxx'}
      ],
      contacts: [
        {id:uid(), name:'Security Gate', phone:'+91 90000 00000', notes:'24x7'},
        {id:uid(), name:'Electrician (Ravi)', phone:'+91 98888 88888', notes:'9am–7pm'}
      ],
      session: null // {username, role}
    };
    localStorage.setItem(APP_KEY, JSON.stringify(seed));
  }
}

// helpers
function readApp(){ return JSON.parse(localStorage.getItem(APP_KEY)); }
function writeApp(obj){ localStorage.setItem(APP_KEY, JSON.stringify(obj)); }
function uid(){ return 'id_'+Math.random().toString(36).slice(2,9); }

/* -----------------------
   Auth: register / login / logout
   - register(username,password,fullname,role) => false if exists, else true
   - login(username,password) => user object if ok else null
*/
function register(username, password, fullname='', role='user'){
  const app = readApp();
  if(app.users.find(u=>u.username===username)) return false;
  app.users.push({username, password, fullname, role});
  writeApp(app);
  return true;
}
function login(username, password){
  const app = readApp();
  const u = app.users.find(x=>x.username===username && x.password===password);
  if(!u) return null;
  app.session = {username:u.username, fullname:u.fullname, role:u.role};
  writeApp(app);
  return app.session;
}
function logout(){
  const app = readApp();
  app.session = null; writeApp(app); updateAuthLink();
}
function getSession(){ return readApp().session; }
function requireAuth(){
  const s = getSession();
  if(!s) { alert('Please login as admin.'); location.href='login.html'; throw new Error('Auth required'); }
  if(s.role !== 'admin'){ alert('Admin privileges required.'); location.href='index.html'; throw new Error('Admin only'); }
}

/* -----------------------
   Posts & Contacts CRUD
   - create/update/delete items & contacts
*/
function saveItem(item){ // upsert
  const app = readApp();
  item.id = item.id || uid();
  const idx = app.items.findIndex(x=>x.id===item.id);
  if(idx>-1) app.items[idx] = item; else app.items.unshift(item);
  writeApp(app);
}
function deleteItem(id){ const app=readApp(); app.items = app.items.filter(x=>x.id!==id); writeApp(app); }
function saveContact(c){ const app=readApp(); c.id = c.id || uid(); const idx = app.contacts.findIndex(x=>x.id===c.id); if(idx>-1) app.contacts[idx]=c; else app.contacts.unshift(c); writeApp(app); }
function deleteContact(id){ const app = readApp(); app.contacts = app.contacts.filter(x=>x.id!==id); writeApp(app); }

/* -----------------------
   Rendering functions for pages
*/
function renderAnnouncements(){
  const app = readApp();
  const q = (document.getElementById('annSearch')?.value||'').toLowerCase();
  const f = (document.getElementById('annFilter')?.value||'all');
  const list = app.items.filter(x=> x.type==='announcement' && (f==='all' || (x.category||'')===f) && (x.title.toLowerCase().includes(q) || x.body.toLowerCase().includes(q)));
  const container = document.getElementById('annList'); if(!container) return;
  container.innerHTML = list.length ? '' : `<div class="muted">No announcements</div>`;
  list.forEach(it => container.appendChild(makeItemCard(it, false)));
}

function renderEvents(){
  const app = readApp();
  const q = (document.getElementById('evSearch')?.value||'').toLowerCase();
  const f = (document.getElementById('evFilter')?.value||'all');
  let list = app.items.filter(x=> x.type==='event' && (f==='all' || (x.category||'')===f) && (x.title.toLowerCase().includes(q) || x.body.toLowerCase().includes(q)));
  // sort by date ascending
  list.sort((a,b)=> (a.date||'').localeCompare(b.date||''));
  const container = document.getElementById('evList'); if(!container) return;
  container.innerHTML = list.length ? '' : `<div class="muted">No events</div>`;
  list.forEach(it => container.appendChild(makeItemCard(it,false)));
}

function renderMarket(){
  const app = readApp();
  const q = (document.getElementById('mSearch')?.value||'').toLowerCase();
  const f = (document.getElementById('mFilter')?.value||'all');
  const list = app.items.filter(x=> x.type==='market' && (f==='all' || (x.category||'')===f) && (x.title.toLowerCase().includes(q) || x.body.toLowerCase().includes(q)));
  const container = document.getElementById('mList'); if(!container) return;
  container.innerHTML = list.length ? '' : `<div class="muted">No listings</div>`;
  list.forEach(it => container.appendChild(makeItemCard(it,false)));
}

function renderContacts(){
  const app = readApp();
  const q = (document.getElementById('cSearch')?.value||'').toLowerCase();
  const list = app.contacts.filter(c=> (c.name+' '+c.phone+' '+(c.notes||'')).toLowerCase().includes(q));
  const container = document.getElementById('cList'); if(!container) return;
  container.innerHTML = list.length ? '' : `<div class="muted">No contacts</div>`;
  list.forEach(c => {
    const el = document.createElement('div'); el.className='item';
    el.innerHTML = `<h3>${escapeHtml(c.name)}</h3><div class="meta"><div class="muted">${escapeHtml(c.notes||'')}</div><div style="margin-left:auto"><a href="tel:${c.phone}">${c.phone}</a></div></div>`;
    container.appendChild(el);
  });
}

function renderHomeContacts(){
  const app = readApp();
  const target = document.getElementById('homeContacts'); if(!target) return;
  target.innerHTML = '';
  app.contacts.slice(0,6).forEach(c => {
    const row = document.createElement('div'); row.className='contact-row';
    row.innerHTML = `<div><strong>${escapeHtml(c.name)}</strong><div class="muted small">${escapeHtml(c.notes||'')}</div></div><div><a href="tel:${c.phone}" class="btn">${c.phone}</a></div>`;
    target.appendChild(row);
  });
}

function renderAdminList(){
  const app = readApp();
  const type = (document.getElementById('adminFilter')?.value||'all');
  const q = (document.getElementById('adminSearch')?.value||'').toLowerCase();
  const list = app.items.filter(x => (type==='all' || x.type===type) && (x.title.toLowerCase().includes(q)||x.body.toLowerCase().includes(q)|| (x.category||'').toLowerCase().includes(q)));
  const target = document.getElementById('adminList'); if(!target) return;
  target.innerHTML = list.length ? '' : `<div class="muted">No posts</div>`;
  list.forEach(it => target.appendChild(makeItemCard(it,true)));
}

/* make item DOM */
function makeItemCard(it, admin){
  const el = document.createElement('div'); el.className='item';
  const dateStr = it.date ? new Date(it.date).toLocaleString() : '';
  el.innerHTML = `
    <h3>${escapeHtml(it.title)}</h3>
    <div class="meta"><div class="badges"><span class="badge">${escapeHtml(it.type)}</span>${it.category?'<span class="badge">'+escapeHtml(it.category)+'</span>':''}</div><div style="margin-left:auto" class="muted">${dateStr}</div></div>
    <p>${escapeHtml(it.body)}</p>
    <div class="meta">${it.contact?'<div>Contact: '+escapeHtml(it.contact)+'</div>':''}</div>
  `;
  if(admin){
    const row = document.createElement('div'); row.className='row';
    const edit = document.createElement('button'); edit.className='btn'; edit.textContent='Edit';
    const del = document.createElement('button'); del.className='btn'; del.textContent='Delete'; del.style.background='#ef4444'; del.style.color='#fff';
    edit.addEventListener('click', ()=> loadItemToForm(it));
    del.addEventListener('click', ()=> { if(confirm('Delete this item?')){ deleteItem(it.id); renderAdminList(); renderAnnouncements(); renderEvents(); renderMarket(); }});
    row.appendChild(edit); row.appendChild(del); el.appendChild(row);
  }
  return el;
}

/* -----------------------
   Admin helpers (dashboard)
*/
function savePostFromForm(){
  const type = document.getElementById('postType').value;
  const category = (document.getElementById('postCategory').value||'').trim().toLowerCase();
  const title = (document.getElementById('postTitle').value||'').trim();
  const body = (document.getElementById('postBody').value||'').trim();
  const dateVal = document.getElementById('postDate').value;
  const contact = (document.getElementById('postContact').value||'').trim();
  if(!title || !body) return alert('Title and body are required');
  const date = dateVal ? new Date(dateVal).toISOString() : new Date().toISOString();
  const edit = document.getElementById('postForm').dataset.edit;
  const item = { id: edit || uid(), type, category, title, body, date, contact };
  saveItem(item);
  document.getElementById('postForm').reset();
  document.getElementById('postForm').dataset.edit = '';
  renderAdminList(); renderAnnouncements(); renderEvents(); renderMarket(); alert('Saved');
}
function loadItemToForm(it){
  document.getElementById('postType').value = it.type;
  document.getElementById('postCategory').value = it.category || '';
  document.getElementById('postTitle').value = it.title;
  document.getElementById('postBody').value = it.body;
  document.getElementById('postDate').value = it.date ? new Date(it.date).toISOString().slice(0,10) : '';
  document.getElementById('postContact').value = it.contact || '';
  document.getElementById('postForm').dataset.edit = it.id;
  window.scrollTo({top:0,behavior:'smooth'});
}

/* contacts from admin */
function addContactFromAdmin(){
  const name = (document.getElementById('cName').value||'').trim();
  const phone = (document.getElementById('cPhone').value||'').trim();
  const notes = (document.getElementById('cNotes').value||'').trim();
  if(!name || !phone) return alert('Name and phone required');
  saveContact({name, phone, notes});
  document.getElementById('cName').value=''; document.getElementById('cPhone').value=''; document.getElementById('cNotes').value='';
  renderContacts(); renderHomeContacts(); alert('Contact added');
}

/* export/import/reset */
function exportBackup(){
  const data = readApp();
  const blob = new Blob([JSON.stringify(data,null,2)],{type:'application/json'}); const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'cnb_backup.json'; a.click(); URL.revokeObjectURL(a.href);
}
function importBackup(file){
  if(!file) return;
  const fr = new FileReader();
  fr.onload = ()=> {
    try {
      const obj = JSON.parse(fr.result);
      if(!obj.items || !obj.users) throw new Error('Invalid backup');
      localStorage.setItem(APP_KEY, JSON.stringify(obj));
      initApp(); location.reload();
    } catch(e){ alert('Import failed: '+e.message); }
  };
  fr.readAsText(file);
}
function resetAll(){
  localStorage.removeItem(APP_KEY); initApp(); location.reload();
}

/* -----------------------
   UI utilities
*/
function updateAuthLink(){
  const sess = getSession();
  const links = document.querySelectorAll('#authLink, #authLink2, #authLink3, #authLink4, #authLinkDash');
  links.forEach(a => {
    if(!a) return;
    if(sess) { a.textContent = sess.username; a.href = '#'; a.addEventListener('click', (ev)=> { ev.preventDefault(); if(confirm('Logout?')){ logout(); location.href='index.html'; } }); }
    else { a.textContent = 'Login'; a.href = 'login.html'; }
  });
}

/* login/register helpers used by login.html */
function registerUser(username, password, fullname, role){
  return register(username, password, fullname, role);
}
function loginUser(username, password){
  return login(username, password);
}

/* require auth: used by dashboard */
function requireAuth(){
  const s = getSession();
  if(!s) { alert('Login required'); location.href='login.html'; throw new Error('not auth'); }
  if(s.role !== 'admin'){ alert('Admin only'); location.href='index.html'; throw new Error('not admin'); }
}

/* QR & share */
function shareSite(){
  const url = location.href;
  if(navigator.share){ navigator.share({title:document.title, url}).catch(()=>navigator.clipboard.writeText(url).then(()=>alert('Link copied'))) }
  else { navigator.clipboard.writeText(url).then(()=>alert('Link copied to clipboard')) }
}
function showQR(){
  const dialog = document.getElementById('qrModal');
  if(!dialog) return;
  const url = location.href;
  document.getElementById('posterUrl').textContent = url;
  document.getElementById('qrImage').innerHTML = `<img src="https://chart.googleapis.com/chart?cht=qr&chs=220x220&chl=${encodeURIComponent(url)}" alt="qr">`;
  dialog.showModal();
  document.getElementById('closeQR').addEventListener('click', ()=> dialog.close());
  document.getElementById('printQR').addEventListener('click', ()=> window.print());
}

/* helper: escape HTML */
function escapeHtml(s){ if(!s) return ''; return String(s).replace(/[&<>"'`=\/]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','/':'&#x2F;','`':'&#x60;','=':'&#x3D;'}[c]; }); }

/* -----------------------
   Utility: show session in auth links on all pages
*/
function updateAuthLink(){
  const sess = getSession();
  const authEls = document.querySelectorAll('[id^="authLink"]');
  authEls.forEach(el => {
    if(!el) return;
    if(sess){ el.textContent = sess.username; el.href='#'; el.onclick = (ev)=> { ev.preventDefault(); if(confirm('Logout?')){ logout(); location.href='index.html'; } }; }
    else { el.textContent = 'Login'; el.href = 'login.html'; el.onclick = null; }
  });
}

/* -----------------------
   Small boot: call initApp automatically when script loads from pages
*/
initApp();

