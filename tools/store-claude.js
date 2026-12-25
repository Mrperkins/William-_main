/* Storage when the portal runs inside Claude: its private database and the connected Gmail. */
const STORE=(()=>{let db;return{kind:'claude',async open(){db=window.claude&&await claude.use('db');return !!db},
sub(c,ok,bad){db.collection(c).onSnapshot(s=>ok(s.docs.map(d=>({...JSON.parse(JSON.stringify(d.data())),id:d.id})),s.metadata&&s.metadata.fromCache),bad)},
set:(p,d)=>db.doc(p).set(d),up:(p,d)=>db.doc(p).update(d),del:p=>db.doc(p).delete(),
async send(m){const mcp=await claude.use('mcp');if(!mcp)throw Error('Gmail is not connected in Claude.');await mcp.callTool('Gmail','send_message',{to:[m.to],subject:m.subject,body:m.body})}}})();
