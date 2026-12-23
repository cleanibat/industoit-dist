/* Mesure de toiture et de façades : orthophotos et BD TOPO de l'IGN (Géoplateforme, Licence Ouverte). Rien n'est chargé avant la saisie d'une adresse. */
(function(){
'use strict';
var $=IT.$,fmt=IT.fmt,NS='http://www.w3.org/2000/svg';
IT.$$('.tool').forEach(function(tool){
  var map=$('.map',tool),res=$('.res',tool),form=$('form.addr',tool),tiles,svg,msg,z=17,cx=0,cy=0,bats={},sel={},adresse='',live=false,cible=null,choisi=false,to,chargees={},enCours=0;
  var MIN=16,MAX=19,GESTE=matchMedia('(pointer:coarse)').matches?'Touchez':'Cliquez sur',INVITE=GESTE+' vos bâtiments.',mode=tool.dataset.mode||'toiture',voisins={};
  function dedans(b,x,y){return b.polys.some(function(p){return p.reduce(function(o,r){return o!==croise(r,x,y)},false)})}
  function contient(b){return dedans(b,cible.lon,cible.lat)}
  function croise(r,x,y){for(var d=false,i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>y)!==(r[j][1]>y)&&x<(r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])d=!d;return d}
  function echelle(lat){var f=lat*Math.PI/180;return [111412.84*Math.cos(f)-93.5*Math.cos(3*f),111132.95-559.82*Math.cos(2*f)+1.175*Math.cos(4*f)]}
  function haut(b){return b.hs===undefined?b.h||0:b.hs}
  /* Façades : contour x hauteur. Un mur collé à un voisin ne compte que pour la partie qui dépasse. */
  function murs(id){var b=bats[id],h=haut(b),k=echelle(b.bb[1]),m2=0,lg=0,mx=2/k[0],my=2/k[1];
    var pres=voisins[id]||(voisins[id]=Object.keys(bats).filter(function(i){var v=bats[i].bb;return v[0]<=b.bb[2]+mx&&v[2]>=b.bb[0]-mx&&v[1]<=b.bb[3]+my&&v[3]>=b.bb[1]-my}));
    b.polys.forEach(function(p){p.forEach(function(r,n){var a=0,i;
      for(i=0;i<r.length-1;i++)a+=(r[i][0]-r[0][0])*(r[i+1][1]-r[0][1])-(r[i+1][0]-r[0][0])*(r[i][1]-r[0][1]);
      var sens=(a>0?1:-1)*(n?-1:1);
      for(i=0;i<r.length-1;i++){var dx=(r[i+1][0]-r[i][0])*k[0],dy=(r[i+1][1]-r[i][1])*k[1],l=Math.hypot(dx,dy);if(!l)continue;
        var nb=Math.ceil(l/2),ex=sens*dy/l*.7/k[0],ey=-sens*dx/l*.7/k[1];
        for(var q=0;q<nb;q++){var t=(q+.5)/nb,x=r[i][0]+(r[i+1][0]-r[i][0])*t+ex,y=r[i][1]+(r[i+1][1]-r[i][1])*t+ey,cache=0;
          pres.forEach(function(v){if(dedans(bats[v],x,y))cache=Math.max(cache,v===id?1e3:haut(bats[v])||1e3)});
          if(h?cache<h:!cache){lg+=l/nb;m2+=l/nb*Math.max(0,h-cache)}}}})});
    return {m2:m2,lg:lg}}
  function px(lon,lat,zz){var s=256*Math.pow(2,zz),r=lat*Math.PI/180;return [(lon+180)/360*s,(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*s]}
  function ll(x,y,zz){var s=256*Math.pow(2,zz);return [x/s*360-180,Math.atan(Math.sinh(Math.PI*(1-2*y/s)))*180/Math.PI]}
  function aire(poly){var t=0;poly.forEach(function(r,i){var e=echelle(r[0][1]),kx=e[0],ky=e[1],s=0;
    for(var k=0;k<r.length-1;k++)s+=(r[k][0]-r[0][0])*kx*(r[k+1][1]-r[0][1])*ky-(r[k+1][0]-r[0][0])*kx*(r[k][1]-r[0][1])*ky;
    t+=(i?-1:1)*Math.abs(s)/2});return t}
  function dire(t){msg.textContent=t;msg.hidden=!t}
  function demarrer(){if(live)return;live=true;map.innerHTML='';map.classList.add('live');
    tiles=document.createElement('div');tiles.className='tiles';svg=document.createElementNS(NS,'svg');svg.setAttribute('aria-hidden','true');
    msg=document.createElement('p');msg.className='map-msg';msg.setAttribute('role','status');msg.style.margin=0;
    var zo=document.createElement('div');zo.className='zoom';zo.innerHTML='<button type="button" aria-label="Agrandir la vue">+</button><button type="button" aria-label="Élargir la vue">−</button>';
    var c=document.createElement('span');c.className='map-c';c.textContent='© IGN';
    map.append(tiles,svg,msg,zo,c);
    zo.children[0].onclick=function(){zoomer(1)};zo.children[1].onclick=function(){zoomer(-1)};
    var g=null;
    map.addEventListener('pointerdown',function(e){if(e.target.closest('.zoom')||e.button)return;g={x:e.clientX,y:e.clientY,cx:cx,cy:cy,b:false,t:e.target}});
    addEventListener('pointermove',function(e){if(!g)return;var dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.b&&Math.hypot(dx,dy)<6)return;g.b=true;map.classList.add('drag');cx=g.cx-dx;cy=g.cy-dy;dessiner()});
    addEventListener('pointerup',function(){if(!g)return;map.classList.remove('drag');if(g.b)charger();else if(g.t.dataset&&g.t.dataset.id)basculer(g.t.dataset.id);g=null});
    addEventListener('pointercancel',function(){g=null;map.classList.remove('drag')});
    addEventListener('resize',function(){dessiner()});
  }
  function zoomer(k){var n=Math.max(MIN,Math.min(MAX,z+k));if(n===z)return;var f=Math.pow(2,n-z);cx*=f;cy*=f;z=n;tiles.innerHTML='';dessiner();charger()}
  function dessiner(){var w=map.clientWidth,h=map.clientHeight,ox=cx-w/2,oy=cy-h/2,vus={};
    for(var x=Math.floor(ox/256);x<=Math.floor((ox+w)/256);x++)for(var y=Math.floor(oy/256);y<=Math.floor((oy+h)/256);y++){
      var id=z+'-'+x+'-'+y,im=tiles.querySelector('[data-t="'+id+'"]');vus[id]=1;
      if(!im){im=new Image();im.dataset.t=id;im.alt='';im.draggable=false;im.src='https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM&TILEMATRIX='+z+'&TILEROW='+y+'&TILECOL='+x;tiles.appendChild(im)}
      im.style.transform='translate('+(x*256-ox)+'px,'+(y*256-oy)+'px)'}
    IT.$$('img',tiles).forEach(function(i){if(!vus[i.dataset.t])i.remove()});
    svg.innerHTML='';
    Object.keys(bats).forEach(function(id){var b=bats[id],D='',dedans=false;
      b.polys.forEach(function(p){p.forEach(function(r){r.forEach(function(c,i){var q=px(c[0],c[1],z),X=q[0]-ox,Y=q[1]-oy;if(X>-50&&X<w+50&&Y>-50&&Y<h+50)dedans=true;D+=(i?'L':'M')+X.toFixed(1)+' '+Y.toFixed(1)});D+='Z'})});
      b.vu=dedans;if(!dedans&&!sel[id])return;
      var e=document.createElementNS(NS,'path');e.setAttribute('d',D);e.setAttribute('fill-rule','evenodd');e.setAttribute('class','bat'+(sel[id]?' on':''));e.dataset.id=id;svg.appendChild(e)});
    if(cible){var c=px(cible.lon,cible.lat,z),m=document.createElementNS(NS,'path');m.setAttribute('class','repere');m.setAttribute('d','M0 0c-8-11-11-15-11-21a11 11 0 1 1 22 0c0 6-3 10-11 21z');m.setAttribute('transform','translate('+(c[0]-ox).toFixed(1)+' '+(c[1]-oy).toFixed(1)+')');svg.appendChild(m)}
  }
  function charger(){clearTimeout(to);to=setTimeout(function(){
    var w=map.clientWidth,h=map.clientHeight,a=ll(cx-w*.65,cy+h*.65,z),b=ll(cx+w*.65,cy-h*.65,z);
    var cle=a.concat(b).map(function(v){return v.toFixed(4)}).join();if(chargees[cle])return;chargees[cle]=1;enCours++;if(!Object.keys(bats).length)dire('Recherche des bâtiments…');
    fetch('https://data.geopf.fr/wfs/ows?'+new URLSearchParams({SERVICE:'WFS',VERSION:'2.0.0',REQUEST:'GetFeature',TYPENAMES:'BDTOPO_V3:batiment',OUTPUTFORMAT:'application/json',SRSNAME:'EPSG:4326',COUNT:900,BBOX:[a[0],a[1],b[0],b[1],'EPSG:4326'].join()}))
    .then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
      j.features.forEach(function(f){var id=f.id;if(bats[id])return;var g=f.geometry,polys=g.type==='MultiPolygon'?g.coordinates:[g.coordinates],p=f.properties,m=polys.reduce(function(s,q){return s+aire(q)},0);
        if(m<40)return;var bb=[180,90,-180,-90];polys.forEach(function(q){q[0].forEach(function(c){bb=[Math.min(bb[0],c[0]),Math.min(bb[1],c[1]),Math.max(bb[2],c[0]),Math.max(bb[3],c[1])]})});bats[id]={bb:bb,polys:polys,m2:m,h:p.hauteur,an:p.date_d_apparition?+String(p.date_d_apparition).slice(0,4):null}});
      voisins={};
      if(cible&&!choisi){Object.keys(bats).forEach(function(i){if(contient(bats[i])){sel[i]=1;choisi=true}})}
      dessiner();panneau();dire(Object.keys(sel).length?'Ajoutez ou retirez un bâtiment si besoin.':Object.keys(bats).length?INVITE:'Aucun bâtiment trouvé ici. Déplacez la vue.');
    }).catch(function(){delete chargees[cle];dire('L\'IGN ne répond pas. Vous pouvez saisir la surface à la main dans le formulaire.')}).then(function(){enCours--});
  },220)}
  function basculer(id){if(sel[id])delete sel[id];else sel[id]=1;choisi=true;dire(Object.keys(sel).length?'':INVITE);dessiner();panneau()}
  function valeur(i){return mode==='facades'?murs(i).m2:bats[i].m2}
  function total(){return Object.keys(sel).reduce(function(s,i){return s+valeur(i)},0)}
  function chiffres(){var ids=Object.keys(sel),tot=total(),nb=ids.length+(ids.length>1?' bâtiments':' bâtiment'),fa=mode==='facades',sans=fa&&ids.some(function(i){return !haut(bats[i])});
    $('.tot',res).textContent=fmt(tot)+' m²';
    $('.cap',res).textContent=!ids.length?'Aucun bâtiment choisi':sans?'Indiquez la hauteur des murs pour obtenir la surface.':fa?'Façades, '+nb+', '+fmt(ids.reduce(function(s,i){return s+murs(i).lg},0))+' m de murs':'Emprise au sol, '+nb;
    IT.$$('[data-v]',res).forEach(function(e){var v=valeur(e.dataset.v);e.textContent=v||!fa?fmt(v)+' m²':haut(bats[e.dataset.v])?'0 m²':'Hauteur inconnue'});
    var go=$('.btn',res);go.disabled=!tot||sans;go.style.opacity=go.disabled?.45:1}
  function panneau(){var ids=Object.keys(sel),fa=mode==='facades',
      vus=Object.keys(bats).filter(function(i){return bats[i].vu||sel[i]}).sort(function(a,b){return (sel[b]||0)-(sel[a]||0)||bats[b].m2-bats[a].m2}).slice(0,Math.max(8,ids.length)),
      focus=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.b:null,ancien=ids.some(function(i){return bats[i].an&&bats[i].an<=1997});
    res.innerHTML='<p class="tot" aria-live="polite"></p><p class="cap"></p>';
    var ul=document.createElement('ul');ul.setAttribute('aria-label','Bâtiments visibles, du plus grand au plus petit');
    vus.forEach(function(i){var b=bats[i],li=document.createElement('li'),bt=document.createElement('button');bt.type='button';bt.dataset.b=i;bt.setAttribute('aria-pressed',!!sel[i]);
      var regle=fa&&sel[i],inf=[b.h&&!regle?'haut. '+String(b.h).replace('.',',')+' m':'',b.an&&!regle?b.an:''].filter(Boolean).join(', ');
      bt.innerHTML='<span data-v="'+i+'"></span><small>'+inf+'</small>';bt.onclick=function(){basculer(i)};li.appendChild(bt);
      if(regle){var la=document.createElement('label');la.className='haut';la.innerHTML='Hauteur <input type="number" min="1" max="100" step="0.1" inputmode="decimal"> m';
        var inp=la.children[0];inp.value=haut(b)||'';inp.oninput=function(){var v=parseFloat(inp.value);b.hs=v>0&&v<=100?v:0;chiffres()};li.className='regle';li.appendChild(la)}
      ul.appendChild(li)});
    res.appendChild(ul);
    var p=document.createElement('p');p.className='hint';
    p.textContent=ancien?'Un des bâtiments est daté de 1997 ou avant par l\'IGN : prévoyez un repérage amiante avant tous travaux.':fa?'Contour du bâtiment × hauteur. Portes et vitrages compris, murs collés à un voisin déduits. Nous vérifions pendant l\'étude.':'La surface réelle du toit dépend de la pente. Nous la vérifions pendant l\'étude.';res.appendChild(p);
    var go=document.createElement('button');go.type='button';go.className='btn';go.textContent='Joindre à ma demande';
    go.onclick=function(){IT.garder({surface:Math.round(total()),type:mode,adresse:adresse,detail:(fa?'Façades':'Toiture')+' : '+Object.keys(sel).map(function(i){var b=bats[i],h=haut(b);return (fa?Math.round(murs(i).m2)+' m² de murs, '+Math.round(murs(i).lg)+' m de contour, ':'')+Math.round(b.m2)+' m² au sol'+(h?', h '+h+' m'+(b.hs?' (saisie)':''):'')+(b.an?', '+b.an:'')}).join(' | ')});
      if($('form.form'))document.dispatchEvent(new Event('mesure'));else location.href=tool.dataset.go};
    res.appendChild(go);chiffres();
    if(focus){var r=res.querySelector('[data-b="'+focus+'"]');if(r)r.focus()}}
  function regler(m){mode=m;tool.dataset.mode=m;IT.$$('.modes button',tool).forEach(function(b){b.setAttribute('aria-pressed',b.dataset.m===m)});
    if(live)panneau();else IT.$$('[data-ex]',res).forEach(function(e){e.hidden=e.dataset.ex!==m})}
  IT.$$('.modes button',tool).forEach(function(b){b.addEventListener('click',function(){regler(b.dataset.m)})});
  function aller(pt){adresse=pt.label;cible=pt;choisi=false;demarrer();bats={};sel={};chargees={};voisins={};tiles.innerHTML='';z=map.clientWidth<600?17:17;var p=px(pt.lon,pt.lat,z);cx=p[0];cy=p[1];dessiner();panneau();charger()}
  function chercher(q,pt){if(pt)return aller(pt);IT.geo(q,1).then(function(l){if(l[0])aller(l[0]);else{demarrer();dire('Adresse introuvable. Essayez avec la rue et la commune.')}})
    .catch(function(){demarrer();dire('La recherche d\'adresse ne répond pas. Vous pouvez saisir la surface dans le formulaire.')})}
  form.addEventListener('adresse',function(e){chercher(e.detail.q,e.detail.pt)});
  var m=IT.lire();if(tool.dataset.reprise&&m.cherche){$('input',form).value=m.cherche;IT.garder({cherche:''});chercher(m.cherche,m.pt)}
});
})();
