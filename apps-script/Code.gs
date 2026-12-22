/** Thazhathol Family — spreadsheet-bound web app. Keep the spreadsheet private. */
const SHEET_ID='1y8UtbBMYtoCNjv7OVVQAohr3cB8uL4BZQjxLdmElmVw';
const BRANCHES=['Kunjabdulla Haji (Vendor)','Kunjippathu – Chaliyott Meethal','Kunjayisha – Puthanpurayil','Mariyam – Thattankuni','Kadeesha – Chevidammal','Thithiyumma – Edoli','Fathima – Palappoyil'];
const HEADERS={
 'Registrations':['Application ID','Submitted at','Name English','Name Malayalam','Branch','Location','WhatsApp','Email','Requested role','Contribution','Consent','Status','Reviewed by','Reviewed at','Member ID'],
 'Approved Members':['Member ID','Application ID','Name English','Name Malayalam','Branch','Email','Role','Status','Approved at'],
 'Family Tree Updates':['Request ID','Submitted at','Member ID','Action','Person ID','Branch','Name English','Name Malayalam','Parent ID','Spouse ID','Spouse English','Spouse Malayalam','Evidence / notes','Publication consent','Status','Reviewed by','Reviewed at','Applied at'],
 'Master Family Tree':['Person ID','Branch','Name English','Name Malayalam','Parent ID','Spouse ID','Spouse English','Spouse Malayalam','Source','Status','Publication consent','Updated at','Verification notes'],
 'Approval History':['Timestamp','Reviewer','Record type','Record ID','Decision','Notes']
};
function doGet(){return HtmlService.createHtmlOutputFromFile('Index').setTitle('Thazhathol Family').addMetaTag('viewport','width=device-width, initial-scale=1');}
function doPost(e){ // server-to-server proxy; native Google-hosted HTML uses api() directly
 try{const d=JSON.parse(e.postData.contents), secret=PropertiesService.getScriptProperties().getProperty('PROXY_SECRET');
  if(!secret||secret.length<32||!equal_(String(d.secret||''),secret))throw Error('Access denied.');
  return json_({ok:true,data:api(d.action,d.payload)});
 }catch(err){return json_({ok:false,error:safeError_(err)});}
}
function json_(d){return ContentService.createTextOutput(JSON.stringify(d)).setMimeType(ContentService.MimeType.JSON);}
function safeError_(e){const s=String(e.message||e);return /^(Please |Invalid |Access denied|Required |Too many |Unable |A request |Session |No approved |This |Enter |Record )/.test(s)?s:'Unable to complete this request. Please try again or contact the family committee.';}
function sh_(n){const s=SpreadsheetApp.openById(SHEET_ID).getSheetByName(n);if(!s)throw Error('Missing sheet '+n);return s;}
function rows_(n){const s=sh_(n);if(s.getLastRow()<2)return [];return s.getRange(2,1,s.getLastRow()-1,HEADERS[n].length).getDisplayValues().filter(r=>r[0]);}
function entries_(n){const s=sh_(n);if(s.getLastRow()<2)return [];return s.getRange(2,1,s.getLastRow()-1,HEADERS[n].length).getDisplayValues().map((r,i)=>({r,n:i+2})).filter(x=>x.r[0]);}
function text_(v,n){return String(v==null?'':v).trim().slice(0,n||250);}
function required_(v,n,label){const a=text_(v,n);if(!a)throw Error('Required '+label+'.');return a;}
function cell_(v){const t=String(v==null?'':v);return /^[=+\-@]/.test(t)?"'"+t:t;}
function append_(n,r){const s=sh_(n),row=s.getLastRow()+1;if(row>s.getMaxRows()){const oldMax=s.getMaxRows();const validation=s.getRange(oldMax,1,1,r.length).getDataValidations()[0];s.insertRowsAfter(oldMax,250);s.getRange(oldMax+1,1,250,r.length).setDataValidations(Array.from({length:250},()=>validation.slice()));}s.getRange(row,1,1,r.length).setValues([r.map(v=>v instanceof Date?v:cell_(v))]);}
function branch_(v,unknown){const s=text_(v,150);if(BRANCHES.includes(s)||(unknown&&s==='Unknown'))return s;throw Error('Invalid family branch.');}
function email_(v){const s=text_(v,254).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s))throw Error('Enter a valid email.');return s;}
function hash_(v){return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,v));}
function equal_(a,b){let d=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return d===0;}
function key_(p,v){return p+hash_(v);}
function lock_(fn){const l=LockService.getScriptLock();l.waitLock(15000);try{return fn();}finally{l.releaseLock();}}
function uid_(prefix){return prefix+Utilities.getUuid().replace(/-/g,'').toUpperCase();}
function limit_(key,secs,max){const c=CacheService.getScriptCache(), n=Number(c.get(key)||0);if(n>=max)throw Error('Too many requests. Please try again later.');c.put(key,String(n+1),secs);}
function branchCode_(b){const i=BRANCHES.indexOf(b);return i<0?'':('B00'+(i+1));}
function publicTree_(){
 const rows=rows_('Master Family Tree').filter(r=>r[9]==='Approved'&&r[10]==='Yes'&&r[2]&&r[3]);
 const ids=new Set(rows.map(r=>r[0]));
 return rows.map(r=>({id:r[0],branch:branchCode_(r[1]),en:r[2],ml:r[3],parent:ids.has(r[4])?r[4]:'',spouseId:ids.has(r[5])?r[5]:'',spouseEn:r[6],spouseMl:r[7]}));
}
function register_(d){
 if(d.consent!==true)throw Error('Please confirm private storage and review.');
 if(text_(d.website,100))throw Error('Invalid submission.');
 const en=required_(d.en,150,'English name'),ml=text_(d.ml,150),email=email_(d.email),branch=branch_(d.branch,true),role=text_(d.role,30);
 if(!['Founding Member','Contributor'].includes(role))throw Error('Invalid role.');
 return lock_(()=>{limit_(key_('reg:',email),3600,3);limit_('register-global',600,100);
  if(rows_('Registrations').some(r=>r[7].toLowerCase()===email&&r[2].toLowerCase()===en.toLowerCase()&&['Pending','Approved'].includes(r[11])))throw Error('A request already exists for this name and email.');
  const id=uid_('R-');append_('Registrations',[id,new Date(),en,ml,branch,text_(d.location,150),text_(d.phone,50),email,role,text_(d.notes,1000),'Yes','Pending','','','']);return {id};
 });
}
function findMember_(id,em){return rows_('Approved Members').find(r=>r[0]===id&&r[5].toLowerCase()===em&&r[7]==='Active');}
function requestCode_(d){
 const id=required_(d.memberId,80,'member ID').toUpperCase(),em=email_(d.email),k=key_('otp:',id+'|'+em);
 return lock_(()=>{limit_(key_('send:',id+'|'+em),600,2);limit_('otp-global',600,30);
  const member=findMember_(id,em);
  if(member){const u=Utilities.getUuid().replace(/-/g,'');const code=String(parseInt(u.slice(0,8),16)%1000000).padStart(6,'0');
   CacheService.getScriptCache().put(k,JSON.stringify({h:hash_(code+'|'+id+'|'+em),tries:0,expires:Date.now()+600000}),600);
   try{MailApp.sendEmail(em,'Thazhathol Family — your sign-in code','Your single-use code is '+code+'. It expires in 10 minutes. Do not share it.');}catch(err){CacheService.getScriptCache().remove(k);throw Error('Unable to send the code. Please contact the committee.');}
  }
  return {sent:true};
 });
}
function verifyCode_(d){
 const id=required_(d.memberId,80,'member ID').toUpperCase(),em=email_(d.email),code=text_(d.code,12),k=key_('otp:',id+'|'+em);
 return lock_(()=>{const c=CacheService.getScriptCache();const raw=c.get(k);if(!raw||!findMember_(id,em))throw Error('Invalid or expired code. Request a new code.');
  const a=JSON.parse(raw);if(a.expires<Date.now()){c.remove(k);throw Error('Invalid or expired code. Request a new code.');}if(a.tries>=5){c.remove(k);throw Error('Too many attempts. Request a new code.');}
  if(!equal_(a.h,hash_(code+'|'+id+'|'+em))){a.tries++;if(a.tries>=5)c.remove(k);else c.put(k,JSON.stringify(a),Math.max(1,Math.ceil((a.expires-Date.now())/1000)));throw Error('Invalid or expired code.');}
  c.remove(k);const token=Utilities.getUuid()+Utilities.getUuid();c.put(key_('session:',token),JSON.stringify({id,em}),1800);return {token};
 });
}
function session_(t){const raw=CacheService.getScriptCache().get(key_('session:',text_(t,100)));if(!raw)throw Error('Session expired. Sign in again.');const a=JSON.parse(raw);const r=findMember_(a.id,a.em);if(!r)throw Error('Session expired. Sign in again.');return r;}
function submitUpdate_(d){
 const m=session_(d.token);if(d.consent!==true)throw Error('Please confirm permission to submit these details.');
 const action=text_(d.operation,20);if(!['Add','Correction'].includes(action))throw Error('Invalid update type.');
 const b=branch_(d.branch,false),name=required_(d.en,150,'English name'),ml=required_(d.ml,150,'Malayalam name'),target=text_(d.person,80),parent=text_(d.parent,80),sid=text_(d.spouseId,80);
 const evidence=required_(d.notes,1200,'evidence or explanation');
 return lock_(()=>{session_(d.token);limit_(key_('upd:',m[0]),3600,12);const all=rows_('Master Family Tree'),map=new Map(all.map(r=>[r[0],r]));
  if(action==='Correction'&&!map.has(target))throw Error('Invalid person ID. Ask your branch representative for the correct ID.');
  if(action==='Add'&&!parent)throw Error('Required parent ID for a new descendant.');
  if(parent&&!map.has(parent))throw Error('Invalid parent ID.');
  if(sid&&!map.has(sid))throw Error('Invalid spouse ID.');
  if(action==='Correction'&&(target===parent||target===sid))throw Error('Invalid self relationship.');
  const id=uid_('U-');append_('Family Tree Updates',[id,new Date(),m[0],action,target,b,name,ml,parent,sid,text_(d.spouseEn,250),text_(d.spouseMl,250),evidence,d.publish===true?'Yes':'No','Pending','','','']);return {id};
 });
}
function api(action,payload){const d=payload||{};try{switch(action){case 'tree':return publicTree_();case 'register':return register_(d);case 'requestCode':return requestCode_(d);case 'verifyCode':return verifyCode_(d);case 'update':return submitUpdate_(d);default:throw Error('Invalid action.');}}catch(e){throw Error(safeError_(e));}}
// Administration: use only the bound private Sheet's menu. Trailing underscores prevent
// google.script.run access; the active spreadsheet/selection guard is an additional boundary.
function onOpen(){SpreadsheetApp.getUi().createMenu('Thazhathol Admin').addItem('Check setup','checkSetup_').addSeparator().addItem('Process selected registration','approveRegistration_').addItem('Process selected tree update','approveUpdate_').addToUi();}
function adminSelection_(name){const ss=SpreadsheetApp.getActiveSpreadsheet();if(!ss||ss.getId()!==SHEET_ID||ss.getActiveSheet().getName()!==name)throw Error('Open the '+name+' tab and select one data row.');const range=ss.getActiveRange();if(!range||range.getNumRows()!==1||range.getRow()<2)throw Error('Select one data row.');return {s:ss.getActiveSheet(),n:range.getRow()};}
function reviewer_(){return Session.getActiveUser().getEmail()||'Spreadsheet editor';}
function log_(type,id,decision,notes){append_('Approval History',[new Date(),reviewer_(),type,id,decision,notes||'']);}
function checkSetup_(){const ss=SpreadsheetApp.getActiveSpreadsheet();if(!ss||ss.getId()!==SHEET_ID)throw Error('Open the master Sheet.');Object.entries(HEADERS).forEach(([k,v])=>{const got=sh_(k).getRange(1,1,1,v.length).getDisplayValues()[0];if(v.some((x,i)=>x!==got[i]))throw Error('Header mismatch in '+k);});SpreadsheetApp.getUi().alert('All required sheet headers match. '+rows_('Master Family Tree').length+' genealogy records present.');}
function approveRegistration_(){const ui=SpreadsheetApp.getUi();try{const {s,n}=adminSelection_('Registrations'),r=s.getRange(n,1,1,15).getDisplayValues()[0];
 if(!r[0]||!['Approved','Rejected'].includes(r[11]))throw Error('Set Status to Approved or Rejected first.');
 if(r[13]||r[14])throw Error('This registration has already been processed.');
 if(ui.alert('Process '+r[0]+' as '+r[11]+'?',ui.ButtonSet.YES_NO)!==ui.Button.YES)return;
 const result=lock_(()=>{const current=s.getRange(n,1,1,15).getDisplayValues()[0];if(current[0]!==r[0]||current[11]!==r[11]||current[13])throw Error('Row changed. Review it again.');
 let id='',email='';if(r[11]==='Approved'){email=email_(r[7]);if(!['Founding Member','Contributor'].includes(r[8]))throw Error('Invalid role.');const existing=rows_('Approved Members').find(x=>x[1]===r[0]);id=existing?existing[0]:uid_('M-');if(!existing)append_('Approved Members',[id,r[0],r[2],r[3],r[4],email,r[8],'Active',new Date()]);}
 s.getRange(n,13,1,3).setValues([[reviewer_(),new Date(),id]]);log_('Registration',r[0],r[11],id);return {id,email};});
 if(result.id){try{MailApp.sendEmail(result.email,'Thazhathol Family — membership approved','Your registration is approved. Member ID: '+result.id+'\nUse this ID and your registered email to request a one-time code on the website.');ui.alert('Approved. Membership ID sent: '+result.id);}catch(e){ui.alert('Approved. Email failed; share this ID privately: '+result.id);}}else ui.alert('Rejection recorded.');
 }catch(e){ui.alert(String(e.message||e));}}
function approveUpdate_(){const ui=SpreadsheetApp.getUi();try{const {s,n}=adminSelection_('Family Tree Updates'),r=s.getRange(n,1,1,18).getDisplayValues()[0];
 if(!r[0]||!['Approved','Rejected'].includes(r[14]))throw Error('Set Status to Approved or Rejected first.');
 if(r[16]||r[17])throw Error('This update was already processed.');
 if(ui.alert('Process '+r[0]+' as '+r[14]+'?',ui.ButtonSet.YES_NO)!==ui.Button.YES)return;
 lock_(()=>{const now=s.getRange(n,1,1,18).getDisplayValues()[0];if(now[0]!==r[0]||now[14]!==r[14]||now[16])throw Error('Row changed. Review it again.');
 if(r[14]==='Approved'){
  const m=rows_('Approved Members').find(x=>x[0]===r[2]&&x[7]==='Active');if(!m)throw Error('Member is not active.');
  const master=sh_('Master Family Tree'),all=entries_('Master Family Tree'),map=new Map(all.map(x=>[x.r[0],x]));
  if(!['Add','Correction'].includes(r[3]))throw Error('Invalid action.');
  branch_(r[5],false);required_(r[6],150,'English name');required_(r[7],150,'Malayalam name');required_(r[12],1200,'evidence');
  const old=r[3]==='Correction'?map.get(r[4]):null;if(r[3]==='Correction'&&!old)throw Error('Invalid person ID.');
  const id=old?old.r[0]:'N-'+r[0].slice(2);if(!old&&map.has(id))throw Error('Record already applied. Check the master before retrying.');
  const parent=r[8],spouse=r[9];if(!old&&!parent)throw Error('Required parent ID.');
  if(parent&&!map.has(parent)||spouse&&!map.has(spouse)||id===parent||id===spouse)throw Error('Invalid parent or spouse relationship.');
  const seen=new Set([id]);let cur=parent;while(cur){if(seen.has(cur))throw Error('Invalid parent cycle.');seen.add(cur);cur=map.get(cur)?.r[4]||'';}
  const record=[id,r[5],r[6],r[7],parent,spouse,r[10],r[11],'Member request '+r[0],'Approved',r[13]==='Yes'?'Yes':'No',new Date(),r[12]];
  if(old)master.getRange(old.n,1,1,13).setValues([record.map(v=>v instanceof Date?v:cell_(v))]);else append_('Master Family Tree',record);
  s.getRange(n,18).setValue(new Date());
 }
 s.getRange(n,16,1,2).setValues([[reviewer_(),new Date()]]);log_('Genealogy update',r[0],r[14],r[4]);});
 ui.alert('Decision recorded. Approved records with explicit publication consent appear on the next website load.');
 }catch(e){ui.alert(String(e.message||e));}}
