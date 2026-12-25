/* Tiny page engine: fills a template from render() and updates only what changed. */
class DCLogic{constructor(){this.state={};this.props={}}setState(o){Object.assign(this.state,typeof o==='function'?o(this.state):o);WM.draw()}}
const WM=(()=>{let c,T,R,q=0;const get=(p,s)=>p==='true'?true:p.split('.').reduce((o,x)=>o==null?undefined:o[x],s),fill=(t,s)=>t.replace(/\{\{([\w.]+)\}\}/g,(_,p)=>get(p,s)??'');
function make(n,s,out){for(const e of n.childNodes){if(e.nodeType===3){out.append(fill(e.data,s));continue}if(e.nodeType!==1)continue;
if(e.localName==='sc-if'){if(get(e.getAttribute('value').slice(2,-2),s))make(e,s,out);continue}
if(e.localName==='sc-for'){for(const x of get(e.getAttribute('list').slice(2,-2),s)||[])make(e,{...s,[e.getAttribute('as')]:x},out);continue}
const d=e.cloneNode(false);d._h={};for(const a of [...d.attributes]){const w=a.value.match(/^\{\{([\w.]+)\}\}$/),v=w?get(w[1],s):fill(a.value,s);
if(/^on[a-z]+$/.test(a.name)&&w){d.removeAttribute(a.name);let ev=a.name.slice(2);if(ev==='change'&&d.localName!=='select'&&d.type!=='checkbox')ev='input';d._h[ev]=v}
else if(w&&(a.name==='checked'||a.name==='disabled'||a.name==='selected')){if(!v)d.removeAttribute(a.name)}
else if(a.name==='value'&&/^(input|textarea|select)$/.test(d.localName)&&d.type!=='checkbox'){d._v=v==null?'':String(v);if(d.localName!=='input'||d.type!=='range')d.removeAttribute('value')}
else d.setAttribute(a.name,v??'')}
make(e.localName==='template'?e.content:e,s,d);out.append(d)}}
const EV=['click','input','change','submit','mouseenter','focus','pointermove','pointerdown','pointerleave','keydown'];
const run=e=>{for(const k in e)delete 0};
function wire(d){d._w={};for(const k in d._h)hook(d,k);if(d._v!==undefined)d.value=d._v;for(const x of d.children)wire(x)}
function hook(d,k){if(d._w[k])return;d._w[k]=1;d.addEventListener(k,e=>d._h[k]&&d._h[k](e))}
function same(a,b){return a.nodeType===b.nodeType&&(a.nodeType===3||(a.localName===b.localName&&a.id===b.id&&(a.dataset.k||'')===(b.dataset.k||'')))}
function patch(a,b){let i=0;const B=[...b.childNodes];for(const n of B){const o=a.childNodes[i];if(o&&same(o,n)){if(o.nodeType===3){if(o.data!==n.data)o.data=n.data}else{for(const x of [...o.attributes])if(!n.hasAttribute(x.name))o.removeAttribute(x.name);for(const x of n.attributes)if(o.getAttribute(x.name)!==x.value)o.setAttribute(x.name,x.value);
o._h=n._h;o._w=o._w||{};for(const k in o._h)hook(o,k);if(o.localName!=='iframe')patch(o,n);if(n._v!==undefined){o._v=n._v;if(o.value!==n._v&&!(document.activeElement===o&&o.type!=='range'&&o._busy))o.value=n._v}}}
else{if(o)a.insertBefore(n,o);else a.append(n);if(n.nodeType===1)wire(n)}i++}while(a.childNodes.length>i)a.lastChild.remove()}
function now(){q=0;const f=document.createElement('div');make(T,c.renderVals(),f);f.normalize();patch(R,f)}
return{draw(){if(!q){q=1;queueMicrotask(now)}},start(K,props){c=new K();c.props=props||{};T=document.getElementById('t').content;R=document.getElementById('app');now();c.componentDidMount&&c.componentDidMount();return c}}})();
