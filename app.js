'use strict';
const $=id=>document.getElementById(id);
let cache={},all=[],pool=[],session=[],idx=0,ok=0,bad=0,wrongRound=[],round=0,locked=false,active=false,sessionMode='E2C',firstResult='',autoReview=true,sourceLabel='';
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
let wrong=read('vt_wrong',[]);if(!Array.isArray(wrong))wrong=[];
let history=read('vt_history',[]);if(!Array.isArray(history))history=[];
let stats=read('vt_stats',[]);if(!Array.isArray(stats))stats=[];stats=stats.filter(r=>r&&r.total>0&&r.correct>=0);
let words=read('vt_words',{});if(!words||typeof words!=='object'||Array.isArray(words))words={};
function record(it,correct){const k=key(it),e=words[k]||(words[k]={w:it.word,d:it.definition,i:it.ipa||'',r:0,x:0,t:0});if(correct)e.r++;else e.x++;e.t=Date.now()}
function weakList(){return Object.values(words).filter(e=>e.x>0).sort((a,b)=>b.x-a.x||(a.r/(a.r+a.x))-(b.r/(b.r+b.x))).map(e=>({word:e.w,definition:e.d,ipa:e.i}))}
function persist(){try{localStorage.setItem('vt_words',JSON.stringify(words));localStorage.setItem('vt_wrong',JSON.stringify(wrong));localStorage.setItem('vt_history',JSON.stringify(history));localStorage.setItem('vt_stats',JSON.stringify(stats))}catch{$('storageNote').textContent='瀏覽器無法保存紀錄；關閉頁面後可能遺失。'}}
function key(x){return x.word+'|'+x.definition}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function unique(a){return [...new Map(a.map(x=>[key(x),x])).values()]}
function syncWrong(){ $('review').textContent=`錯題本（${wrong.length}）`;$('review').disabled=!wrong.length}
function info(){const p=cache[$('level').value]||[];$('poolInfo').textContent=`可練習 ${p.length} 個詞條 · 本次抽題不重複`+($('level').value.startsWith('L6 高頻必會')?'。精選依閱讀實用性挑選，非歷屆出題頻率排名。':'')}
function weakLimit(){const n=Number($('weakLimit')?.value);return [50,75,100].includes(n)?n:50}
function start(review=false){if(active&&!confirm('重新開始會結束這次測驗，要繼續嗎？'))return;
 pool=review==='weak'?weakList().slice(0,weakLimit()):review?unique(wrong):cache[$('level').value]||[];if(!pool.length)return;
 session=shuffle(pool).slice(0,review==='weak'||$('count').value==='all'?pool.length:Number($('count').value));sessionMode=$('mode').value;autoReview=$('auto').checked;sourceLabel=review==='weak'?`累計錯最多 ${weakLimit()} 字`:review?'錯題本':$('level').value;round=0;firstResult='';active=true;beginRound();}
function beginRound(){idx=0;ok=0;bad=0;wrongRound=[];$('summary').textContent='';render()}
function answerText(x){return sessionMode==='E2C'?x.definition:x.word}
function render(){const it=session[idx];locked=false;$('stage').textContent=round?`錯題複習 · 第 ${round} 輪`:`${sourceLabel} · 首次測驗`;
 $('progressText').textContent=`${idx+1} / ${session.length}`;$('score').textContent=`答對 ${ok} · 答錯 ${bad}`;$('progress').value=idx/session.length*100;
 $('prompt').textContent=sessionMode==='E2C'?it.word:it.definition;$('ipa').textContent=sessionMode==='E2C'?(it.ipa||''):'';
 $('feedback').textContent='';$('choices').replaceChildren();$('next').classList.add('hidden');$('reveal').classList.remove('hidden');$('spellForm').classList.toggle('hidden',sessionMode!=='SPELL');$('spelling').value='';$('spelling').disabled=false;$('spellForm').querySelector('button').disabled=false;
 if(sessionMode==='SPELL'){$('spelling').focus();return}
 const correct=answerText(it);const seen=new Set([correct]);const candidates=shuffle([...pool,...all]).filter(x=>{const t=answerText(x);if(x.word===it.word||seen.has(t))return false;seen.add(t);return true}).slice(0,3);
 shuffle([it,...candidates]).forEach((x,i)=>{const b=document.createElement('button');b.className='choice';b.textContent=`${i+1}. ${answerText(x)}`;b.dataset.answer=answerText(x);b.onclick=()=>grade(answerText(x)===correct,b);$('choices').append(b)})}
function grade(correct,button){if(!active||locked)return;locked=true;const it=session[idx];record(it,correct);if(correct){ok++;wrong=wrong.filter(x=>key(x)!==key(it))}else{bad++;wrongRound.push(it);wrong=unique([...wrong,it]);if(button)button.classList.add('wrong')}
 for(const b of $('choices').children){b.disabled=true;if(b.dataset.answer===answerText(it))b.classList.add('correct')}
 $('spelling').disabled=true;$('spellForm').querySelector('button').disabled=true;$('feedback').textContent=`${correct?'✓ 答對了':'✕ 已記入錯題'}　${it.word} ${it.ipa||''} — ${it.definition}`;
 $('score').textContent=`答對 ${ok} · 答錯 ${bad}`;$('progress').value=(idx+1)/session.length*100;$('reveal').classList.add('hidden');$('next').classList.remove('hidden');$('next').textContent=idx+1===session.length?'完成本輪 →':'下一題 →';persist();syncWrong()}
function finish(){const rate=Math.round(ok/session.length*100);if(!round){firstResult=`首次測驗：${session.length} 題，答對 ${ok} 題，正確率 ${rate}%。`;history.unshift({date:new Date().toLocaleString('zh-TW'),text:firstResult});history=history.slice(0,20);stats.push({t:Date.now(),scope:sourceLabel,mode:sessionMode,total:session.length,correct:ok});stats=stats.slice(-300);persist();showHistory()}
 if(wrongRound.length&&autoReview){const n=wrongRound.length;round++;session=shuffle(wrongRound);beginRound();$('feedback').textContent=`上一輪還有 ${n} 題不熟，現在開始複習。${firstResult}`;return}
 active=false;$('prompt').textContent=wrongRound.length?'這一輪完成了。':'這次的單字都答對了！';$('ipa').textContent='';$('choices').replaceChildren();$('spellForm').classList.add('hidden');$('next').classList.add('hidden');$('reveal').classList.add('hidden');$('feedback').textContent='';$('summary').textContent=firstResult+(round?` 已完成 ${round} 輪錯題複習。`:'')+(wrongRound.length?` 還有 ${wrongRound.length} 題留在錯題本。`:' 可以開始下一次練習。');}
function showHistory(){$('history').textContent=history.length?`最近測驗 · ${history[0].date} · ${history[0].text}`:'題庫來源：你上傳的大考中心詞彙表。'}
$('start').onclick=()=>start();$('review').onclick=()=>start(true);$('level').onchange=info;
$('next').onclick=()=>{if(!locked)return;if(idx+1===session.length)finish();else{idx++;render()}};
$('reveal').onclick=()=>grade(false);
$('spellForm').onsubmit=e=>{e.preventDefault();if(!$('spelling').value.trim())return;const ans=$('spelling').value.trim().toLowerCase();const word=session[idx].word.toLowerCase();const variants=[word,...word.split('/'),word.replace(/\([^)]*\)/g,'')];grade(variants.includes(ans))};
function tab(name){for(const [v,b,n] of [['quizView','quizTab','quiz'],['rootsView','rootsTab','roots'],['statsView','statsTab','stats'],['wordsView','wordsTab','words']]){$(v).classList.toggle('hidden',n!==name);$(b).classList.toggle('active',n===name)}if(name==='stats')renderStats();if(name==='words')renderWords()}
$('quizTab').onclick=()=>tab('quiz');$('rootsTab').onclick=()=>tab('roots');$('statsTab').onclick=()=>tab('stats');$('wordsTab').onclick=()=>tab('words');
/* ===== 累計錯題 ===== */
function renderWords(){const sort=$('wordSort').value,onlyWrong=$('wordOnlyWrong').checked;
 let list=Object.values(words).filter(e=>e.r+e.x>0&&(!onlyWrong||e.x>0));
 const total=Object.values(words).reduce((s,e)=>s+e.r+e.x,0),totalWrong=Object.values(words).reduce((s,e)=>s+e.x,0);
 const rate=e=>e.x/(e.r+e.x);
 list.sort(sort==='rate'?(a,b)=>rate(b)-rate(a)||b.x-a.x:sort==='recent'?(a,b)=>b.t-a.t:(a,b)=>b.x-a.x||rate(b)-rate(a));
 const chips=[['練習過的單字',Object.keys(words).length+' 字'],['累計作答',total+' 題'],['累計答錯',totalWrong+' 題'],['累計正確率',total?Math.round((total-totalWrong)/total*100)+'%':'—']];
 $('wordChips').replaceChildren(...chips.map(([k,v])=>{const e=document.createElement('span');e.className='stat';e.textContent=`${k} ${v}`;return e}));
 $('wordEmpty').classList.toggle('hidden',list.length>0);$('wordTable').classList.toggle('hidden',!list.length);$('wordClear').classList.toggle('hidden',!Object.keys(words).length);
 $('wordPractice').disabled=!weakList().length;
 const table=$('wordTable');table.replaceChildren();
 const head=table.createTHead().insertRow();[['#',1],['單字'],['中文'],['答對',1],['答錯',1],['錯誤率',1],['最近練習']].forEach(([t,n])=>{const th=document.createElement('th');th.textContent=t;if(n)th.className='num';head.append(th)});
 const body=table.createTBody();
 list.slice(0,100).forEach((e,i)=>{const tr=body.insertRow();[i+1,e.w,e.d,e.r,e.x,Math.round(rate(e)*100)+'%',new Date(e.t||0).toLocaleDateString('zh-TW')].forEach((t,j)=>{const td=tr.insertCell();td.textContent=t;if(j===0||(j>=3&&j<=5))td.className='num';if(j===2)td.style.whiteSpace='normal'})})}
$('wordSort').onchange=$('wordOnlyWrong').onchange=renderWords;
$('wordPractice').onclick=()=>{tab('quiz');start('weak')};
$('wordClear').onclick=()=>{if(!Object.keys(words).length||!confirm('要清除所有單字累計紀錄嗎？此動作無法復原（錯題本與成績統計不受影響）。'))return;words={};persist();renderWords()};
/* ===== 成績統計 ===== */
const MODE_NAME={E2C:'英選中',C2E:'中選英',SPELL:'拼英文'};
const pct=r=>r.rate??Math.round(r.correct/r.total*100);
const supplementalStats=[['12-03',98,49,50,'累計錯最多 50 字'],['12-04',88],['12-05',95],['12-05',100],['12-06',86],['12-07',95],['12-07',76],['12-08',99]].map(([day,rate,correct,total,scope],i)=>({t:Date.parse('2026-'+day+'T00:00:00+08:00')+i,rate,correct,total,scope:scope||'歷史補登（範圍未記載）',mode:'未記載',dateOnly:true}));
const combinedStats=()=>[...stats,...supplementalStats.filter(r=>!stats.some(v=>new Date(v.t).toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'})===new Date(r.t).toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'})&&pct(v)===r.rate&&(!r.total||v.total===r.total)))].sort((a,b)=>a.t-b.t);
const knownTotal=a=>a.filter(r=>Number.isFinite(r.total)&&r.total>0&&Number.isFinite(r.correct));
const rateOf=a=>{a=knownTotal(a);const t=a.reduce((s,r)=>s+r.total,0);return t?Math.round(a.reduce((s,r)=>s+r.correct,0)/t*100):0};
const fmtTime=r=>r.dateOnly?new Date(r.t).toLocaleDateString('zh-TW',{timeZone:'Asia/Taipei'}):new Date(r.t||0).toLocaleString('zh-TW',{hour12:false});
const scoreText=r=>r.total?`${r.correct} / ${r.total}`:'—（未記載）';
function filteredStats(){const sc=$('statScope').value,m=$('statMode').value;return combinedStats().filter(r=>(sc==='all'||r.scope===sc)&&(m==='all'||r.mode===m))}
function fillScope(){const cur=$('statScope').value||'all';const scopes=[...new Set(combinedStats().map(r=>r.scope))];$('statScope').replaceChildren();for(const [v,t] of [['all','全部範圍'],...scopes.map(x=>[x,x])]){const o=document.createElement('option');o.value=v;o.textContent=t;$('statScope').append(o)}$('statScope').value=scopes.includes(cur)?cur:'all'}
function drawChart(d){const svg=$('statChart');svg.replaceChildren();const NS='http://www.w3.org/2000/svg';
 const mk=(tag,attrs,txt)=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(txt!=null)e.textContent=txt;return e};
 const L=40,R=588,T=14,B=190;const X=i=>d.length<2?(L+R)/2:L+i*(R-L)/(d.length-1);const Y=v=>B-v/100*(B-T);
 for(const v of [0,50,100])svg.append(mk('line',{x1:L,x2:R,y1:Y(v),y2:Y(v),stroke:'#dce5da'}),mk('text',{x:L-6,y:Y(v)+4,'text-anchor':'end','font-size':11,fill:'#68817b'},v+'%'));
 if(!d.length)return;
 svg.append(mk('polyline',{points:d.map((r,i)=>`${X(i)},${Y(pct(r))}`).join(' '),fill:'none',stroke:'#226954','stroke-width':2.5,'stroke-linejoin':'round'}));
 d.forEach((r,i)=>{const c=mk('circle',{cx:X(i),cy:Y(pct(r)),r:4.5,fill:'#226954'});c.append(mk('title',{},`${fmtTime(r)} · ${r.scope} · ${MODE_NAME[r.mode]||r.mode} · ${scoreText(r)} · ${pct(r)}%`));svg.append(c)});
 const day=r=>new Date(r.t||0).toLocaleDateString('zh-TW');
 svg.append(mk('text',{x:L,y:212,'font-size':11,fill:'#68817b'},day(d[0])));
 if(d.length>1)svg.append(mk('text',{x:R,y:212,'text-anchor':'end','font-size':11,fill:'#68817b'},day(d[d.length-1])+`（最近 ${d.length} 次）`))}
function renderStats(){fillScope();const list=filteredStats();
 const chips=[['測驗次數',list.length+' 次'],['累計正確率',knownTotal(list).length?rateOf(list)+'%':'—'],['最高單次',list.length?Math.max(...list.map(pct))+'%':'—'],['最近 5 次平均',list.length?Math.round(list.slice(-5).reduce((sum,r)=>sum+pct(r),0)/Math.min(5,list.length))+'%':'—']];
 $('statChips').replaceChildren(...chips.map(([k,v])=>{const e=document.createElement('span');e.className='stat';e.textContent=`${k} ${v}`;return e}));
 drawChart(list.slice(-30));
 $('statEmpty').classList.toggle('hidden',list.length>0);$('statTable').classList.toggle('hidden',!list.length);$('statClear').classList.toggle('hidden',!stats.length);
 const table=$('statTable');table.replaceChildren();
 const head=table.createTHead().insertRow();[['時間'],['練習範圍'],['題型'],['答對 / 題數',1],['正確率',1]].forEach(([t,n])=>{const th=document.createElement('th');th.textContent=t;if(n)th.className='num';head.append(th)});
 const body=table.createTBody();
 for(const r of [...list].reverse().slice(0,50)){const tr=body.insertRow();[fmtTime(r),r.scope,MODE_NAME[r.mode]||r.mode,scoreText(r),pct(r)+'%'].forEach((t,i)=>{const td=tr.insertCell();td.textContent=t;if(i>2)td.className='num'})}}
$('statScope').onchange=$('statMode').onchange=renderStats;
$('statClear').onclick=()=>{if(!stats.length||!confirm('要清除所有成績紀錄嗎？此動作無法復原（錯題本不受影響）。'))return;stats=[];persist();renderStats()};
const roots=[["字首", "trans-", "跨越、傳遞；轉換", [["transmit", "傳送；傳播"], ["transition", "過渡；轉變"], ["transformation", "轉變；變形"]], "transmit：把東西傳到另一邊 → 傳送。transformation：形式的轉變。", "同一字首有不同引申義，不能一律翻成「穿越」。"], ["字首", "pre-", "在前、預先", [["prediction", "預測"], ["predecessor", "前任"], ["prescription", "處方；規定"]], "prediction：預先說出 → 預測；prescription 可搭配 prescribe「規定；開處方」一起記。", "這裡是字源記憶線索；中文仍須記整個字的慣用義。"], ["字首", "dis-", "不、相反；分開、移開", [["distrust", "不信任"], ["disable", "使失去能力"], ["displace", "移開；取代"]], "distrust：不信任；displace：從原本的位置移開。", "先辨認是否真有這個字首，不能只看開頭幾個字母。"], ["字首", "sub-", "在下、較低階", [["subordinate", "下級的；隸屬的"]], "subordinate：位階較下 → 下級的。先用這個直接的例字建立記憶。", "subsequent「隨後的」中的 sub- 是「緊接在後」；不要硬解成「在下」。"], ["字根", "dict", "說、口述", [["dictate", "口授；命令"], ["dictator", "獨裁者"], ["contradict", "反駁；與……矛盾"]], "contradict：contra-「相反」＋ dict「說」→ 反著說 → 反駁。", "「命令」是 dictate 等字的引申義，dict 的核心先記「說」。"], ["字根", "tract", "拉、牽引", [["distract", "使分心"], ["distraction", "分心"], ["extract", "抽出；提煉"]], "distract：把注意力拉開 → 分心；extract：往外拉 → 抽出。", "abstraction 雖有相關字源，但「抽象」的引申較遠，先不要用它當第一個拆字範例。"], ["字根", "scrib / script", "寫", [["prescribe", "規定；開處方"], ["prescription", "處方；規定"], ["transcript", "抄本；成績單"]], "prescribe：預先寫下指示 → 規定／開處方；transcript：轉寫下來的文字 → 抄本。", "scrib、script 是相關形式；prescribe → prescription 的拼字也會改變。"], ["字根", "ject", "投、丟", [["inject", "注射；注入"], ["injection", "注射"], ["projection", "投射；預測"]], "inject：in-「向內」＋ ject「投」→ 注入；injection 是它的名詞。", "subjective「主觀的」有較長的語義演變，不適合直接推成「向下丟」。"], ["字根", "cred", "相信", [["credible", "可信的"], ["credibility", "可信度"]], "credible「可信的」→ credibility「可信度」：把形容詞和名詞成對記。", "credible 是「讓人相信的」，不是「容易輕信別人的」。"], ["字根", "vert / vers", "轉、轉向", [["divert", "轉移；使分心"], ["diversion", "轉移；娛樂"], ["diversity", "多樣性"]], "divert：轉向別處 → 轉移；divert → diversion 是相關詞族。", "diversity 可從 diverse「多元的」一起記；字義不是單純的「轉」。"], ["字尾", "-tion / -sion", "常形成名詞：動作、過程或結果", [["transmission", "傳輸；傳送"], ["contradiction", "矛盾"]], "transmit → transmission；contradict → contradiction。先辨認名詞，再記整個詞義。", "這是常見拼字形式的教學分組；加字尾時可能改變字幹，不能只把字母接上。"], ["字尾", "-ment", "常形成名詞：行為、結果或狀態", [["assessment", "評估"], ["commitment", "承諾；投入"]], "assess → assessment；commit → commitment。", "字尾提供詞性線索，不代表每個字都能直接用「行為」翻譯。"], ["字尾", "-ity", "常形成名詞：性質、狀態", [["credibility", "可信度"], ["diversity", "多樣性"]], "credible → credibility；diverse → diversity。", "拼字可能改變：不要寫成 credibleity 或 diverseity。"], ["字尾", "-able / -ible", "常形成形容詞：可……的、能……的", [["accessible", "可接近的；可取得的"], ["applicable", "適用的"], ["credible", "可信的"]], "accessible：可取得的；applicable：適用的；credible：可信的。", "這些例字可用「可……」輔助理解，但不是所有以 -able／-ible 結尾的字都能照字面推義。"], ["字尾", "-ize / -ify", "常形成動詞：使成為、使具有……性質", [["authorize", "授權"], ["civilize", "使文明"], ["diversify", "使多樣化"], ["unify", "統一"]], "civilize：使文明；diversify：使多樣化；unify：使統一。", "屬於兩種不同字尾；實際拼字和詞義仍須分別記憶。"]];
for(const category of ['字首','字根','字尾']){
 const section=document.createElement('section');section.className='root-section';
 const title=document.createElement('h3');title.textContent=category==='字首'?'01 字首 · 先抓方向':category==='字根'?'02 字根 · 抓核心畫面':'03 字尾 · 判斷常見詞性';section.append(title);
 const grid=document.createElement('div');grid.className='root-grid';
 for(const [type,root,meaning,examples,memory,note]of roots.filter(x=>x[0]===category)){
  const card=document.createElement('article');card.className='root';
  const tag=document.createElement('span');tag.className='root-tag';tag.textContent=type;
  const heading=document.createElement('h4');heading.textContent=root;
  const core=document.createElement('p');core.className='root-meaning';core.textContent=meaning;
  const list=document.createElement('ul');
  for(const [word,translation]of examples){const item=document.createElement('li');const en=document.createElement('strong');en.textContent=word;item.append(en,document.createTextNode('　'+translation));list.append(item)}
  const clue=document.createElement('p');clue.className='root-clue';clue.textContent='記憶線索：'+memory;
  const details=document.createElement('details');const summary=document.createElement('summary');summary.textContent='易錯提醒';const explanation=document.createElement('p');explanation.textContent=note;details.append(summary,explanation);
  card.append(tag,heading,core,list,clue,details);grid.append(card);
 }
 section.append(grid);$('rootCards').append(section);
}
async function init(){try{const res=await fetch('./vocab_cache.json');if(!res.ok)throw Error(res.status);const raw=await res.json();for(const [lv,items]of Object.entries(raw)){cache[lv]=unique(items.map(x=>{let definition=x.definition||x.answer||'',ipa=x.ipa||'';const m=definition.match(/^\[([^\]]+)\](.*)$/s);if(m){ipa=ipa||`[${m[1]}]`;definition=m[2]}return{word:x.word,definition:definition.trim(),ipa}}).filter(x=>x.word&&x.definition))}
 const priorityRes=await fetch('./high200.json');if(!priorityRes.ok)throw Error(priorityRes.status);const priority=await priorityRes.json();
 const priorityTitle='L6 高頻必會精選 200';const priorityItems=unique(priority.groups.flatMap(g=>g.items));if(priorityItems.length!==200)throw Error('精選題庫需有 200 字');
 const levelNames=Object.keys(cache).sort();all=unique(levelNames.filter(lv=>/^Level [1-6]$/.test(lv)).flatMap(lv=>cache[lv]));const mixedTitle='L1–L6 綜合練習';cache[mixedTitle]=all;cache[priorityTitle]=priorityItems;
 for(const g of priority.groups)cache[`${priorityTitle} · ${g.title}`]=g.items;
 $('level').replaceChildren();for(const lv of [...levelNames,mixedTitle,priorityTitle,...priority.groups.map(g=>`${priorityTitle} · ${g.title}`)]){const o=document.createElement('option');o.value=lv;o.textContent=lv;$('level').append(o)}$('level').value='Level 1';$('start').disabled=false;$('start').textContent='開始練習 →';syncWrong();info();showHistory()}catch{$('prompt').textContent='題庫載入失敗';$('feedback').textContent='請重新整理頁面，或稍後再試。';$('start').textContent='重新載入';$('start').disabled=false;$('start').onclick=()=>location.reload()}}
init();

/* Verified historical evidence; never invent missing individual records. */
(function(){
 const panel=document.createElement('section');panel.className='panel';panel.style.margin='16px 0';
 const title=document.createElement('b');title.textContent='舊紀錄救援｜2026/12/2';
 const note=document.createElement('p');note.className='muted';note.textContent='學習歷程保存的歷史摘要：24 次測驗、首次正確率 86%、最高 92%、最近 5 次 85%；1092 字、2648 次作答、417 次答錯、84% 正確率。僅有 13 字及 7 次測驗的完整可辨識明細，摘要不混入現行統計。';
 const btn=document.createElement('button');btn.textContent='復原可確認的 13 字＋7 次測驗';btn.className='primary';
 const msg=document.createElement('p');msg.setAttribute('role','status');msg.className='muted';
 panel.append(title,note,btn,msg);$('quizView').before(panel);
 btn.onclick=()=>{
  if(active){msg.textContent='請先完成目前的測驗。';return;}
  if(!cache['Level 6']){msg.textContent='題庫尚未載入，請稍候。';return;}
  if(read('k7000_recovery_20261202_done',false)){msg.textContent='此裝置已執行過復原，不會重複加入。';return;}
  if(!confirm('僅補入不存在的舊單字與測驗紀錄；保留目前已有資料。是否繼續？'))return;
  let nw=0,ns=0;
  for(const [w,r,x] of [["intimidate",5,6],["interval",7,6],["stalk",7,6],["renaissance",7,6],["derive",4,5],["setback",4,5],["intersection",4,5],["deter",4,5],["shrewd",5,5],["blunder",5,5],["sheer",5,5],["intact",6,5],["prestige",7,5]]){
   const item=cache['Level 6'].find(v=>v.word===w);if(!item)continue;
   const k=key(item);if(!Object.prototype.hasOwnProperty.call(words,k)){words[k]={w:item.word,d:item.definition,i:item.ipa||'',r,x,t:Date.parse('2026-12-02T00:00:00+08:00')};nw++;}
  }
  for(const [date,scope,mode,total,correct] of [["2026-11-26T21:32:07+08:00","Level 6","C2E",100,92],["2026-11-27T22:55:18+08:00","Level 6","C2E",100,83],["2026-11-28T14:25:37+08:00","Level 6","C2E",100,86],["2026-11-29T19:59:11+08:00","Level 6","C2E",100,80],["2026-11-30T21:10:37+08:00","Level 6","C2E",100,85],["2026-12-01T16:56:41+08:00","累計錯最多 50 字","E2C",50,45],["2026-12-02T20:09:42+08:00","累計錯最多 50 字","E2C",50,45]]){
   const t=Date.parse(date);if(!stats.some(v=>Math.floor(v.t/1000)===Math.floor(t/1000)&&v.scope===scope&&v.mode===mode&&v.total===total&&v.correct===correct)){stats.push({t,scope,mode,total,correct});ns++;}
  }
  stats.sort((a,b)=>a.t-b.t);
  try{localStorage.setItem('vt_words',JSON.stringify(words));localStorage.setItem('vt_stats',JSON.stringify(stats));localStorage.setItem('k7000_recovery_20261202_done','true');}catch{msg.textContent='儲存失敗；請確認 Safari 允許網站儲存。';return;}
  msg.textContent='已補入 '+nw+' 字及 '+ns+' 次測驗。可從「累計錯題」練習已復原單字；未擅自推定哪些字仍待複習。';
  renderWords();renderStats();
 };
})();

/* Explain recovered chart data. */
(function(){const note=document.createElement('p');note.className='muted';note.textContent='折線圖及成績表包含歷史補登（12/3～12/8）；未記載題數的成績不納入加權累計正確率。最近 5 次為單次正確率平均；歷史補登不受清除本機成績影響。';$('statChart').after(note);})();
