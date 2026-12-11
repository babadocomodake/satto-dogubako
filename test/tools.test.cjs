const {test}=require("node:test"), a=require("node:assert/strict"), fs=require("node:fs"),vm=require("node:vm"),{webcrypto}=require("node:crypto");
const html=fs.readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8");
const script=html.split("<script>")[1].split("</script>")[0];
class Element {
 constructor(){this.children=[];this.value="";this.textContent="";this.style={};this.classList={add(){},remove(){}};this.dataset={};}
 setAttribute(){} addEventListener(){} append(...children){this.children.push(...children);}
 replaceChildren(...children){this.children=children} querySelectorAll(){return this.children} getContext(){return null} focus(){} select(){}
}
const button=(data)=>Object.assign(new Element(),{dataset:data});
function boot(storage=new Map()){
 const ids=new Map(), get=(id)=>{if(!ids.has(id))ids.set(id,new Element());return ids.get(id);};
 get("timerPresets").children=[30,60,180].map(sec=>button({sec}));
 const tabs=["roulette","dice","timer","split"].map(tool=>button({tool}));
 const document={getElementById:get,querySelectorAll:()=>tabs,createElement:()=>new Element(),addEventListener(){}};
 vm.runInNewContext(script,{document,URLSearchParams,location:{search:""},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},crypto:webcrypto,matchMedia:()=>({matches:true}),confirm:()=>true,setTimeout:f=>f(),clearInterval(){},setInterval:()=>1,window:{},navigator:{}});
 return get;
}
test("プリセットは追加、切替、上書き、再読み込み、削除ができる",()=>{
 const storage=new Map();let e=boot(storage);
 a.equal(e("wheelPreset").children.length,2);
 e("presetName").value="休日";e("options").value="散歩\n読書";e("addPreset").onclick();
 const my=e("wheelPreset").value;a.equal(e("wheelPreset").children.length,3);
 e("options").value="散歩\nゲーム";e("saveOptions").onclick();
 e("wheelPreset").value="dinner";e("wheelPreset").onchange();a.equal(e("presetName").value,"晩ごはん");
 e("wheelPreset").value=my;e("wheelPreset").onchange();
 e=boot(storage);a.equal(e("presetName").value,"休日");a.equal(e("options").value,"散歩\nゲーム");
 e("spin").onclick();a.ok(["散歩","ゲーム"].includes(e("wheelResult").textContent));
 e("deletePreset").onclick();a.equal(e("wheelPreset").children.length,2);
 e("deletePreset").onclick();a.equal(e("wheelPreset").children.length,1);a.equal(e("deletePreset").disabled,true);
});
test("同名の追加や不足する候補は保存せず、旧形式を引き継ぐ",()=>{
 const storage=new Map([["satto-wheel-v1",JSON.stringify(["姫路","大阪"])]]);
 const e=boot(storage);a.equal(e("presetName").value,"これまでの候補");a.equal(e("options").value,"姫路\n大阪");
 e("addPreset").onclick();a.match(e("optionError").textContent,/同じ名前/);
 e("presetName").value="新規";e("options").value="1件だけ";e("addPreset").onclick();a.match(e("optionError").textContent,/2〜20件/);
 a.equal(e("wheelPreset").children.length,2);
});
test("サイコロ、タイマー、端数つき割り勘は引き続き動く",async()=>{
 const e=boot();e("roll").onclick();a.match(e("diceResult").textContent,/^[1-6] が出ました$/);
 e("timerPresets").children[0].onclick();a.equal(e("clock").textContent,"00:30");
 e("timerToggle").onclick();a.equal(e("timerState").textContent,"一時停止中");e("timerReset").onclick();
 for(const [k,v] of Object.entries({bill:"10,800",people:"4",fixedAmount:"2000",unit:"100",remainderMode:"last"}))e(k).value=v;
 e("fixedOn").checked=true;e("splitForm").onsubmit({preventDefault(){}});
 a.deepEqual(e("payRows").children.map(x=>x.children[1].textContent),["2,000円","2,900円","2,900円","3,000円"]);
 await e("copySplit").onclick();a.ok(e("manualCopy").value.includes("合計：10,800円"));
});
test("外部リソースや外部データ送信に依存しない",()=>{
 a.doesNotMatch(html,/<(?:script|img|iframe|link)\b[^>]*\b(?:src|href)\s*=/i);
 a.doesNotMatch(html,/\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(/);
});

