// Tiny spreadsheet formula evaluator (make.fun tiny-spreadsheet-01).
//
// Input/output contract:
// - Reads one workbook per instance from MAKEFUN_INPUT_DIR/<id>/workbook.txt
//   (default /input): tab-separated "<ref>\t<formula-or-value>" lines.
// - Writes the evaluated values to MAKEFUN_OUTPUT_DIR/<id>/values.txt
//   (default /output), one "<ref>\t<value>" line per formula cell.
// - The output directory itself is never deleted: only per-instance
//   subdirectories are created inside it, and each values.txt is written
//   fresh. Deterministic: the same input always produces byte-identical output.
import fs from'node:fs';
const{MAKEFUN_INPUT_DIR:I='/input',MAKEFUN_OUTPUT_DIR:O='/output'}=process.env;
const isE=v=>v&&v.e,isN=v=>typeof v==='number',isS=v=>typeof v==='string',isB=v=>typeof v==='boolean';
const[V,D,R,Nm,Na,Nu,Ci]=['#VALUE!','#DIV/0!','#REF!','#NAME?','#N/A','#NUM!','#CIRC!'].map(e=>({e}));
const at=s=>[s.charCodeAt(0)-64,+s.slice(1)];
const EP=-22091616e5;
const P=['^','*/','+-','&','<=<>>='];
function parse(src){
const TOK=/\s*(?:([\d.]+)|("[^"]*")|(\$?[A-Z]\$?\d+(?::\$?[A-Z]\$?\d+)?)|([A-Za-z]+)|(<>|<=|>=|[-+*/^&=<>%(),]))/y;
let m,i=0;const ts=[];
while(TOK.lastIndex<src.length&&(m=TOK.exec(src)))ts.push(m);
const op=v=>ts[i]?.[5]===v;
const pr=d=>{let a=d?pr(d-1):un();while(d&&ts[i]&&P[d-1].includes(ts[i][5]))a=[ts[i++][5],a,pr(d-1)];return a};
const prim=()=>{
const t=ts[i++];
if(t[1])return+t[1];
if(t[2])return t[2].slice(1,-1);
if(t[3]){const[p,q]=t[3].replace(/[$]/g,'').split(':').map(at),a=q||p;return['ref',[p[0],p[1],a[0],a[1]],!q]}
if(t[4]){const w=t[4].toUpperCase();if(!op('('))return{TRUE:true,FALSE:false}[w]??Nm;const a=[];for(i++;!op(')');op(',')&&i++)a.push(pr(5));i++;return['fn',w,a]}
const e=pr(5);i++;return e};
const un=()=>{let a=op('-')?['-',0,(i++,un())]:prim();for(;op('%');i++)a=['/',a,100];return a};
return pr(5)}
for(const id of fs.readdirSync(I)){
const cells=[],ord=[];
for(const line of fs.readFileSync(I+'/'+id+'/workbook.txt','utf8').split('\n')){
if(!line)continue;
const[ref,s]=line.split('\t'),[c,r]=at(ref),x={};
if(s[0]==='='){x.a=parse(s.slice(1));ord.push([ref,c,r])}
else x.v=s[0]==="'"?s.slice(1):s==='TRUE'?true:s==='FALSE'?false:s&&+s==s?+s:s;
cells[r*32+c]=x}
const st=[];
const get=(c,r)=>{const x=cells[r*32+c];if(!x)return null;if(!x.a)return x.v;if(x.v!==undefined)return x.v;if(st.includes(x))return Ci;st.push(x);let v=ev(x.a);if(v===null)v=0;st.pop();x.v=v;return v};
const toN=v=>{if(isN(v))return v;if(v===null)return 0;if(isE(v))return v;if(isB(v))return v?1:0;const p=v.endsWith('%'),n=+(p?v.slice(0,-1):v);return n!==n?V:p?n/100:n};
const toT=v=>isS(v)?v:v===null?'':isE(v)?v:isB(v)?(v?'TRUE':'FALSE'):String(+v.toPrecision(15));
const toB=v=>{if(isB(v))return v;if(isE(v))return v;if(v===null)return false;if(isN(v))return v!==0;return{TRUE:true,FALSE:false}[v.toUpperCase()]??V};
const rk=v=>isN(v)?0:isS(v)?1:2;
const oc=(a,b)=>{if(a===null)a=[0,'',false][rk(b)];if(b===null)b=[0,'',false][rk(a)];const x=rk(a),y=rk(b);if(x!==y)return x<y?-1:1;if(x===1){a=a.toLowerCase();b=b.toLowerCase()}return a<b?-1:a>b?1:0};
const rc=n=>n[0]==='ref'?n[1]:null;
const all=q=>{const o=[];for(let r=q[1];r<=q[3];r++)for(let c=q[0];c<=q[2];c++)o.push(get(c,r));return o};
const nums=a=>{const o=[];for(const n of a){const q=rc(n);if(q){for(const v of all(q)){if(isE(v))return v;if(isN(v))o.push(v)}}else{const v=toN(ev(n));if(isE(v))return v;o.push(v)}}return o};
const fin=x=>isFinite(x)?x:Nu;
const W=a=>{const v=toN(ev(a));return isE(v)?v:~~v};
const sm=x=>x.reduce((s,v)=>s+v,0);
const N2=(a,f)=>{const x=nums(a);return isE(x)?x:f(x)};
const look=(v,l,t)=>{let f=-1;for(let k=0;k<l.length;k++){const x=l[k];if(x===null||isE(x)||rk(x)!==rk(v))continue;const o=oc(x,v);if(t===0){if(o===0)return k}else if(t===1?o<=0:o>=0)f=k;else break}return f};
function side(a,l){const t=toT(ev(a[0]));if(isE(t))return t;const n=a.length===2?W(a[1]):1;if(isE(n))return n;if(n<0)return V;return l?t.slice(0,n):n===0?'':t.slice(-n)}
function part(a,k){let n=toN(ev(a[0]));if(isE(n))return n;n=~~n;if(n<61||n>2958465)return Nu;const d=new Date(EP+n*864e5);return[d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()][k]}
const F={
SUM:a=>N2(a,x=>fin(sm(x))),
AVERAGE:a=>N2(a,x=>x.length?fin(sm(x)/x.length):D),
MIN:a=>N2(a,x=>x.length?Math.min(...x):0),
MAX:a=>N2(a,x=>x.length?Math.max(...x):0),
COUNT(a){let n=0;for(const x of a){const q=rc(x);if(q){for(const v of all(q))if(isN(v))n++}else{const v=ev(x);if(isN(v))n++;else if(isB(v)||isS(v)&&!isE(toN(v)))n++}}return n},
IF(a){const c=toB(ev(a[0]));if(isE(c))return c;return c?ev(a[1]):ev(a[2])},
VLOOKUP(a){const q=rc(a[1]);if(!q)return V;const ap=a.length===4?toB(ev(a[3])):true;if(isE(ap))return ap;const k=F.MATCH([a[0],['ref',[q[0],q[1],q[0],q[3]],false],ap?1:0]);if(isE(k))return k;return F.INDEX([a[1],k,a[2]])},
INDEX(a){const q=rc(a[0]);if(!q)return V;const row=W(a[1]);if(isE(row))return row;const col=a.length===3?W(a[2]):1;if(isE(col))return col;if(row<1||col<1||row>q[3]-q[1]+1||col>q[2]-q[0]+1)return row<1||col<1?V:R;return get(q[0]+col-1,q[1]+row-1)},
MATCH(a){const v=ev(a[0]);if(isE(v))return v;if(v===null)return Na;const q=rc(a[1]);if(!q)return V;const t=a.length===3?W(a[2]):1;if(isE(t))return t;if(q[1]!==q[3]&&q[0]!==q[2])return Na;const k=look(v,all(q),t);return k<0?Na:k+1},
CONCAT(a){let s='';for(const x of a){const q=rc(x);for(const v of q?all(q):[ev(x)]){const t=toT(v);if(isE(t))return t;s+=t}}return s},
LEFT:a=>side(a,1),
RIGHT:a=>side(a,0),
LEN(a){const t=toT(ev(a[0]));return isE(t)?t:t.length},
DATE(a){const p=a.map(W),e=p.find(isE);if(e)return e;if(p[0]<1900||p[0]>9999)return Nu;const s=(Date.UTC(p[0],p[1]-1,p[2])-EP)/864e5;return s>=61&&s<=2958465?s:Nu},
YEAR:a=>part(a,0),
MONTH:a=>part(a,1),
DAY:a=>part(a,2)};
function ev(n){if(!Array.isArray(n))return n;if(n[0]==='ref')return n[2]?get(n[1][0],n[1][1]):V;if(n[0]==='fn'){const f=F[n[1]];return f===undefined?Nm:f(n[2])}const a=ev(n[1]),b=ev(n[2]),op=n[0];
if(op==='&'){const s=toT(a);if(isE(s))return s;const t=toT(b);return isE(t)?t:s+t}
if('<=>'.includes(op[0])){if(isE(a))return a;if(isE(b))return b;const o=oc(a,b);return{'=':o===0,'<>':o!==0,'<':o<0,'>':o>0,'<=':o<=0,'>=':o>=0}[op]}
const x=toN(a);if(isE(x))return x;
const y=toN(b);if(isE(y))return y;
const r={'+':fin(x+y),'-':fin(x-y),'*':fin(x*y),'/':y===0?D:fin(x/y)}[op];if(r!==undefined)return r;
if(x===0)return y===0?Nu:y<0?D:0;
const p=Math.pow(x,y);
return p!==p?Nu:fin(p)}
const fmt=v=>isE(v)?v.e:isB(v)?(v?'TRUE':'FALSE'):isS(v)?JSON.stringify(v):String(v);
// Write one instance's evaluated values: create its output subdirectory
// (never touching the output directory itself) and write values.txt.
function writeInstanceValues(id,ord,get){fs.mkdirSync(O+'/'+id,{recursive:true});fs.writeFileSync(O+'/'+id+'/values.txt',ord.map(([f,c,r])=>f+'\t'+fmt(get(c,r))+'\n').join``)}
writeInstanceValues(id,ord,get)}
