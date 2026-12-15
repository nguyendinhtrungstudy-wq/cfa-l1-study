(function(){
'use strict';
var $app=document.getElementById('app');
var INDEX=null, MODCACHE={}, KEY='cfa-l1-2026-progress-v1';
/* ---------- state ---------- */
function load(){try{var s=JSON.parse(localStorage.getItem(KEY));if(s&&typeof s==='object')return s}catch(e){}return {notes:{},cards:{},quiz:{},last:null,days:{}}}
var S=load();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function touchDay(){var d=new Date().toISOString().slice(0,10);S.days=S.days||{};S.days[d]=(S.days[d]||0)+1;save()}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function pct(a,b){return b?Math.round(100*a/b):0}
function cardsKnown(id){return Object.keys(S.cards[id]||{}).filter(function(k){return S.cards[id][k]}).length}
function quizOf(id){return S.quiz[id]||null}
/* ---------- data ---------- */
function getIndex(){return INDEX?Promise.resolve(INDEX):fetch('data/index.json').then(function(r){if(!r.ok)throw new Error('index');return r.json()}).then(function(j){INDEX=j;return j})}
function getMod(id){if(MODCACHE[id])return Promise.resolve(MODCACHE[id]);return fetch('data/modules/'+id+'.json').then(function(r){if(!r.ok)throw new Error('module '+id);return r.json()}).then(function(j){MODCACHE[id]=j;return j})}
function allModules(){var a=[];INDEX.topics.forEach(function(t){t.modules.forEach(function(m){a.push({t:t,m:m})})});return a}
function findMod(id){var r=allModules().filter(function(x){return x.m.id===id});return r[0]||null}
/* ---------- math + markdown ---------- */
function renderMd(md){
  var math=[];
  function hold(tex,disp){tex=tex.replace(/@@DOLLAR@@/g,'\\$');var i=math.length;try{math.push(katex.renderToString(tex,{displayMode:disp,throwOnError:false,strict:'ignore'}))}catch(e){math.push(esc(tex))}return (disp?'\n\n':'')+'@@MATH'+i+'@@'+(disp?'\n\n':'')}
  md=md.replace(/\\\$/g,'@@DOLLAR@@');
  md=md.replace(/\$\$([\s\S]+?)\$\$/g,function(_,t){return hold(t,true)});
  md=md.replace(/\\\(([\s\S]+?)\\\)/g,function(_,t){return hold(t,false)});
  md=md.replace(/\\\[([\s\S]+?)\\\]/g,function(_,t){return hold(t,true)});
  md=md.replace(/\$([^\n$]+?)\$(?!\d)/g,function(m,t){if(/^\s|\s$/.test(t)||!/[A-Za-z\\^_{}]/.test(t))return m;return hold(t,false)});
  var html=marked.parse(md,{gfm:true,breaks:false});
  html=html.replace(/@@MATH(\d+)@@/g,function(_,i){return math[+i]}).replace(/@@DOLLAR@@/g,'$');
  return html;
}
function inlineMd(s){var h=renderMd(String(s));return h.replace(/^<p>([\s\S]*)<\/p>\s*$/,'$1')}
/* ---------- layout helpers ---------- */
function setActive(n){document.querySelectorAll('[data-nav]').forEach(function(a){a.classList.toggle('active',a.getAttribute('data-nav')===n)})}
function bar(p,cls){return '<div class="bar '+(cls||'')+'"><i style="width:'+p+'%"></i></div>'}
function modStats(m){
  var k=cardsKnown(m.id),q=quizOf(m.id);
  return {notes:!!S.notes[m.id],known:k,cards:m.cards,best:q?q.best:null,qn:m.quiz,attempts:q?q.attempts:0};
}
function modDone(m){var s=modStats(m);return s.notes&&s.known>=Math.ceil(m.cards*0.8)&&s.best!==null&&s.best>=70}
function modProgress(m){var s=modStats(m);var a=s.notes?1:0;var b=m.cards?s.known/m.cards:0;var c=s.best!==null?Math.min(1,s.best/70):0;return Math.round(100*(a+b+c)/3)}
function topicProgress(t){if(!t.modules.length)return 0;var sum=0;t.modules.forEach(function(m){sum+=modProgress(m)});return Math.round(sum/t.modules.length)}
function badges(m){var s=modStats(m);var h='';h+='<span class="badge '+(s.notes?'ok':'off')+'">'+(s.notes?'✓ Đã đọc':'Ghi chú')+'</span>';h+='<span class="badge '+(s.known>=Math.ceil(s.cards*0.8)&&s.cards?'ok':'off')+'">🃏 '+s.known+'/'+s.cards+'</span>';h+='<span class="badge '+(s.best===null?'off':(s.best>=70?'ok':'bad'))+'">📝 '+(s.best===null?s.qn+' câu':s.best+'%')+'</span>';return h}
/* ---------- views ---------- */
function viewHome(){
  setActive('home');
  var mods=allModules(),done=mods.filter(function(x){return modDone(x.m)}).length;
  var overall=Math.round(mods.reduce(function(a,x){return a+modProgress(x.m)},0)/mods.length);
  var h='<h1>CFA Level I 2026</h1><p class="muted">Học theo 10 chủ đề · ghi chú tiếng Việt, flashcard, trắc nghiệm.</p>';
  h+='<div class="card"><div class="row between"><b>Tiến độ tổng</b><span>'+overall+'%</span></div>'+bar(overall)+'<p class="small muted" style="margin:8px 0 0">'+done+'/'+mods.length+' module hoàn thành (đọc ghi chú + thuộc ≥80% thẻ + quiz ≥70%)</p>';
  if(S.last&&findMod(S.last)){var f=findMod(S.last);h+='<div class="btns"><a class="btn primary" href="#/m/'+S.last+'">▶ Tiếp tục: '+esc(f.m.title_vi)+'</a></div>'}
  h+='</div><div class="grid cols2">';
  INDEX.topics.forEach(function(t){var p=topicProgress(t);
    h+='<a class="card topic" href="#/topic/'+t.id+'"><div class="row"><div class="num">'+t.id+'</div><div style="flex:1;min-width:0"><h3>'+esc(t.vi)+'</h3><div class="meta">'+esc(t.en)+' · '+t.modules.length+' module</div></div><b>'+p+'%</b></div><div style="margin-top:10px">'+bar(p)+'</div></a>'});
  h+='</div>';
  $app.innerHTML=h;
}
function viewTopic(id){
  setActive('home');
  var t=INDEX.topics.filter(function(x){return String(x.id)===id})[0];
  if(!t){return notFound()}
  var h='<p class="small"><a href="#/">← Tất cả chủ đề</a></p><h1>Topic '+t.id+': '+esc(t.vi)+'</h1><p class="muted">'+esc(t.en)+' · tiến độ '+topicProgress(t)+'%</p>';
  t.modules.forEach(function(m){
    h+='<a class="card mod" href="#/m/'+m.id+'"><div class="row between"><div style="min-width:0"><h3>Module '+m.module+': '+esc(m.title_vi)+'</h3><div class="small muted">'+esc(m.title_en)+'</div></div><b>'+modProgress(m)+'%</b></div>'+bar(modProgress(m))+'<div class="badges">'+badges(m)+'</div></a>'});
  $app.innerHTML=h;window.scrollTo(0,0);
}
function viewModule(id,tab){
  setActive('home');
  var f=findMod(id);if(!f)return notFound();
  S.last=id;save();
  tab=tab||'notes';
  var head='<p class="small"><a href="#/topic/'+f.t.id+'">← Topic '+f.t.id+': '+esc(f.t.vi)+'</a></p><h1>Module '+f.m.module+': '+esc(f.m.title_vi)+'</h1><p class="muted small">'+esc(f.m.title_en)+'</p>';
  head+='<div class="tabs"><button data-tab="notes" class="'+(tab==='notes'?'active':'')+'">📖 Ghi chú</button><button data-tab="cards" class="'+(tab==='cards'?'active':'')+'">🃏 Thẻ ('+f.m.cards+')</button><button data-tab="quiz" class="'+(tab==='quiz'?'active':'')+'">📝 Quiz ('+f.m.quiz+')</button></div><div id="pane"><p class="muted">Đang tải…</p></div>';
  $app.innerHTML=head;
  $app.querySelectorAll('.tabs button').forEach(function(b){b.onclick=function(){viewModule(id,b.getAttribute('data-tab'))}});
  getMod(id).then(function(mod){
    var pane=document.getElementById('pane');
    if(tab==='notes')paneNotes(pane,mod);else if(tab==='cards')paneCards(pane,mod);else paneQuiz(pane,mod);
  }).catch(function(e){document.getElementById('pane').innerHTML='<div class="card">Không tải được dữ liệu module ('+esc(e.message)+').</div>'});
}
function paneNotes(pane,mod){
  var done=!!S.notes[mod.id];
  pane.innerHTML='<div class="notes">'+renderMd(mod.notes)+'</div><div class="btns"><button class="btn '+(done?'':'ok')+'" id="markRead">'+(done?'✓ Đã đọc (bấm để bỏ)':'✓ Đánh dấu đã đọc')+'</button><a class="btn primary" href="#/m/'+mod.id+'/cards">Học flashcard →</a></div>';
  document.getElementById('markRead').onclick=function(){if(S.notes[mod.id])delete S.notes[mod.id];else{S.notes[mod.id]=Date.now();touchDay()}save();paneNotes(pane,mod)};
}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function paneCards(pane,mod){
  S.cards[mod.id]=S.cards[mod.id]||{};
  var order=mod.cards.map(function(_,i){return i}),pos=0,onlyUnknown=false;
  function list(){return onlyUnknown?order.filter(function(i){return !S.cards[mod.id][i]}):order}
  function draw(flipped){
    var L=list(),known=cardsKnown(mod.id);
    var h='<div class="row between small"><span>Đã thuộc <b>'+known+'/'+mod.cards.length+'</b></span><label class="row small"><input type="checkbox" id="onlyU" '+(onlyUnknown?'checked':'')+'> chỉ thẻ chưa thuộc</label></div>'+bar(pct(known,mod.cards.length),'ok');
    if(!L.length){h+='<div class="empty">🎉 Bạn đã thuộc hết thẻ trong module này.</div><div class="btns"><button class="btn" id="resetC">Học lại từ đầu</button><a class="btn primary" href="#/m/'+mod.id+'/quiz">Làm quiz →</a></div>';pane.innerHTML=h;document.getElementById('onlyU').onchange=function(){onlyUnknown=this.checked;pos=0;draw()};document.getElementById('resetC').onclick=function(){S.cards[mod.id]={};save();onlyUnknown=false;draw()};return}
    if(pos>=L.length)pos=0;if(pos<0)pos=L.length-1;
    var i=L[pos],c=mod.cards[i];
    h+='<div class="small muted" style="margin-top:10px">Thẻ '+(pos+1)+'/'+L.length+' · chạm để lật</div><div class="fc '+(flipped?'flipped':'')+' '+(S.cards[mod.id][i]?'known':'')+'" id="fc"><div class="fc-inner"><div class="fc-face front"><span class="tag">Câu hỏi</span><div>'+inlineMd(c.front)+'</div></div><div class="fc-face back"><span class="tag">Đáp án</span><div>'+inlineMd(c.back)+'</div></div></div></div>';
    h+='<div class="btns"><button class="btn bad" id="unk">✗ Chưa thuộc</button><button class="btn ok" id="kn">✓ Đã thuộc</button></div><div class="btns"><button class="btn" id="prev">← Trước</button><button class="btn" id="shuf">🔀 Trộn</button><button class="btn" id="next">Sau →</button></div>';
    pane.innerHTML=h;
    document.getElementById('fc').onclick=function(){this.classList.toggle('flipped')};
    document.getElementById('onlyU').onchange=function(){onlyUnknown=this.checked;pos=0;draw()};
    function mark(v){S.cards[mod.id][i]=v;if(!v)delete S.cards[mod.id][i];save();touchDay();if(onlyUnknown&&v){draw()}else{pos++;draw()}}
    document.getElementById('kn').onclick=function(e){e.stopPropagation();mark(true)};
    document.getElementById('unk').onclick=function(e){e.stopPropagation();mark(false)};
    document.getElementById('prev').onclick=function(){pos--;draw()};
    document.getElementById('next').onclick=function(){pos++;draw()};
    document.getElementById('shuf').onclick=function(){order=shuffle(order);pos=0;draw()};
  }
  draw();
}
var LET=['A','B','C','D'];
function runQuiz(pane,title,items,onFinish,backHref){
  var idx=0,answers=[],sel=null;
  function q(){
    var it=items[idx];
    var h='<div class="row between small"><span>Câu <b>'+(idx+1)+'/'+items.length+'</b></span><span class="muted">Đúng: '+answers.filter(function(a){return a.ok}).length+'</span></div>'+bar(pct(idx,items.length));
    h+='<div class="card"><div class="q">'+inlineMd(it.q)+'</div>';
    it.options.forEach(function(o,k){h+='<button class="opt" data-k="'+k+'"><span class="l">'+LET[k]+'</span><span>'+inlineMd(o)+'</span></button>'});
    h+='<div id="fb"></div></div><div id="nx"></div>';
    pane.innerHTML=h;
    pane.querySelectorAll('.opt').forEach(function(b){b.onclick=function(){pick(+b.getAttribute('data-k'))}});
  }
  function pick(k){
    var it=items[idx],ok=k===it.answer;answers.push({ok:ok,src:it._src});
    pane.querySelectorAll('.opt').forEach(function(b,n){b.disabled=true;if(n===it.answer)b.classList.add('right');else if(n===k)b.classList.add('wrong')});
    document.getElementById('fb').innerHTML='<div class="expl '+(ok?'ok':'bad')+'"><b>'+(ok?'✓ Chính xác!':'✗ Chưa đúng. Đáp án đúng: '+LET[it.answer])+'</b><div style="margin-top:6px">'+renderMd(it.explanation)+'</div></div>';
    document.getElementById('nx').innerHTML='<div class="btns"><button class="btn primary" id="nxt">'+(idx+1<items.length?'Câu tiếp →':'Xem kết quả')+'</button></div>';
    document.getElementById('nxt').onclick=function(){idx++;if(idx<items.length)q();else end()};
    touchDay();
  }
  function end(){
    var n=answers.filter(function(a){return a.ok}).length,p=pct(n,items.length);
    onFinish(answers,p);
    var wrong=items.filter(function(_,i){return !answers[i].ok});
    var h='<div class="card"><div class="score" style="color:'+(p>=70?'var(--ok)':'var(--bad)')+'">'+p+'%</div><p class="muted" style="text-align:center;margin:0">'+n+'/'+items.length+' câu đúng — '+(p>=70?'Đạt mục tiêu 70% 🎉':'Cần ôn thêm, ngưỡng mục tiêu 70%')+'</p></div><div class="btns"><button class="btn primary" id="again">Làm lại</button>'+(wrong.length?'<button class="btn" id="redo">Làm lại '+wrong.length+' câu sai</button>':'')+'<a class="btn" href="'+backHref+'">Quay lại</a></div>';
    pane.innerHTML=h;
    document.getElementById('again').onclick=function(){runQuiz(pane,title,shuffle(items),onFinish,backHref)};
    var r=document.getElementById('redo');if(r)r.onclick=function(){runQuiz(pane,title,shuffle(wrong),function(){},backHref)};
  }
  q();
}
function paneQuiz(pane,mod){
  var st=quizOf(mod.id);
  var h='<div class="card"><b>Trắc nghiệm '+mod.quiz.length+' câu</b><p class="muted small">Mỗi câu có 3 đáp án A/B/C kèm lời giải. Điểm tối đa của các lần làm được lưu trên thiết bị này.</p>'+(st?'<p>Lần gần nhất: <b>'+st.last+'%</b> · Cao nhất: <b>'+st.best+'%</b> · '+st.attempts+' lần</p>':'')+'<div class="btns"><button class="btn primary" id="go">Bắt đầu</button></div></div>';
  pane.innerHTML=h;
  document.getElementById('go').onclick=function(){
    var items=shuffle(mod.quiz.map(function(q,i){var c=Object.assign({},q);c._src=mod.id+':'+i;return c}));
    runQuiz(pane,mod.title_vi,items,function(ans,p){
      var s=S.quiz[mod.id]||{best:0,attempts:0,wrong:{}};s.last=p;s.best=Math.max(s.best,p);s.attempts++;
      ans.forEach(function(a){var i=a.src.split(':')[1];if(a.ok)delete s.wrong[i];else s.wrong[i]=1});
      S.quiz[mod.id]=s;save()
    },'#/m/'+mod.id+'/quiz');
  };
}
function viewReview(){
  setActive('review');
  var list=[];
  Object.keys(S.quiz).forEach(function(id){var w=S.quiz[id].wrong||{};Object.keys(w).forEach(function(i){list.push({id:id,i:+i})})});
  var h='<h1>Ôn câu sai</h1>';
  if(!list.length){$app.innerHTML=h+'<div class="empty">Chưa có câu sai nào cần ôn. Hãy làm quiz ở một module — những câu bạn trả lời sai sẽ được gom ở đây.</div>';return}
  h+='<p class="muted">'+list.length+' câu sai đang chờ ôn. Trả lời đúng sẽ xóa câu khỏi danh sách.</p><div class="btns"><button class="btn primary" id="go">Bắt đầu ôn</button></div><div id="pane"></div>';
  $app.innerHTML=h;
  document.getElementById('go').onclick=function(){
    var ids=Array.from(new Set(list.map(function(x){return x.id})));
    Promise.all(ids.map(getMod)).then(function(){
      var items=shuffle(list).slice(0,20).map(function(x){var q=Object.assign({},MODCACHE[x.id].quiz[x.i]);q._src=x.id+':'+x.i;return q});
      runQuiz(document.getElementById('pane'),'Ôn câu sai',items,function(ans){ans.forEach(function(a){var p=a.src.split(':');if(a.ok&&S.quiz[p[0]])delete S.quiz[p[0]].wrong[p[1]]});save()},'#/review');
      document.querySelector('.btns').style.display='none';
    });
  };
}
function viewProgress(){
  setActive('progress');
  var mods=allModules();
  var notes=mods.filter(function(x){return S.notes[x.m.id]}).length;
  var totalCards=0,known=0,qDone=0,avg=0,att=0;
  mods.forEach(function(x){totalCards+=x.m.cards;known+=cardsKnown(x.m.id);var q=quizOf(x.m.id);if(q){qDone++;avg+=q.best;att+=q.attempts}});
  var days=Object.keys(S.days||{}).sort(),streak=0,d=new Date();
  for(;;){var k=d.toISOString().slice(0,10);if((S.days||{})[k]){streak++;d.setDate(d.getDate()-1)}else if(streak===0&&k===new Date().toISOString().slice(0,10)){d.setDate(d.getDate()-1)}else break}
  var h='<h1>Tiến độ học</h1><div class="grid cols3"><div class="card stat"><b>'+notes+'/'+mods.length+'</b><span>module đã đọc</span></div><div class="card stat"><b>'+known+'/'+totalCards+'</b><span>thẻ đã thuộc</span></div><div class="card stat"><b>'+(qDone?Math.round(avg/qDone):0)+'%</b><span>điểm quiz TB ('+qDone+' module)</span></div></div>';
  h+='<div class="grid cols2"><div class="card stat"><b>'+streak+' 🔥</b><span>ngày liên tiếp</span></div><div class="card stat"><b>'+att+'</b><span>lượt làm quiz</span></div></div>';
  INDEX.topics.forEach(function(t){
    h+='<h2>Topic '+t.id+': '+esc(t.vi)+' <span class="muted small">('+topicProgress(t)+'%)</span></h2>';
    t.modules.forEach(function(m){h+='<a class="card mod" href="#/m/'+m.id+'" style="padding:10px 14px"><div class="row between"><span>M'+m.module+' · '+esc(m.title_vi)+'</span><b>'+modProgress(m)+'%</b></div>'+bar(modProgress(m))+'<div class="badges">'+badges(m)+'</div></a>'});
  });
  h+='<div class="card" style="margin-top:20px"><b>Dữ liệu trên thiết bị</b><p class="muted small">Tiến độ lưu trong trình duyệt (localStorage) của thiết bị này; không gửi đi đâu.</p><div class="btns"><button class="btn" id="exp">Sao lưu (xuất JSON)</button><button class="btn bad" id="rst">Xóa toàn bộ tiến độ</button></div><textarea id="bk" style="display:none;width:100%;height:100px"></textarea></div>';
  $app.innerHTML=h;
  document.getElementById('exp').onclick=function(){var t=document.getElementById('bk');t.style.display='block';t.value=JSON.stringify(S);t.select()};
  document.getElementById('rst').onclick=function(){if(confirm('Xóa toàn bộ tiến độ học trên thiết bị này?')){S={notes:{},cards:{},quiz:{},last:null,days:{}};save();viewProgress()}};
}
function notFound(){$app.innerHTML='<div class="empty">Không tìm thấy trang. <a href="#/">Về trang chủ</a></div>'}
/* ---------- router ---------- */
function route(){
  var p=(location.hash||'#/').replace(/^#\/?/,'').split('/');
  getIndex().then(function(){
    if(p[0]==='topic')viewTopic(p[1]);
    else if(p[0]==='m')viewModule(p[1],p[2]);
    else if(p[0]==='review')viewReview();
    else if(p[0]==='progress')viewProgress();
    else viewHome();
    if(p[0]!=='m')window.scrollTo(0,0);
  }).catch(function(e){$app.innerHTML='<div class="card">Lỗi tải dữ liệu: '+esc(e.message)+'</div>'});
}
window.addEventListener('hashchange',route);
route();
})();
