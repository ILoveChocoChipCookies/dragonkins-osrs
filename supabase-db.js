/* Shared data layer for the Dragonkins site on dragonkinsosrs.com.
   Stands in for the Claude artifact database, using Supabase:
   - every visitor reads the same clan data (table "docs"), live;
   - only signed-in admins (listed in table "admins") can change board/* data and upload pictures;
   - the clan games (bingo stamps, tile race, Nella Says, team icons) stay open to players, as before.
   The publishable key below is meant to be public. Never put a secret or service_role key here. */
window.DK_WOM=10639;  /* Wise Old Man group ID */
window.DK_CHAT="";    /* Discord channel for the home page chat, as "serverId/channelId" (blank = hidden) */
window.DK_MEMORIES=window.DK_MEMORIES||[];
(function(){
if(window.claude||!window.supabase||!window.supabase.createClient)return;
var SB_URL="https://cdkcuiuodhhhmlidyamj.supabase.co";
var SB_KEY="sb_publishable_jUiUxtbgqlhuy0ShJcyEXw_NwI5WXBj";
var linkType=(/[#&?]type=(invite|recovery)/.exec(location.hash+location.search)||[])[1]||"";
var sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
window.DK_sb=sb;
window.DK_BLOB=function(id){return SB_URL+"/storage/v1/object/public/uploads/"+encodeURIComponent(id)};

var clone=function(x){return x===undefined?undefined:JSON.parse(JSON.stringify(x))};
var cache=new Map(),ready=false,failed=null,subs=new Set();
var META={fromCache:false,hasPendingWrites:false};
function snap(p){var d=cache.get(p);return{id:p.split("/").pop(),exists:d!==undefined,data:function(){return clone(d)},metadata:META}}
function inCol(p,c){return p.indexOf(c+"/")===0&&p.slice(c.length+1).indexOf("/")<0}
function colDocs(c){return Array.from(cache.keys()).filter(function(p){return inCol(p,c)}).sort().map(snap)}
function qsnap(c){var docs=colDocs(c);return{docs:docs,size:docs.length,empty:!docs.length,docChanges:function(){return[]},metadata:META}}
function fire(path){subs.forEach(function(s){if(path==null||s.match(path))try{s.fire()}catch(e){console.error(e)}})}
async function loadAll(){
 var rows=[],from=0;
 for(;;){var r=await sb.from("docs").select("path,data").order("path").range(from,from+999);if(r.error)throw r.error;rows=rows.concat(r.data||[]);if(!r.data||r.data.length<1000)break;from+=1000}
 cache.clear();rows.forEach(function(r){cache.set(r.path,r.data)});ready=true;failed=null;fire(null)}
var loading=loadAll().catch(function(e){failed=e;console.error("Dragonkins data didn't load",e);subs.forEach(function(s){s.err&&s.err(e)})});

/* live updates from other visitors */
sb.channel("docs-live").on("postgres_changes",{event:"*",schema:"public",table:"docs"},function(ev){
 var p=(ev.new&&ev.new.path)||(ev.old&&ev.old.path);if(!p)return;
 if(ev.eventType==="DELETE")cache.delete(p);else cache.set(p,ev.new.data);fire(p)
}).subscribe(function(status){if(status==="SUBSCRIBED"&&ready)loadAll().catch(function(){})});
document.addEventListener("visibilitychange",function(){if(!document.hidden&&ready)loadAll().catch(function(){})});

function sub(match,fireFn,err){var s={match:match,fire:fireFn,err:err};subs.add(s);
 loading.then(function(){if(ready)fireFn();else if(failed&&err)err(failed)});return function(){subs.delete(s)}}
async function write(p,data){var prev=cache.get(p);cache.set(p,clone(data));fire(p);
 var r=await sb.from("docs").upsert({path:p,data:data,updated_at:new Date().toISOString()});
 if(r.error){if(prev===undefined)cache.delete(p);else cache.set(p,prev);fire(p);throw{code:"permission_denied",message:r.error.message}}}
function merge(a,b){for(var k in b){var v=b[k];if(v&&typeof v==="object"&&!Array.isArray(v)&&a[k]&&typeof a[k]==="object"&&!Array.isArray(a[k]))merge(a[k],v);else a[k]=v}return a}
function doc(p){return{id:p.split("/").pop(),path:p,
 get:async function(){await loading;return snap(p)},
 set:async function(d){await write(p,clone(d))},
 update:async function(d){await loading;var cur=cache.get(p);if(cur===undefined)throw{code:"invalid_argument",message:"missing"};await write(p,merge(clone(cur),clone(d)))},
 delete:async function(){var prev=cache.get(p);cache.delete(p);fire(p);var r=await sb.from("docs").delete().eq("path",p);if(r.error){if(prev!==undefined)cache.set(p,prev);fire(p);throw{code:"permission_denied",message:r.error.message}}},
 onSnapshot:function(next,err){return sub(function(x){return x===p},function(){next(snap(p))},err)},
 collection:function(c){return collection(p+"/"+c)}}}
function collection(c){return{path:c,
 doc:function(id){return doc(c+"/"+(id||Math.random().toString(36).slice(2,12)))},
 add:async function(d){var r=this.doc();await r.set(d);return r},
 get:async function(){await loading;return qsnap(c)},
 onSnapshot:function(next,err){return sub(function(x){return inCol(x,c)},function(){next(qsnap(c))},err)}}}
var db={doc:doc,collection:collection};

/* admins: signed in, and listed in the admins table */
var adminP=null;
function checkAdmin(){adminP=(async function(){var s=(await sb.auth.getSession()).data.session;if(!s)return false;var r=await sb.rpc("is_admin");return !r.error&&r.data===true})().catch(function(){return false});return adminP}
checkAdmin();
var lastUser;
sb.auth.onAuthStateChange(function(ev,session){
 var u=session&&session.user?session.user.id:null;
 if(ev==="PASSWORD_RECOVERY"||(ev==="SIGNED_IN"&&linkType)){linkType="";setTimeout(function(){dispatchEvent(new Event("dk-setpw"))},300)}
 if(u!==lastUser){lastUser=u;checkAdmin();dispatchEvent(new Event("dk-auth"))}
});
var user={canEdit:function(){return adminP||checkAdmin()},isOwner:function(){return adminP||checkAdmin()},can:function(){return adminP||checkAdmin()}};

/* pictures go to the public "uploads" bucket; only admins can upload */
var assets={upload:async function(blob){
 var t=(blob&&blob.type)||"image/jpeg",ext={"image/png":"png","image/webp":"webp","image/gif":"gif"}[t]||"jpg";
 var id=Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,8)+"."+ext;
 var r=await sb.storage.from("uploads").upload(id,blob,{contentType:t,upsert:false});if(r.error)throw r.error;return{id:id}}};

window.claude={use:async function(n){return n==="db"?db:n==="user"?user:n==="assets"?assets:null}};
})();
