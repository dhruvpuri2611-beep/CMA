/* Runs on GitHub every half hour. Reads two small documents the app keeps for each account
   (reminder settings and a ten-day summary) and sends what is due through Firebase. */
const admin=require("firebase-admin"),N=require("../nudges.js");
const raw=process.env.FIREBASE_SERVICE_ACCOUNT;
if(!raw){console.error("The secret FIREBASE_SERVICE_ACCOUNT is missing: repository Settings > Secrets and variables > Actions.");process.exit(1);}
let key;try{key=JSON.parse(raw);}catch(e){console.error("FIREBASE_SERVICE_ACCOUNT must be the full text of the .json key file.");process.exit(1);}
admin.initializeApp({credential:admin.credential.cert(key)});
const TEST=process.env.TEST==="true",GONE=["messaging/registration-token-not-registered","messaging/invalid-registration-token","messaging/invalid-argument"];
async function run(db,fcm,clock){
  for(const user of await db.doc("data/users").listCollections()){
    const base=user.doc("nodal").collection("items"),[a,b,c]=await Promise.all(["notify","status","sent"].map(x=>base.doc(x).get()));
    const n=a.exists?a.data():null;if(!n||!n.on)continue;const tk=Object.entries(n.tokens||{}).filter(([,v])=>v&&v.t);if(!tk.length)continue;
    const st=b.exists?b.data():{},at=N.now(n.tz,clock),old=c.exists?c.data():{},sent=old.d===at.d?old.ids||{}:{};
    const list=TEST?[{id:"test",cat:"test",x:{}}]:N.due(n,st,at,sent);
    for(const it of list){const m=N.write(it.cat,it.x,n.tones,at.d+it.id);
      const r=await fcm.sendEachForMulticast({tokens:tk.map(x=>x[1].t),data:{title:m.title,body:m.body,tag:it.id,go:m.link},webpush:{headers:{Urgency:"high",TTL:"10800"}}});
      const dead={};r.responses.forEach((x,i)=>{if(!x.success){console.log("  not delivered:",x.error&&x.error.code);if(x.error&&GONE.includes(x.error.code))dead[tk[i][0]]=null;}});
      if(Object.keys(dead).length)await base.doc("notify").set({tokens:dead},{merge:true});
      if(it.id!=="test"&&r.successCount)sent[it.id]=true;console.log(`${at.d} ${it.id}: ${r.successCount} of ${tk.length} devices`);}
    if(!TEST)await base.doc("sent").set({d:at.d,ids:sent,at:Date.now()});}
}
module.exports=run;
if(require.main===module)run(admin.firestore(),admin.messaging()).catch(e=>{console.error(e);process.exit(1);});
