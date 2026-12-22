const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const dom=new Map();
function el(id){if(!dom.has(id))dom.set(id,{id,style:{},hidden:false,innerHTML:'',textContent:'',value:'',dataset:{},elements:{person:{},parent:{}},setAttribute(){},removeAttribute(){},classList:{toggle(){}},querySelector:()=>el('child'),scrollIntoView(){}});return dom.get(id)}
const mockData=[{id:'B001',branch:'B001',en:'Mock ancestor',ml:'പരീക്ഷണം',parent:'',spouseEn:'Mock spouse',spouseMl:'ജീവിതപങ്കാളി'},{id:'P1',branch:'B001',en:'Mock child',ml:'മകൻ',parent:'B001'}];
const c=vm.createContext({console,document:{getElementById:el,documentElement:{lang:'en'},querySelectorAll:()=>[],addEventListener(){}},window:{THAZHATHOL_REGISTRATION_OPEN:true,addEventListener(){},scrollTo(){}},location:{hash:'',protocol:'http:'},history:{replaceState(){}},localStorage:{getItem:()=>null,setItem(){}},fetch:async()=>({headers:{get:()=> 'application/json'},json:async()=>({ok:true,data:mockData})})});
vm.runInContext(fs.readFileSync('website/app.js','utf8'),c);
(async()=>{await new Promise(r=>setImmediate(r));assert.match(el('headline').innerHTML,/Eleven Generations/);assert.equal((el('tree').innerHTML.match(/class="branch"/g)||[]).length,7);
 for(const page of ['heritage','tree','directory','records','community','register','update']){vm.runInContext('go("'+page+'")',c);assert.ok(el('pageExtra').innerHTML.length>50, page);}
 vm.runInContext('go("tree");',c);assert.match(el('pageExtra').innerHTML,/Mock ancestor/);assert.match(el('pageExtra').innerHTML,/Mock child/);assert.match(el('pageExtra').innerHTML,/Mock spouse/);
 vm.runInContext('go("directory");',c);el('search').value='child';vm.runInContext('results()',c);assert.match(el('results').innerHTML,/Mock child/);assert.doesNotMatch(el('results').innerHTML,/Mock ancestor/);
 vm.runInContext('go("register");',c);assert.match(el('pageExtra').innerHTML,/Founding Member/);assert.match(el('pageExtra').innerHTML,/Contributor/);
 vm.runInContext('go("update");',c);assert.match(el('pageExtra').innerHTML,/Approved member sign-in/);vm.runInContext('token="mock";showPage();',c);assert.match(el('pageExtra').innerHTML,/Submit genealogy update/);
 vm.runInContext('l="ml";render();go("tree");',c);assert.match(el('headline').innerHTML,/പതിനൊന്ന്/);assert.match(el('pageExtra').innerHTML,/പരീക്ഷണം/);assert.doesNotMatch(el('pageExtra').innerHTML,/Mock ancestor/);
 console.log('PASS: all page render branches, 7 branch cards, language separation, tree child/spouse nesting, directory search, founding/contributor choices, signed-in update UI (DOM simulation).');
})().catch(e=>{console.error(e);process.exit(1)});
