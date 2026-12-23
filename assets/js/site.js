(function(){
'use strict';
var d=document,$=function(s,r){return (r||d).querySelector(s)},$$=function(s,r){return [].slice.call((r||d).querySelectorAll(s))};
d.documentElement.classList.add('js');
var fmt=function(n){return Math.round(n).toLocaleString('fr-FR').replace(/\u202f/g,'\u00a0')};
var KEY='industoit-mesure';
function lire(){try{return JSON.parse(sessionStorage.getItem(KEY)||'{}')}catch(e){return {}}}
function garder(o){try{sessionStorage.setItem(KEY,JSON.stringify(Object.assign(lire(),o)))}catch(e){}}
window.IT={$:$,$$:$$,fmt:fmt,lire:lire,garder:garder};

/* en-tête et menus */
var top=$('.top');if(top){var ombre=function(){top.classList.toggle('on',scrollY>8)};addEventListener('scroll',ombre,{passive:true});ombre()}
var burger=$('.burger'),mnav=$('.mnav');
function basculerMenu(o){mnav.hidden=!o;burger.setAttribute('aria-expanded',o);burger.setAttribute('aria-label',o?'Fermer le menu':'Menu');d.documentElement.classList.toggle('m-ouvert',o)}
if(burger){burger.addEventListener('click',function(){basculerMenu(mnav.hidden)});
  matchMedia('(min-width:1181px)').addEventListener('change',function(){basculerMenu(false)});
  addEventListener('pageshow',function(){basculerMenu(false)})}
var menus=$$('.nav button');
function fermer(sauf){menus.forEach(function(b){if(b!==sauf)b.setAttribute('aria-expanded','false')})}
menus.forEach(function(b){
  b.addEventListener('click',function(){var o=b.getAttribute('aria-expanded')!=='true';fermer(b);b.setAttribute('aria-expanded',o)});
});
d.addEventListener('click',function(e){if(!e.target.closest('.nav'))fermer()});
d.addEventListener('keydown',function(e){if(e.key!=='Escape')return;var o=menus.filter(function(b){return b.getAttribute('aria-expanded')==='true'})[0];fermer();if(o)o.focus();
  if(burger&&!mnav.hidden){basculerMenu(false);burger.focus()}});

/* plan de chantier */
$$('.plan').forEach(function(p){$$('.steps button',p).forEach(function(b){b.addEventListener('click',function(){
  $$('.steps button',p).forEach(function(x){x.setAttribute('aria-pressed',x===b)});p.dataset.etape=b.dataset.e})})});

/* secteurs : la photo suit la ligne */
$$('.sect').forEach(function(s){var im=$$('.sect-ph img',s),a=$$('li a',s);
  a.forEach(function(l,i){var f=function(){im.forEach(function(x,j){x.classList.toggle('on',i===j)});a.forEach(function(x,j){x.classList.toggle('on',i===j)})};
    l.addEventListener('mouseenter',f);l.addEventListener('focus',f)})});

/* cool roofing : bon candidat ? */
$$('.check').forEach(function(c){
  var v=$('.verdict',c),T=JSON.parse(c.dataset.textes);
  function calc(){var s=0,n=0,chauf=false;
    $$('.q',c).forEach(function(q){var on=$('[aria-pressed=true]',q);if(!on)return;n++;var oui=on.dataset.v==='1';s+=oui?+q.dataset.oui:+q.dataset.non;if(q.dataset.role==='chauf'&&oui)chauf=true});
    if(n<$$('.q',c).length)return;
    var k=s>=5&&!chauf?'bon':s>=2?'voir':'faible';
    v.innerHTML='<strong>'+T[k][0]+'</strong><p>'+T[k][1]+'</p>'}
  c.addEventListener('click',function(e){var b=e.target.closest('.seg button');if(!b)return;
    $$('button',b.parentNode).forEach(function(x){x.setAttribute('aria-pressed',x===b)});calc()});
});

/* adresse : suggestions de la Géoplateforme (IGN) */
var GEO='https://data.geopf.fr/geocodage/search?';
$$('form.addr').forEach(function(f){
  var i=$('input',f),ul=null,items=[],cur=-1,t,seq=0;
  function vider(){if(ul){ul.remove();ul=null}items=[];cur=-1;i.setAttribute('aria-expanded','false');i.removeAttribute('aria-activedescendant')}
  function choisir(k){var it=items[k];i.value=it.label;f._pt=it;vider();f.requestSubmit()}
  function montrer(l){vider();items=l;if(!l.length)return;ul=d.createElement('ul');ul.className='sugg';ul.id=i.id+'-l';ul.setAttribute('role','listbox');
    l.forEach(function(it,k){var li=d.createElement('li');li.id=i.id+'-'+k;li.setAttribute('role','option');li.setAttribute('aria-selected','false');li.textContent=it.label;
      li.addEventListener('mousedown',function(e){e.preventDefault();choisir(k)});ul.appendChild(li)});
    f.appendChild(ul);i.setAttribute('aria-expanded','true')}
  function viser(k){cur=(k+items.length)%items.length;$$('li',ul).forEach(function(li,j){li.setAttribute('aria-selected',j===cur)});i.setAttribute('aria-activedescendant',i.id+'-'+cur)}
  i.addEventListener('input',function(){f._pt=null;clearTimeout(t);var q=i.value.trim();if(q.length<5){vider();return}
    t=setTimeout(function(){var n=++seq;IT.geo(q,5).then(function(l){if(n===seq&&d.activeElement===i)montrer(l)}).catch(vider)},280)});
  i.addEventListener('keydown',function(e){if(!ul)return;
    if(e.key==='ArrowDown'){e.preventDefault();viser(cur+1)}else if(e.key==='ArrowUp'){e.preventDefault();viser(cur-1)}
    else if(e.key==='Enter'&&cur>-1){e.preventDefault();choisir(cur)}else if(e.key==='Escape'){e.stopPropagation();vider()}});
  i.addEventListener('blur',function(){setTimeout(vider,120)});
  f.addEventListener('submit',function(e){e.preventDefault();var q=i.value.trim();seq++;clearTimeout(t);if(!q){i.focus();return}vider();
    i.blur();if(f.dataset.vers){var o=$('.tool form.addr');$('input',o).value=q;o.dispatchEvent(new CustomEvent('adresse',{bubbles:true,detail:{q:q,pt:f._pt||null}}));$(f.dataset.vers).scrollIntoView({block:'start'})}
    else if(f.dataset.go){garder({cherche:q,pt:f._pt||null});location.href=f.dataset.go}
    else f.dispatchEvent(new CustomEvent('adresse',{bubbles:true,detail:{q:q,pt:f._pt||null}}))});
});
IT.geo=function(q,n){return fetch(GEO+new URLSearchParams({q:q,limit:n||1,autocomplete:n>1?1:0})).then(function(r){if(!r.ok)throw 0;return r.json()})
  .then(function(j){return j.features.map(function(x){return {label:x.properties.label,lon:x.geometry.coordinates[0],lat:x.geometry.coordinates[1]}})})};

/* formulaire en trois temps (sans JavaScript, tout reste visible et part en une fois) */
$$('form.form').forEach(function(f){
  var fs=$$('fieldset',f),n=0,bar=$('.prog i',f),err=$('.err',f);
  $$('.js-only',f).forEach(function(x){x.hidden=false});
  var bat=f.batiment,multi=$('.multi',f);function sites(){multi.hidden=bat.value!=='Plusieurs sites'}bat.addEventListener('change',sites);sites();
  function dire(t){$('.form-b',fs[n]).before(err);err.textContent=t;err.hidden=false}
  function voir(k,focus){n=k;fs.forEach(function(x,j){x.hidden=j!==k});bar.style.width=(k+1)/fs.length*100+'%';err.hidden=true;
    if(focus){var l=$('legend',fs[k]);l.tabIndex=-1;l.focus({preventScroll:true});var y=f.getBoundingClientRect().top;if(y<80||y>innerHeight*.6)f.scrollIntoView({block:'start'})}}
  function ok(){var bad=$$('input,select,textarea',fs[n]).filter(function(x){return !x.checkValidity()})[0];
    if(bad){bad.reportValidity();return false}
    if(n===0&&!$('input[name="besoin[]"]:checked',f)){dire('Choisissez au moins un besoin, même « Je ne sais pas encore ».');return false}
    if(n===2&&!f.email.value.trim()&&!f.telephone.value.trim()){dire('Indiquez un e-mail ou un téléphone pour que nous puissions vous répondre.');return false}
    return true}
  f.noValidate=true;
  f.addEventListener('click',function(e){if(e.target.closest('.next')){if(ok())voir(n+1,true)}else if(e.target.closest('.back'))voir(n-1,true)});
  f.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.tagName==='INPUT'&&n<fs.length-1){e.preventDefault();if(ok())voir(n+1,true)}});
  f.addEventListener('submit',function(e){if(!ok()){e.preventDefault();return}
    if(f.dataset.apercu){e.preventDefault();location.href=f.dataset.apercu}});
  function remplir(){var m=lire();if(m.surface&&f.surface){f.surface.value=m.surface;f.adresse.value=m.adresse||f.adresse.value;f.batiments.value=m.detail||'';
    var s=$('.mesure-ok',f);if(s){s.hidden=false;s.textContent='Surface reprise de votre mesure : '+fmt(m.surface)+(m.type==='facades'?' m² de façades.':' m² au sol.')}
    if(m.type==='facades'){var c=$('input[value="Nettoyage de façade"]',f);if(c)c.checked=true}}}
  remplir();d.addEventListener('mesure',function(){remplir();f.scrollIntoView({block:'start'})});
  voir(0);
});

/* barre du bas : elle s'efface quand un formulaire ou l'outil est à l'écran */
var mb=$('.mbar'),zones=$$('.ask,.tool,form.form');
if(mb&&zones.length&&'IntersectionObserver' in window){var vus=[],io=new IntersectionObserver(function(es){es.forEach(function(e){var i=vus.indexOf(e.target);if(e.isIntersecting&&i<0)vus.push(e.target);else if(!e.isIntersecting&&i>-1)vus.splice(i,1)});mb.classList.toggle('off',vus.length>0)},{rootMargin:'0px 0px -60px 0px'});zones.forEach(function(z){io.observe(z)})}

/* cookies : tout est refusé tant que le visiteur n'a pas accepté (réglage posé dans l'en-tête, avant Tag Manager) */
var ck=$('.cookies');
function choix(){try{var c=JSON.parse(localStorage.getItem('it_cookies')||'null');return c&&Date.now()-c.t<182*864e5?c.v:null}catch(e){return null}}
function montrerCk(o){ck.hidden=!o;d.documentElement.classList.toggle('ck-ouvert',o)}
function effacerCk(){var h=location.hostname.replace(/^www\./,'');try{localStorage.removeItem('it_origine')}catch(x){}
  d.cookie.split(';').forEach(function(c){var n=c.split('=')[0].trim();if(!/^(_gcl_|_ga|_gid|_fbp$|_fbc$)/.test(n))return;
    ['','; domain='+h,'; domain=.'+h].forEach(function(x){d.cookie=n+'=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'+x})})}
if(ck){
  d.addEventListener('click',function(e){var b=e.target.closest('[data-cookies]');if(!b)return;var v=b.dataset.cookies,g=v==='oui'?'granted':'denied';
    if(v==='ouvrir'){montrerCk(true);$('button',ck).focus();return}
    try{localStorage.setItem('it_cookies',JSON.stringify({v:v,t:Date.now()}))}catch(x){}
    gtag('consent','update',{ad_storage:g,ad_user_data:g,ad_personalization:g,analytics_storage:g});
    if(v==='non')effacerCk();else noter();montrerCk(false)});
  if(!choix())montrerCk(true);
}

/* origine de la visite, jointe à la demande : campagne toujours, identifiant publicitaire seulement avec accord */
function origine(){var p=new URLSearchParams(location.search),o=[];p.forEach(function(v,k){if(/^utm_/.test(k)||(choix()==='oui'&&/^(gclid|gbraid|wbraid|fbclid|msclkid)$/.test(k)))o.push(k+'='+v.slice(0,150))});return o.join(' | ')}
function noter(){var o=origine();if(o&&choix()==='oui')try{localStorage.setItem('it_origine',o)}catch(e){}}
noter();
$$('form.form').forEach(function(f){f.addEventListener('submit',function(){var g='';try{g=choix()==='oui'?localStorage.getItem('it_origine')||'':''}catch(e){}f.origine.value=origine()||g},true)});
})();
