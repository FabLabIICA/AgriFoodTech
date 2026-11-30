import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://afeucrwymxppzaalmqen.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_ZewzpmO2QNx0XRkVxdfauQ_23HLYH4W';
const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = s => document.querySelector(s);
const status = (m, bad=false) => { $('#status').textContent=m; $('#status').className=bad?'error':''; };
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tables = {
 institutions:{label:'Instituciones',fields:[
  ['slug','slug','text'],['acronym','Sigla','text'],['name','Nombre','text'],['full_name','Nombre completo','text'],['role_summary','Rol resumido','textarea'],['description','Descripción','textarea'],['offer','Oferta (JSON array)','json'],['pending_note','Nota pendiente','textarea'],['hint','Pista','text'],['website_url','Sitio web','url'],['logo_path','Logo (ruta)','text'],['brand_color','Color de marca','text'],['is_active','Activa','boolean'],['is_published','Publicada','boolean']]},
 programs:{label:'Programas / Oferta',fields:[
  ['slug','slug','text'],['owner_institution_id','Institución propietaria (UUID)','text'],['co_owner_institution_id','Institución co-propietaria (UUID, opcional)','text'],['title','Título','text'],['label','Etiqueta','text'],['status_label','Estado visible','text'],['program_type','Tipo','text'],['description','Descripción','textarea'],['next_step','Próximo paso','textarea'],['official_url','URL oficial','url'],['source_name','Fuente','text'],['extra_note','Nota','textarea'],['audience','Audiencia','textarea'],['publication_status','Estado publicación','select: draft,pending_review,published,archived'],['display_order','Orden','number']]},
 resources:{label:'Recursos',fields:[
  ['slug','slug','text'],['title','Título','text'],['kind','Tipo','text'],['description','Descripción','textarea'],['group_key','Grupo','text'],['file_path','Archivo/ruta','text'],['image_path','Imagen','text'],['preview_path','Vista previa','text'],['external_url','URL externa','url'],['publication_status','Estado publicación','select: draft,pending_review,published,archived'],['display_order','Orden','number']]},
 site_content:{label:'Textos del sitio',fields:[
  ['content_key','Clave (ej. hero.main)','text'],['section','Sección','text'],['label','Etiqueta','text'],['content_value','Texto','textarea'],['is_multiline','Multilínea','boolean'],['publication_status','Estado publicación','select: draft,pending_review,published,archived']]},
 agenda_items:{label:'Agenda',fields:[
  ['title','Título','text'],['description','Descripción','textarea'],['event_date','Fecha (YYYY-MM-DD)','date'],['event_time','Hora','text'],['location_text','Lugar','text'],['event_status','Estado evento','select: tentative,confirmed,cancelled'],['publication_status','Estado publicación','select: draft,pending_review,published,archived'],['official_url','URL oficial','url']]},
 agreements:{label:'Acuerdos / Avances',fields:[
  ['order_number','Número de orden','number'],['label','Etiqueta','text'],['title','Título','text'],['description','Descripción','textarea'],['status_label','Estado','text'],['publication_status','Estado publicación','select: draft,pending_review,published,archived']]},
 categories:{label:'Categorías',fields:[['slug','slug','text'],['name','Nombre','text'],['display_order','Orden','number'],['is_active','Activa','boolean']]},
 components:{label:'Componentes',fields:[['id','ID (1–5)','number'],['title','Título','text'],['short_title','Título corto','text'],['color','Color','text'],['icon','Icono','text'],['description','Descripción','textarea'],['goals','Objetivos (JSON array)','json'],['expected_result','Resultado esperado','textarea'],['is_active','Activo','boolean'],['display_order','Orden','number']]}
};
let currentTable='programs', rows=[], editing=null;
const keyField={institutions:'id',programs:'id',resources:'id',site_content:'content_key',agenda_items:'id',agreements:'id',categories:'slug',components:'id'};
function fieldInput(f,v=''){
 const [name,label,type]=f; let val=v??'';
 if(type==='boolean') return `<label class="field"><span>${esc(label)}</span><input name="${name}" type="checkbox" ${val?'checked':''}></label>`;
 if(type.startsWith('select:')) {const opts=type.split(':')[1].split(',');return `<label class="field"><span>${esc(label)}</span><select name="${name}">${opts.map(o=>`<option ${val===o?'selected':''}>${o}</option>`).join('')}</select></label>`;}
 const inputtype=['text','url','number','date'].includes(type)?type:'text';
 if(type==='textarea'||type==='json')return `<label class="field"><span>${esc(label)}</span><textarea name="${name}" ${type==='json'?'data-json':''}>${esc(type==='json'?JSON.stringify(val||[],null,2):val)}</textarea></label>`;
 return `<label class="field"><span>${esc(label)}</span><input name="${name}" type="${inputtype}" value="${esc(val)}"></label>`;
}
function formData(){
 const obj={};
 tables[currentTable].fields.forEach(([name,label,type])=>{
  const el=$(`[name="${CSS.escape(name)}"]`);
  if(!el)return;
  if(type==='boolean') obj[name]=el.checked;
  else if(type==='number') obj[name]=el.value===''?null:Number(el.value);
  else if(type==='json'){try{obj[name]=JSON.parse(el.value);}catch{throw new Error(`JSON inválido en ${label}`)}}
  else obj[name]=el.value.trim()===''?null:el.value.trim();
 });
 if(currentTable==='institutions'&&editing) {delete obj.slug;} // slug is key but editable only on creation in this starter
 return obj;
}
async function load(){
 const key=keyField[currentTable];let q=sb.from(currentTable).select('*');
 if(['programs','resources'].includes(currentTable))q=q.order('display_order',{ascending:true});
 else if(currentTable==='categories')q=q.order('display_order',{ascending:true});
 else if(currentTable==='components')q=q.order('display_order',{ascending:true});
 else if(currentTable==='agreements')q=q.order('order_number',{ascending:true});
 const {data,error}=await q; if(error)throw error;rows=data||[];
 $('#rows').innerHTML=rows.map(r=>`<tr><td>${esc(r[key])}</td><td>${esc(r.title||r.name||r.content_key||r.slug||r.acronym||'')}</td><td>${esc(r.publication_status||((r.is_published?'Publicado':'No publicado')))}</td><td><button data-edit="${esc(r[key])}">Editar</button> <button class="danger" data-del="${esc(r[key])}">Eliminar</button></td></tr>`).join('');
 $('#rows').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>edit(rows.find(r=>String(r[key])===b.dataset.edit)));
 $('#rows').querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>remove(b.dataset.del));
}
function closeEditor(){
  editing=null;
  $('#editor').hidden=true;
  $('#editor').innerHTML='<h2 id="editor-title"></h2>';
}
function edit(r=null){
 editing=r;
 const fields=tables[currentTable].fields;
 const title=r?'Editar registro':'Nuevo registro';
 $('#editor').innerHTML='<h2 id="editor-title">'+esc(title)+'</h2>'+fields.map(f=>fieldInput(f,r?.[f[0]])).join('')+
  (r?`<p class="hint">ID: ${esc(r[keyField[currentTable]]||'')} · Los campos de identificación no deben modificarse.</p>`:'')+
  '<div class="actions"><button type="button" id="save">Guardar</button><button type="button" class="secondary" id="cancel">Cancelar</button></div>';
 $('#editor').hidden=false;
 $('#cancel').onclick=closeEditor;
 $('#save').onclick=save;
 $('#editor').scrollIntoView({behavior:'smooth'});
}
async function save(){
 try{
  const payload=formData(),key=keyField[currentTable];
  if(editing){
    if(currentTable==='site_content') payload.content_key=editing.content_key;
    if(currentTable==='categories') payload.slug=editing.slug;
    if(currentTable==='components') payload.id=editing.id;
    if(currentTable==='agreements') payload.order_number=editing.order_number;
    const {error}=await sb.from(currentTable).update(payload).eq(key,editing[key]);if(error)throw error;
  }else {const {error}=await sb.from(currentTable).insert(payload);if(error)throw error;}
  status('Registro guardado.');closeEditor();await load();
 }catch(e){status(e.message||String(e),true);}
}
async function remove(id){
 if(!confirm('¿Eliminar este registro? Esta acción no se puede deshacer.'))return;
 const {error}=await sb.from(currentTable).delete().eq(keyField[currentTable],id);
 if(error){status(error.message,true);return;}status('Registro eliminado.');load();
}
async function verifyAdmin(session){
 if(!session){return false;}
 const {data,error}=await sb.from('profiles').select('global_role,display_name').eq('id',session.user.id).single();
 if(error||data?.global_role!=='site_admin'){status('Tu cuenta no tiene permisos de administrador.',true);await sb.auth.signOut();return false;}
 $('#who').textContent=data.display_name||session.user.email||'Administrador';return true;
}
async function boot(){
 if(SUPABASE_URL.includes('TU-PROYECTO')||SUPABASE_ANON_KEY.includes('TU_CLAVE')){status('Configura URL y clave pública de Supabase en admin.js.',true);return;}
 const {data:{session}}=await sb.auth.getSession();
 if(!session||!(await verifyAdmin(session))){$('#login').hidden=false;$('#workspace').hidden=true;return;}
 $('#login').hidden=true;$('#workspace').hidden=false;await load();
}
$('#login-form').addEventListener('submit',async e=>{
 e.preventDefault();status('Iniciando sesión…');
 const {error}=await sb.auth.signInWithPassword({email:$('#email').value,password:$('#password').value});
 if(error){status(error.message,true);return;}await boot();
});
$('#logout').onclick=async()=>{await sb.auth.signOut();location.reload();};
$('#table-select').onchange=async()=>{currentTable=$('#table-select').value;closeEditor();try{await load();}catch(e){status(e.message,true);}};
$('#new').onclick=()=>edit();
$('#refresh').onclick=()=>load();
sb.auth.onAuthStateChange(async(event,session)=>{if(event==='SIGNED_OUT'){$('#workspace').hidden=true;$('#login').hidden=false;}});
boot().catch(e=>status(e.message,true));
