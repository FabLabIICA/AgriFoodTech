/* AgriFoodTech — réplica del micrositio original conectada a Supabase.
   No contiene claves secretas. La clave anon/publishable es pública por diseño;
   la seguridad depende de las políticas RLS configuradas en Supabase. */
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://afeucrwymxppzaalmqen.supabase.co/rest/v1/';
const SUPABASE_ANON_KEY = 'sb_publishable_ZewzpmO2QNx0XRkVxdfauQ_23HLYH4W';
const ASSET_BASE = './assets/'; // Primera versión: multimedia del HTML publicada junto al sitio.
const SITE_NAME = 'Ecosistema de Negocios Dinámicos en AgriFoodTech de Costa Rica';
const LOGO_SOURCES = [
  ['MICITT','https://www.micitt.go.cr/themes/olivero_sub_theme-1.x/logo.svg'],
  ['Promotora','https://www.promotora.go.cr/web/Assets/images/Logo-oficial-promotora.svg'],
  ['PROCOMER','https://procomer.com/wp-content/uploads/2024/10/logo-procomer-color.svg'],
  ['INA','https://www.ina.ac.cr/_catalogs/masterpage/img/INA_logo_blanco1.png'],
  ['MAG','https://mag.go.cr/wp-content/uploads/2026/05/Logo-MAG-DORADO-Transparente-scaled.png'],
  ['SBD','https://sbdcr.com/wp-content/uploads/2020/08/Logo.svg'],
  ['IICA','https://agrolinciica.org/assets/images/iica-azul.png']
];

const status = document.getElementById('app-status');
const site = document.getElementById('offline-site');
const supabaseConfigured = !SUPABASE_URL.includes('TU-PROYECTO') && !SUPABASE_ANON_KEY.includes('TU_CLAVE');

function setStatus(message, isError=false) {
  status.textContent = message;
  status.classList.toggle('is-error', isError);
  status.hidden = !message;
}
function safeUrl(value) {
  if (!value) return '';
  try { const u = new URL(value, location.href); return ['http:','https:'].includes(u.protocol) ? u.href : ''; }
  catch { return ''; }
}
function fileUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return safeUrl(path);
  // La base de datos conserva el nombre/ruta. En esta primera versión se resuelve
  // contra assets/ para que GitHub Pages funcione sin depender de Storage.
  const clean = String(path).replace(/^\/+/, '').replace(/^assets\//,'').split('/').pop();
  return ASSET_BASE + encodeURIComponent(clean);
}
function el(tag, cls, text) {
  const n=document.createElement(tag); if(cls)n.className=cls; if(text!==undefined)n.textContent=text; return n;
}
function icon(name) {
  const ns='http://www.w3.org/2000/svg'; const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('class','icon'); svg.setAttribute('aria-hidden','true');
  const use=document.createElementNS(ns,'use'); use.setAttribute('href','#i-'+name); svg.append(use); return svg;
}
function saveUrl(url, filename) {
  const a=document.createElement('a'); a.href=url; a.download=filename || url.split('/').pop(); a.target='_blank';
  a.rel='noopener'; document.body.append(a); a.click(); a.remove();
}
function showToast(message) {
  const node=document.getElementById('offline-toast'); node.textContent=message; node.classList.add('visible');
  clearTimeout(showToast.timer); showToast.timer=setTimeout(()=>node.classList.remove('visible'),4200);
}
const offline = {
  webUrl: safeUrl,
  assetURL: fileUrl,
  editorOpen: () => false,
  siteName: () => SITE_NAME,
  renderNetwork(root, catalog, colors) {
    const stage=root.querySelector('.network-stage'), nodes=root.querySelector('#network-nodes');
    const positions=[[50,11],[76,23],[85,50],[76,77],[50,89],[24,77],[15,50],[24,23]];
    const count=catalog.institutions.length; stage.classList.toggle('network-list',count>8);
    catalog.institutions.forEach((item,index)=>{
      const node=el('button','network-node'); node.type='button'; node.dataset.institution=item.id;
      node.setAttribute('aria-label','Conocer el aporte de '+item.name);
      const angle=-Math.PI/2+index*Math.PI*2/count; const [left,top]=count===8?positions[index]:[50+35*Math.cos(angle),50+39*Math.sin(angle)];
      node.style.left=left+'%'; node.style.top=top+'%'; node.style.setProperty('--node-color',colors[item.color]||colors.navy);
      node.append(el('strong','',item.name),el('small','',item.hint||item.role)); nodes.append(node);
    });
  },
  mountResources(root, catalog, openDialog) {
    const resources=catalog.resources, grid=root.querySelector('#resources-grid'), extras=root.querySelector('#extra-resources');
    const groups=[['identidad','Identidad visual'],['trabajo','Insumos de trabajo']];
    const sizeText=item=>item.file_size ? (item.file_size/1048576).toFixed(1)+' MB' : item.kind;
    const downloadButton=item=>{const b=el('button','text-link','Descargar');b.type='button';b.append(icon('download'));b.addEventListener('click',()=>saveUrl(fileUrl(item.file),item.file.split('/').pop()));return b;};
    function preview(item){
      const path=item.preview||item.image;
      if(path){const img=el('img');img.src=fileUrl(path);img.alt='';img.loading='lazy';img.onerror=()=>{img.replaceWith(el('span','doc-cover',item.kind));};return img;}
      const cover=el('span','doc-cover'); cover.append(el('span','eyebrow',item.kind),icon('file'),el('strong','',item.title));return cover;
    }
    function card(item){
      const article=el('article','resource-card'), view=el('button','resource-visual'); view.type='button'; view.dataset.resource=item.id;
      view.setAttribute('aria-label','Consultar '+item.title); const arrow=el('span','resource-open');arrow.append(icon('external'));view.append(preview(item),arrow);
      article.append(view,el('p','resource-type',item.kind),el('h3','',item.title),el('p','',item.description),downloadButton(item));return article;
    }
    resources.filter(x=>x.group==='recursos').forEach(x=>grid.append(card(x)));
    groups.forEach(([group,label])=>{
      const matches=resources.filter(x=>x.group===group); if(!matches.length)return;
      const details=el('details','extra-files-group'),summary=el('summary');
      summary.append(el('span','',label),el('small','',matches.length+(matches.length===1?' archivo':' archivos')),icon('chevron'));details.append(summary);
      matches.forEach(item=>{const row=el('article','extra-file-row'),copy=el('div');copy.append(el('strong','',item.title),el('p','',item.description),el('small','',item.kind));
        const actions=el('div','extra-file-actions'),view=el('button','text-link','Consultar');view.type='button';view.dataset.resource=item.id;view.append(icon('external'));actions.append(view,downloadButton(item));row.append(icon('file'),copy,actions);details.append(row);});
      extras.append(details);
    });
    root.querySelectorAll('[data-resource-reference]').forEach(node=>{const item=resources.find(x=>x.id===node.dataset.resourceReference);if(item)node.dataset.resource=item.id;else node.hidden=true;});
    root.addEventListener('click',event=>{
      const control=event.target.closest('[data-resource]');if(!control)return;
      const item=resources.find(x=>x.id===control.dataset.resource);if(!item)return;
      const body=el('div','dialog-body offline-resource-body');body.append(el('p','eyebrow',item.kind),el('h2','',item.title),el('p','',item.description));
      const file=fileUrl(item.file), ext=(item.file||'').split('.').pop().toLowerCase();
      if(['mp4','webm'].includes(ext)){const v=el('video','offline-video');v.controls=true;v.preload='metadata';v.playsInline=true;v.src=file;if(item.preview)v.poster=fileUrl(item.preview);body.append(v);}
      else if(item.image||['png','jpg','jpeg','webp','svg','gif'].includes(ext)){const img=el('img','resource-image');img.src=fileUrl(item.image||item.file);img.alt=item.title;body.append(img);}
      const actions=el('div','dialog-actions'),download=el('a','button','Descargar archivo');download.href=file;download.download=(item.file||'').split('/').pop();download.append(icon('download'));actions.append(download);
      if(ext==='pdf'){const open=el('a','text-link','Abrir PDF');open.href=file;open.target='_blank';open.rel='noopener';open.append(icon('external'));actions.append(open);}
      body.append(actions);openDialog(body.outerHTML,Boolean(item.image)||['mp4','webm'].includes(ext));
    });
  },
  downloadCalendar() {
    const date=window.__siteData.agenda.date, texts=window.__siteData.texts;
    const next=new Date(Date.parse(date+'T00:00:00Z')+86400000).toISOString().slice(0,10).replaceAll('-','');
    const escape=t=>String(t||'').replace(/\\/g,'\\\\').replace(/[,;]/g,'\\$&').replace(/\r?\n/g,'\\n');
    const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Ecosistema AgriFoodTech CR//Agenda//ES','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:ecosistema-cr-'+date+'@agrifoodtech.local','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z'),'DTSTART;VALUE=DATE:'+date.replaceAll('-',''),'DTEND;VALUE=DATE:'+next,'STATUS:'+window.__siteData.agenda.status,'TRANSP:TRANSPARENT','SUMMARY:'+escape(texts['agenda.title']),'DESCRIPTION:'+escape(texts['agenda.description']),'END:VEVENT','END:VCALENDAR'];
    const blob=new Blob([lines.join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'});const objectUrl=URL.createObjectURL(blob);saveUrl(objectUrl,'Encuentro_AgriFoodTech_'+date+'.ics');
    setTimeout(()=>URL.revokeObjectURL(objectUrl),30000);showToast('Fecha descargada para tu calendario.');
  },
  missingLogosNote(institutions){const missing=institutions.filter(i=>!i.logo).map(i=>i.name);return missing.length?'<p class="logo-pending">'+missing.join(', ')+' · Logotipos por incorporar en las fichas institucionales.</p>':'';}
};

async function fetchRows(client, table, query) {
  let q=client.from(table).select(query||'*');
  const {data,error}=await q; if(error)throw new Error('Supabase · '+table+': '+error.message); return data||[];
}
async function loadSiteData(client) {
  const [institutions,components,categories,programs,programCats,instComponents,resources,agreements,agendaRows,content]=await Promise.all([
    fetchRows(client,'institutions','*'),fetchRows(client,'components','*'),fetchRows(client,'categories','*'),
    fetchRows(client,'programs','*'),fetchRows(client,'program_categories','*'),fetchRows(client,'institution_components','*'),
    fetchRows(client,'resources','*'),fetchRows(client,'agreements','*'),fetchRows(client,'agenda_items','*'),fetchRows(client,'site_content','*')
  ]);
  const institutionOrder=['meic','micitt','promotora','procomer','ina','inder','mag','sbd'];
  const liveInstitutions=institutions.filter(x=>x.is_active&&x.is_published).sort((a,b)=>institutionOrder.indexOf(a.slug)-institutionOrder.indexOf(b.slug));
  const instById=new Map(liveInstitutions.map(x=>[x.id,x]));
  const instLinks=new Map(); instComponents.forEach(x=>{if(!instLinks.has(x.institution_id))instLinks.set(x.institution_id,[]);instLinks.get(x.institution_id).push(Number(x.component_id));});
  const componentList=components.filter(x=>x.is_active).sort((a,b)=>a.display_order-b.display_order||a.id-b.id);
  const categoryList=categories.filter(x=>x.is_active).sort((a,b)=>a.display_order-b.display_order).map(x=>[x.slug,x.name]);
  const programLinkMap=new Map(); programCats.forEach(x=>{if(!programLinkMap.has(x.program_id))programLinkMap.set(x.program_id,[]);programLinkMap.get(x.program_id).push(x.category_slug);});
  const livePrograms=programs.filter(x=>x.publication_status==='published').sort((a,b)=>a.display_order-b.display_order);
  const agenda=agendaRows.filter(x=>x.publication_status==='published').sort((a,b)=>String(a.event_date||'').localeCompare(String(b.event_date||'')))[0];
  if(!agenda)throw new Error('No hay una agenda publicada en Supabase.');
  const texts={}; content.filter(x=>x.publication_status==='published').forEach(x=>texts[x.content_key]=x.content_value);
  agreements.filter(x=>x.publication_status==='published').sort((a,b)=>a.order_number-b.order_number).forEach(x=>{
    const n=x.order_number; texts[`agreement.${n}.label`]=x.label||'';texts[`agreement.${n}.title`]=x.title||'';texts[`agreement.${n}.description`]=x.description||'';texts[`agreement.${n}.status`]=x.status_label||'';
  });
  const data={
    name:SITE_NAME,updated:content.reduce((latest,x)=>String(x.updated_at||'')>latest?String(x.updated_at||''):latest,'').slice(0,10)||new Date().toISOString().slice(0,10),
    texts,logoSources:LOGO_SOURCES,
    agenda:{date:String(agenda.event_date).slice(0,10),status:(agenda.event_status||'tentative').toUpperCase()},
    institutions:liveInstitutions.map(x=>({id:x.slug,name:x.acronym||x.name,full:x.full_name||x.name,role:x.role_summary||'',color:x.brand_color||'navy',logo:x.logo_path||null,url:x.website_url||'',components:(instLinks.get(x.id)||[]).sort((a,b)=>a-b),description:x.description||'',offer:x.offer||[],pending:x.pending_note||'',hint:x.hint||''})),
    components:componentList.map(x=>({id:Number(x.id),title:x.title,short:x.short_title||x.title,color:x.color||'navy',icon:x.icon||'layers',text:x.description||'',goals:x.goals||[],result:x.expected_result||''})),
    categories:[['todas','Toda la oferta'],...categoryList],
    programs:livePrograms.filter(x=>instById.has(x.owner_institution_id)).map(x=>{
      const owner=instById.get(x.owner_institution_id),co=instById.get(x.co_owner_institution_id);
      return {id:x.slug,owner:owner.slug,co:co?(co.acronym||co.name):'',title:x.title,category:programLinkMap.get(x.id)||[],label:x.label||'',status:x.status_label||'',type:x.program_type||'',desc:x.description||'',next:x.next_step||'',url:x.official_url||'',source:x.source_name||'',audience:x.audience||''};
    }),
    resources:resources.filter(x=>x.publication_status==='published').sort((a,b)=>a.display_order-b.display_order).map(x=>({id:x.slug,title:x.title,kind:x.kind||'Recurso',description:x.description||'',group:x.group_key||'recursos',file:x.file_path||'',image:x.image_path||'',preview:x.preview_path||''}))
  };
  if(!data.institutions.length||!data.components.length||!data.programs.length||!Object.keys(texts).length)throw new Error('Supabase no devolvió todos los catálogos publicados. Verifica que ejecutaste el SQL de esquema y el seed.');
  return data;
}

async function start() {
  if(!supabaseConfigured){setStatus('Falta configurar SUPABASE_URL y SUPABASE_ANON_KEY en app.js.',true);return;}
  try {
    setStatus('Cargando información publicada…');
    const client=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
    const data=await loadSiteData(client); window.__siteData=data;
    const template=document.getElementById('site-template');
    site.replaceChildren(template.content.cloneNode(true));
    const date=new Date(data.updated+'T00:00:00');
    const dateLong=new Intl.DateTimeFormat('es-CR',{dateStyle:'long'}).format(date);
    site.querySelectorAll('[data-copy]').forEach(node=>{node.textContent=data.texts[node.dataset.copy]??'';});
    site.querySelectorAll('[data-count]').forEach(node=>{node.textContent=data[node.dataset.count]?.length??0;});
    site.querySelectorAll('img[data-asset-src]').forEach(img=>img.src=fileUrl(img.dataset.assetSrc));
    site.querySelectorAll('img[data-branding]').forEach(img=>{img.src=fileUrl('ecosistema.webp');if(img.dataset.branding==='mainLogo')img.alt=data.name;});
    site.querySelector('.brand').setAttribute('aria-label',data.name+', inicio'); document.title=data.name;
    const agendaDate=data.agenda.date, tentative=data.agenda.status==='TENTATIVE';
    const fmt=(iso,opts)=>new Intl.DateTimeFormat('es-CR',{...opts,timeZone:'UTC'}).format(new Date(iso+'T00:00:00Z'));
    const short=iso=>iso.slice(8,10)+' '+fmt(iso,{month:'short'}).replace(/\./g,'').toUpperCase()+' '+iso.slice(0,4);
    site.querySelector('[data-agenda="day"]').textContent=agendaDate.slice(8,10);
    site.querySelector('[data-agenda="month"]').textContent=fmt(agendaDate,{month:'long'}).toUpperCase();
    site.querySelector('[data-agenda="year"]').textContent=agendaDate.slice(0,4);
    site.querySelector('[data-agenda="announcement"]').textContent='Próximo encuentro · '+short(agendaDate);
    site.querySelector('#save-date').replaceChildren(icon('calendar'),document.createTextNode(tentative?'Guardar fecha tentativa':'Guardar fecha'),icon('arrow'));
    site.querySelector('[data-updated="footer"]').textContent='Actualización: '+short(data.updated);
    site.querySelector('[data-updated="stamp"]').replaceChildren(icon('check'),document.createTextNode('Fuentes consultadas · '+short(data.updated)));
    const root=site;
    window.mountEcosistema(root,data,offline);
    setStatus('');
  } catch(error) {
    console.error(error); setStatus('No se pudo cargar el micrositio. '+error.message,true);
  }
}


'use strict';
window.mountEcosistema = function mountEcosistema(root, D, offline) {
  const scope = new AbortController();
  let navObserver;
  const $ = (s, node = root) => node.querySelector(s);
  const $$ = (s, node = root) => Array.from(node.querySelectorAll(s));
  const colors = { navy:'#063c4c', teal:'#00869a', green:'#4d8738', brown:'#8e522b' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon = (name, cls = '') => `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${esc(name)}"/></svg>`;
  const external = (url, text, cls = 'text-link') => !offline.webUrl(url) ? '' : `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener">${esc(text)} ${icon('external')}</a>`;
  const institution = id => D.institutions.find(i => i.id === id);
  const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const state = { category:'todas', institution:'todas', query:'', showAll:false, component:1 };
  const dialog = $('#detail-dialog');
  let dialogTrigger = null, toastTimer;

  function toast(message) {
    clearTimeout(toastTimer);
    $('#toast').textContent = message;
    $('#toast').classList.add('show');
    toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 3800);
  }
  function openDialog(content, media = false) {
    dialogTrigger = document.activeElement;
    $('#dialog-content').innerHTML = content;
    dialog.classList.toggle('media-dialog', media);
    if (!dialog.open) dialog.showModal();
    document.body.classList.add('modal-open');
    dialog.scrollTop = 0;
  }
  function closeDialog() { dialog.close(); }
  $('.dialog-close').addEventListener('click', closeDialog);
  dialog.addEventListener('click', e => { if (e.target === dialog) { const r=dialog.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDialog(); } });
  dialog.addEventListener('close', () => { document.body.classList.remove('modal-open'); dialogTrigger?.focus({preventScroll:true}); });

  // Mobile navigation uses the same page sections as the desktop menu.
  const menuToggle = $('#menu-toggle'), mobileMenu = $('#mobile-menu');
  menuToggle.addEventListener('click', () => {
    const open = menuToggle.getAttribute('aria-expanded') !== 'true';
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menuToggle.innerHTML = icon(open ? 'close' : 'menu');
    mobileMenu.hidden = !open;
  });
  $$('#mobile-menu a').forEach(a => a.addEventListener('click', () => {
    menuToggle.setAttribute('aria-expanded','false');
    menuToggle.setAttribute('aria-label','Abrir menú');
    menuToggle.innerHTML = icon('menu');
    mobileMenu.hidden = true;
  }));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !mobileMenu.hidden) { mobileMenu.hidden=true; menuToggle.setAttribute('aria-expanded','false'); menuToggle.setAttribute('aria-label','Abrir menú'); menuToggle.innerHTML=icon('menu'); menuToggle.focus(); }
    if (e.key === '/' && !dialog.open && !['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)) { e.preventDefault(); $('#program-search').focus(); $('#oferta').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}); }
  }, {signal: scope.signal});

  offline.renderNetwork(root, D, colors);

  function renderComponent() {
    const active = D.components.find(c => c.id === state.component);
    $('#component-tabs').innerHTML = D.components.map(c => `<button type="button" role="tab" class="component-tab" id="tab-${c.id}" aria-selected="${c.id===state.component}" aria-controls="component-panel" tabindex="${c.id===state.component?0:-1}" data-component="${c.id}"><span class="tab-num">0${c.id}</span><span>${esc(c.title)}</span>${icon('external')}</button>`).join('');
    const panel = $('#component-panel');
    panel.setAttribute('aria-labelledby',`tab-${active.id}`);
    panel.style.setProperty('--component-color', colors[active.color]);
    panel.innerHTML = `<div class="panel-top">${icon(active.icon)}<span class="eyebrow">COMPONENTE 0${active.id} / ${esc(active.short)}</span></div><h3>${esc(active.title)}</h3><p>${esc(active.text)}</p><ul>${active.goals.map(g=>`<li>${icon('check')}<span>${esc(g)}</span></li>`).join('')}</ul><div class="panel-result">${icon('spark')}<span>${esc(active.result)}</span></div>`;
  }
  $('#component-tabs').addEventListener('click', e => { const b=e.target.closest('[data-component]'); if(b) { state.component=Number(b.dataset.component); renderComponent(); $(`#tab-${state.component}`).focus({preventScroll:true}); } });
  $('#component-tabs').addEventListener('keydown', e => {
    const b=e.target.closest('[data-component]'); if(!b) return;
    let n=Number(b.dataset.component);
    if(e.key==='ArrowDown'||e.key==='ArrowRight') n=n===5?1:n+1;
    else if(e.key==='ArrowUp'||e.key==='ArrowLeft') n=n===1?5:n-1;
    else if(e.key==='Home') n=1;
    else if(e.key==='End') n=5;
    else return;
    e.preventDefault();state.component=n;renderComponent();$(`#tab-${n}`).focus({preventScroll:true});
  });
  renderComponent();

  $('#institution-filter').insertAdjacentHTML('beforeend',D.institutions.map(i=>`<option value="${i.id}">${esc(i.name)}</option>`).join(''));
  function renderFilters() {
    $('#category-filters').innerHTML = D.categories.map(([id,label])=>`<button class="filter-chip" data-category="${id}" aria-pressed="${state.category===id}">${esc(label)}</button>`).join('');
  }
  function matchingPrograms() {
    const terms=normalize(state.query).split(/\s+/).filter(Boolean);
    return D.programs.filter(p => {
      const owner=institution(p.owner);
      const text=normalize([p.title,p.owner,p.co,owner.full,p.desc,p.audience,p.next,p.label,...p.category,...p.category.map(c=>D.categories.find(a=>a[0]===c)?.[1]||'')].join(' '));
      return (state.category==='todas'||p.category.includes(state.category)) && (state.institution==='todas'||p.owner===state.institution||(Boolean(p.co)&&normalize(p.co)===normalize(institution(state.institution)?.name||''))) && terms.every(t=>text.includes(t));
    });
  }
  function resetFilters(focus = false) {
    Object.assign(state,{category:'todas',institution:'todas',query:'',showAll:false});
    $('#program-search').value='';$('#institution-filter').value='todas';renderFilters();renderPrograms();
    if(focus) $('#program-search').focus();
  }
  function renderPrograms() {
    const matches=matchingPrograms();
    const filtered=state.category!=='todas'||state.institution!=='todas'||state.query.trim();
    const visible=(filtered||state.showAll)?matches:matches.slice(0,6);
    $('#results-count').innerHTML = matches.length ? `<strong>${matches.length}</strong> ${matches.length===1?'recurso encontrado':'recursos encontrados'}${visible.length<matches.length?` · mostrando ${visible.length}`:''}` : 'No encontramos recursos con estos filtros';
    $('#reset-filters').hidden=!filtered;
    $('#show-more').hidden=visible.length>=matches.length;
    $('#show-more').innerHTML=`Explorar los ${matches.length} recursos ${icon('arrow')}`;
    $('#program-grid').innerHTML=visible.length ? visible.map(p=>{
      const i=institution(p.owner);
      return `<article class="program-card" style="--card-color:${colors[i.color]}"><div class="program-card-top"><span class="owner-name">${esc(i.name)}${p.co?` <small>+ ${esc(p.co)}</small>`:''}</span><span class="status ${p.type==='closed'?'closed':p.type==='open'?'open':''}">${esc(p.status)}</span></div><p class="program-label">${esc(p.label)}</p><h3>${esc(p.title)}</h3><p class="program-desc">${esc(p.desc)}</p><div class="program-card-bottom"><button data-program="${p.id}" aria-label="Ver detalles de ${esc(p.title)}">Explorar recurso ${icon('arrow')}</button><a href="${esc(p.url)}" target="_blank" rel="noopener" aria-label="Abrir fuente oficial de ${esc(p.title)}">${icon('external')}</a></div></article>`;
    }).join('') : `<div class="empty-results">${icon('search')}<h3>Probemos con otra conexión.</h3><p>Prueba otra palabra o amplía los filtros para explorar más opciones.</p><button class="button outline" data-reset>Ver toda la oferta ${icon('arrow')}</button></div>`;
  }
  $('#category-filters').addEventListener('click',e=>{const b=e.target.closest('[data-category]');if(!b)return;state.category=b.dataset.category;state.showAll=false;renderFilters();renderPrograms();$(`[data-category="${state.category}"]`).focus({preventScroll:true});});
  $('#program-search').addEventListener('input',e=>{state.query=e.target.value;state.showAll=false;renderPrograms();});
  $('#institution-filter').addEventListener('change',e=>{state.institution=e.target.value;state.showAll=false;renderPrograms();});
  $('#reset-filters').addEventListener('click',()=>resetFilters(true));
  $('#show-more').addEventListener('click',()=>{state.showAll=true;renderPrograms();});
  $$('[data-route]').forEach(a=>a.addEventListener('click',()=>{resetFilters();state.category=a.dataset.route;renderFilters();renderPrograms();}));
  renderFilters();renderPrograms();

  function openProgram(id) {
    const p=D.programs.find(p=>p.id===id);if(!p)return;
    const i=institution(p.owner);
    openDialog(`<div class="dialog-body"><p class="eyebrow">OFERTA OFICIAL / ${esc(i.name)}${p.co?' + '+esc(p.co):''}</p><h2 id="dialog-title">${esc(p.title)}</h2><span class="status ${p.type==='closed'?'closed':p.type==='open'?'open':''}">${esc(p.status)}</span><p>${esc(p.desc)}</p><h3>¿A quién puede servirle?</h3><p>${esc(p.audience)}</p><div class="detail-block"><strong>Tu próximo paso</strong><p>${esc(p.next)}</p></div>${p.note?`<p class="context-note">${esc(p.note)}</p>`:''}<div class="dialog-actions">${external(p.url,'Consultar fuente oficial','button')}${p.extra?external(p.extra,p.id==='siec'?'Ir al SIEC':'Ver catálogo de programas'):''}</div><p class="detail-source">Fuente: ${esc(p.source)}.<br>Consulta: ${esc(D.updated)}. La institución publica los requisitos y la disponibilidad vigentes.</p></div>`);
  }
  $('#program-grid').addEventListener('click',e=>{const b=e.target.closest('[data-program]');if(b)openProgram(b.dataset.program);if(e.target.closest('[data-reset]'))resetFilters(true);});

  function logoBlock(i, cls='logo-space') {
    if(!i.logo)return `<div class="${cls}"><span class="text-identity">${esc(i.name)}<small>LOGOTIPO POR VALIDAR</small></span></div>`;
    return `<div class="${cls}${i.dark?' dark':''}"><img src="${esc(offline.assetURL(i.logo))}" alt="Logotipo oficial de ${esc(i.name)}" loading="lazy"></div>`;
  }
  $('#institution-grid').innerHTML=D.institutions.map(i=>`<button class="institution-card" style="--institution-color:${colors[i.color]}" data-institution="${i.id}" aria-label="Conocer el aporte de ${esc(i.name)}">${logoBlock(i)}<div class="institution-text"><strong>${esc(i.name)}</strong><p>${esc(i.role)}</p><span>Conocer su aporte ${icon('external')}</span></div></button>`).join('');
  function openInstitution(id) {
    const i=institution(id);if(!i)return;
    openDialog(`<div class="dialog-body"><p class="eyebrow">INSTITUCIÓN PARTICIPANTE</p>${logoBlock(i,'profile-logo')}<h2 id="dialog-title">${esc(i.full)}</h2><p>${esc(i.description)}</p><h3>Capacidades y puntos de conexión</h3><ul>${i.offer.map(o=>`<li>${icon('check')}<span>${esc(o)}</span></li>`).join('')}</ul><h3>Vinculación identificada con los componentes</h3><div class="component-chips">${i.components.map(n=>`<span>0${n} · ${esc(D.components.find(c=>c.id===n).title)}</span>`).join('')}</div><div class="detail-block"><strong>Estado de la información</strong><p>${esc(i.pending)}</p></div><div class="dialog-actions"><button class="button" data-explore-owner="${i.id}">Ver sus recursos ${icon('arrow')}</button>${external(i.url,'Sitio institucional')}</div><p class="detail-source">Los puntos de articulación se basan en la síntesis de reunión del 27 de octubre de 2026, sujeta a validación. Los recursos del catálogo incluyen su fuente oficial.</p></div>`);
  }
  root.addEventListener('click',e=>{const n=e.target.closest('[data-institution]');if(n)openInstitution(n.dataset.institution);const owner=e.target.closest('[data-explore-owner]');if(owner){const id=owner.dataset.exploreOwner;closeDialog();resetFilters();state.institution=id;$('#institution-filter').value=id;renderPrograms();$('#oferta').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}});

  offline.mountResources(root, D, openDialog);

  function downloadText(filename, content, type = 'text/plain;charset=utf-8') {
    const url=URL.createObjectURL(new Blob([content],{type}));
    const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
  }
  $('#save-date').addEventListener('click', () => offline.downloadCalendar());

  $('#open-collaboration').addEventListener('click',()=>{
    openDialog(`<div class="dialog-body"><p class="eyebrow">DE UNA NECESIDAD A UNA CONEXIÓN</p><h2 id="dialog-title">Prepara una colaboración.</h2><p>Organiza la idea y descarga una ficha para compartirla con tu enlace institucional.</p><form class="collaboration-form" id="collaboration-form"><div class="form-field"><label for="collab-name">Nombre de la iniciativa</label><input id="collab-name" name="initiative" maxlength="160" placeholder="Un nombre breve para la idea" required></div><div class="form-field"><label for="collab-component">Componente principal</label><select id="collab-component" name="component">${D.components.map(c=>`<option>${esc(c.title)}</option>`).join('')}</select></div><div class="form-field"><label for="collab-need">¿Qué necesidad podemos resolver conjuntamente?</label><textarea id="collab-need" name="need" maxlength="3000" placeholder="Describe el problema y a quién afecta" required></textarea></div><div class="form-field"><label for="collab-actors">¿Qué instituciones podrían participar y aportar?</label><textarea id="collab-actors" name="actors" maxlength="2000" placeholder="Instituciones, capacidades y recursos que podrían conectarse"></textarea></div><div class="form-field"><label for="collab-next">¿Qué necesitamos para avanzar?</label><textarea id="collab-next" name="next" maxlength="2000" placeholder="El primer paso, información o decisión necesaria"></textarea></div><p class="form-note">La ficha se prepara en tu dispositivo. Descárgala o cópiala para compartirla por el canal institucional que corresponda; completar estos campos no envía una solicitud.</p><div class="form-actions"><button class="button" type="submit">Descargar ficha ${icon('download')}</button><button class="button outline" type="button" id="copy-collaboration">Copiar ficha ${icon('copy')}</button></div></form></div>`);
    const form=$('#collaboration-form');
    const text=()=>{
      const v=new FormData(form);
      return [offline.siteName().toUpperCase(),'FICHA DE PROPUESTA DE COLABORACIÓN','',`Iniciativa: ${v.get('initiative')}`,`Componente: ${v.get('component')}`,'','1. ¿Qué necesidad podemos resolver conjuntamente?',v.get('need'),'','2. ¿Qué instituciones podrían participar y aportar?',v.get('actors')||'Por identificar.','','3. ¿Qué necesitamos para avanzar?',v.get('next')||'Por definir.','','Propuesta para valoración y articulación. No constituye una asignación de recursos ni un compromiso institucional.'].join('\n');
    };
    form.addEventListener('submit',e=>{e.preventDefault();if(!form.reportValidity())return;downloadText('Ficha_Colaboracion_Ecosistema_AgriFoodTech.txt',text());toast('Ficha descargada. Lista para compartir con tu enlace institucional.');});
    $('#copy-collaboration').addEventListener('click',async()=>{if(!form.reportValidity())return;try{await navigator.clipboard.writeText(text());toast('Ficha copiada.');}catch{toast('No fue posible copiar. Usa «Descargar ficha».');}});
  });

  $('#open-sources').addEventListener('click',()=>{
    const unique=[...new Map(D.programs.map(p=>[p.url,p])).values()];
    openDialog(`<div class="dialog-body"><p class="eyebrow">TRAZABILIDAD DE LA INFORMACIÓN</p><h2 id="dialog-title">Fuentes y créditos.</h2><p>Contenido consultado el ${esc(D.updated)}. Cada recurso permite continuar en el sitio de la entidad responsable.</p><h3>Oferta institucional</h3><div class="sources-list">${unique.map(p=>external(p.url,p.source,'source-link')).join('')}</div><h3>Información del proceso</h3><p>Síntesis de reunión del 27 de octubre de 2026, nota conceptual y piezas del ecosistema aportadas por IICA Costa Rica. La síntesis está sujeta a validación interinstitucional.</p><h3>Marcas institucionales</h3><p>Se conservan los colores y las proporciones de los archivos obtenidos de los portales institucionales. La marca IICA corresponde al archivo del micrositio AgroLINC facilitado como referencia.</p><div class="sources-list">${D.logoSources.map(([name,url])=>external(url,name,'source-link')).join('')}</div>${offline.missingLogosNote(D.institutions)}<h3>Diseño e identidad del ecosistema</h3><p>Logotipo y materiales suministrados por la coordinación del proceso. Referencias de navegación: AGRI Lab 506 y AgroLINC. La disposición visual de la red es exploratoria y no representa convenios ni una estructura de gobernanza aprobada.</p></div>`);
  });

  if('IntersectionObserver' in window){
    navObserver=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting){$$('.desktop-nav a').forEach(a=>{const active=a.getAttribute('href')==='#'+e.target.id;a.classList.toggle('is-current',active);if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});}}},{rootMargin:'-18% 0px -60% 0px'});
    $$('main>section[id]').forEach(s=>navObserver.observe(s));
  }
  return () => {
    scope.abort();
    navObserver?.disconnect();
    clearTimeout(toastTimer);
  };
};



start();
