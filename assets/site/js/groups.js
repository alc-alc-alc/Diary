/* ═══════════ groups.js ═══════════ */

function openCreateGroup(){
  S.wizard={step:1,name:'',cls:'',letter:'',school:'',desc:'',slug:''};
  openModal(wizardHTML());
}
function wizardHTML(){
  const w=S.wizard;
  if(w.step===1) return `
    <div class="wz">
      <h3 class="wz-title">Давайте назовём группу</h3>
      <p class="wz-sub">Шаг 1 из 3 · длина любая, названия могут совпадать — группы различаются по UUID.</p>
      <div class="field"><input id="wz-name" maxlength="120" autofocus placeholder="Например: Математический кружок" value="${esc(w.name)}"></div>
      <div class="wz-foot">
        <button class="btn ghost" onclick="closeModal()">Отмена</button>
        <button class="btn sun" onclick="wzNext()">Далее →</button>
      </div>
    </div>`;
  if(w.step===2) return `
    <div class="wz">
      <h3 class="wz-title">Немного деталей</h3>
      <p class="wz-sub">Шаг 2 из 3 · класс, буква и школа — необязательно.</p>
      <div style="display:grid;grid-template-columns:1fr 90px;gap:12px">
        <div class="field"><label>Класс</label><input id="wz-class" value="${esc(w.cls)}" placeholder="8"></div>
        <div class="field"><label>Буква</label><input id="wz-letter" value="${esc(w.letter)}" maxlength="2" placeholder="Б"></div>
      </div>
      <div class="field"><label>Школа</label><input id="wz-school" value="${esc(w.school)}" placeholder="МБОУ СОШ №42"></div>
      <div class="field"><label>Описание</label><textarea id="wz-desc" maxlength="200">${esc(w.desc)}</textarea></div>
      <div class="wz-foot">
        <button class="btn ghost" onclick="wzBack()">← Назад</button>
        <button class="btn sun" onclick="wzNext()">Далее →</button>
      </div>
    </div>`;
  return `
    <div class="wz">
      <h3 class="wz-title">Красивая ссылка?</h3>
      <p class="wz-sub">Шаг 3 из 3 · можно пропустить. Владелец платформы рассмотрит заявку; после одобрения ссылка назначается навсегда.</p>
      <div class="field"><label>Ссылка группы</label>
        <div class="slugrow"><span>h.alc1.ru/</span><input id="wz-slug" value="${esc(w.slug)}" placeholder="math-club-8b"></div>
      </div>
      <div class="wz-foot">
        <button class="btn ghost" onclick="wzBack()">← Назад</button>
        <button class="btn ghost" onclick="wzFinish(true)">Пропустить</button>
        <button class="btn sun" onclick="wzFinish(false)">Создать группу</button>
      </div>
    </div>`;
}
function wzNext(){
  const w=S.wizard;
  if(w.step===1){ w.name=$('#wz-name').value.trim(); if(!w.name) return toast('Введите название','err'); w.step=2; openModal(wizardHTML()); return; }
  if(w.step===2){
    w.cls=$('#wz-class').value.trim(); w.letter=$('#wz-letter').value.trim();
    w.school=$('#wz-school').value.trim(); w.desc=$('#wz-desc').value.trim();
    w.step=3; openModal(wizardHTML()); return;
  }
  if(w.step===3){ w.step=4; openModal(wizardHTML()); return; }
}
function wzBack(){
  const w=S.wizard; w.step=Math.max(1,w.step-1);
  openModal(wizardHTML());
}
async function wzFinish(skipSlug){
  const w=S.wizard;
  if(!skipSlug) w.slug=($('#wz-slug')?$('#wz-slug').value:'').trim();
  try{
    const r=await API.post('groups?a=create',
      {name:w.name,class:w.cls,letter:w.letter,school:w.school,desc:w.desc});
    S.navLoaded=false;
    closeModal(); go('#/group?id='+r.group.id);
    toast('Группа создана. Код: <b>'+r.group.code+'</b>','ok');
    if(w.slug){
      try{
        await API.post('customlink?a=request',{kind:'group',gid:r.group.id,slug:w.slug});
        toast('🎯 Ссылка <b>/g/'+esc(w.slug)+'</b> назначена','ok');
      }catch(e2){ toast(e2.message,'err'); }
    }
  }catch(err){ toast(err.message,'err'); }
}

function filledCount(d){ return (S.schedData[d]||[]).filter(r=>r.start&&r.finish).length; }
function scheduleHTML(){
  const d=S.schedTab;
  return `
  <div class="schedwrap">
    <h3 class="wz-title">Расписание 🗓</h3>
    <p class="wz-sub">${S.schedMode==='wizard'?'Шаг 3 из 4 · ':''}Выбирайте день вкладками и заполняйте уроки по порядку. Заполните последний — появится следующий (до 10).</p>
    <div class="daytabs">${S.schedDays.map(x=>{
      const n=filledCount(x);
      return `<button class="daytab ${x===d?'on':''}" onclick="schedTab(${x})">
        <b>${DAY_NAMES[x-1]}</b>${n?`<i>${n}</i>`:''}</button>`;
    }).join('')}</div>
    <div id="slotlist" class="slotlist">${(S.schedData[d]||[]).map((r,i)=>slotCardHTML(d,i)).join('')}</div>
    <button class="btn ghost" style="margin-top:12px" onclick="addSlot(${d})">+ Добавить урок (${(S.schedData[d]||[]).length}/10)</button>
    <div class="wz-foot">
      ${S.schedMode==='wizard'
        ?`<button class="btn ghost" onclick="wzBack()">← Назад</button>
          <button class="btn sun" onclick="wzNext()">Завершить расписание →</button>`
        :`<button class="btn ghost" onclick="closeModal()">Закрыть</button>
          <button class="btn sun" onclick="saveSchedule('${S.schedGid}')">✓ Сохранить</button>`}
      ${S.schedDays.length<7?`<button class="btn chalk2" onclick="add7day()">+ Добавить 7-й день (Вс)</button>`:''}
    </div>
  </div>`;
}
function slotCardHTML(d,i){
  const r=S.schedData[d][i];
  return `
  <div class="slotcard">
    <div class="slotnum">${i+1}</div>
    <div class="slottime">
      <input type="time" value="${esc(r.start||'')}" oninput="slotIn(${d},${i},'start',this)">
      <span class="dash">—</span>
      <input type="time" value="${esc(r.finish||'')}" oninput="slotIn(${d},${i},'finish',this)">
    </div>
    <input class="slotsubj" value="${esc(r.subject)}" placeholder="Предмет" oninput="slotIn(${d},${i},'subject',this)">
    <input class="slotcab" value="${esc(r.cab||'')}" placeholder="Каб." oninput="slotIn(${d},${i},'cab',this)">
    <button class="slotdel" title="Убрать слот" onclick="delSlot(${d},${i})">✕</button>
  </div>`;
}
function schedTab(d){ S.schedTab=d; openModal(scheduleHTML()); }
function add7day(){
  if(!S.schedDays.includes(7)) S.schedDays.push(7);
  if(!S.schedData[7]) S.schedData[7]=blankRows(7);
  S.schedTab=7; openModal(scheduleHTML());
}
function slotIn(d,i,k,inp){
  S.schedData[d][i][k]=inp.value;
  if(k==='subject' && inp.value.trim() && i===S.schedData[d].length-1 && S.schedData[d].length<10){
    S.schedData[d].push({day:d,slot:S.schedData[d].length+1,subject:'',start:'',finish:'',cab:''});
    refreshSlots(d);
  }
}
function refreshSlots(d){
  const el=$('#slotlist'); if(!el) return;
  el.innerHTML=S.schedData[d].map((r,i)=>slotCardHTML(d,i)).join('');
}
function addSlot(d){
  if(S.schedData[d].length>=10) return toast('Максимум 10 уроков в день','info');
  S.schedData[d].push({day:d,slot:S.schedData[d].length+1,subject:'',start:'',finish:'',cab:''});
  refreshSlots(d);
}
function delSlot(d,i){
  S.schedData[d].splice(i,1);
  if(!S.schedData[d].length) S.schedData[d]=blankRows(d);
  refreshSlots(d);
}
function collectSchedRows(){
  const rows=[];
  for(const d of Object.keys(S.schedData||{}).map(Number)){
    let slot=0;
    for(const r of S.schedData[d]){
      if(!r.start||!r.finish) continue;
      rows.push({day:d,slot:++slot,subject:r.subject.trim(),start:r.start,finish:r.finish,cab:(r.cab||'').trim()});
    }
  }
  return rows;
}
async function saveSchedule(gid){
  try{
    const r=await API.post('schedule?a=save',{gid,rows:collectSchedRows()});
    closeModal(); render();
    toast('Расписание сохранено: '+r.saved+' урок.','ok');
  }catch(err){ toast(err.message,'err'); }
}

async function joinGroup(e){
  e.preventDefault();
  try{
    const r=await API.post('groups?a=join',{code:$('#join-code').value.trim().toUpperCase()});
    S.navLoaded=false;
    go('#/group?id='+r.group.id);
    toast('Вы в группе «'+esc(r.group.name)+'»','ok');
  }catch(err){ toast(err.message,'err'); }
  return false;
}
async function searchGroup(e){
  e.preventDefault();
  try{
    const r=await API.get('groups?a=search&q='+encodeURIComponent($('#search-q').value.trim()));
    if(!r.group){ toast('Не найдено: проверьте UUID, код или ссылку','info'); return false; }
    go('#/group?id='+r.group.id);
  }catch(err){ toast(err.message,'err'); }
  return false;
}

function paintCalendar(gid, cellKey, animate){
  const g=_groupById(gid);
  const box=document.getElementById('gcal');
  if(!g || !box) return false;
  box.innerHTML=calendarHTML(g);
  if(animate){
    box.classList.remove('tabin'); void box.offsetWidth; box.classList.add('tabin');
  }
  if(cellKey){
    const cell=box.querySelector('.calitem[data-cell="'+cellKey+'"]');
    if(cell){ cell.classList.add('flash'); setTimeout(()=>cell.classList.remove('flash'), 950); }
  }
  return true;
}
function _setCancelled(gid,date,slotId,on){
  const key=date+'|'+slotId;
  const had=S.cancels.has(key);
  if(on) S.cancels.add(key); else S.cancels.delete(key);
  S.audit=[];
  if(!paintCalendar(gid,key)) render();
  if(document.getElementById('calfocus')) paintCalFocus();
  return had;
}

let _cfEscBound = false;
function _cfEsc(e){ if(e.key === 'Escape') closeCalFocus(); }

function calFocusInner(g){
  const scope = S.cfScope || 'week';
  const off = S.weekOff || 0, days = weekDates(off);
  const hwOn = {};
  for(const l of (S.lessons || [])){
    const occ = hwOccurrence(l, S.sched, S.cancels);
    if(occ){ const k = occ.date + '|' + occ.row.id; (hwOn[k] = hwOn[k] || []).push(l); }
  }
  const cols = days.map(d=>{
    const date = isoLocal(d), wd = d.getDay();
    if(wd === 0) return (g.canSchedule || g.canTomorrow)
      ? `<div class="cf-side" data-trash="${g.canSchedule ? '1' : '0'}"
           ondragover="cpDragOver(event)" ondragleave="cpDragLeave(event)" ondrop="cpDrop(event)">${cpHTML(g)}</div>`
      : `<div class="cf-day"><h4>Вс · выходной</h4></div>`;
    const rows = (S.sched || []).filter(r=>+r.day===wd)
      .sort((a,b)=>String(a.start).localeCompare(String(b.start)));
    const extras = (S.weekRows || []).filter(r => r.date === date)
      .sort((a,b)=>String(a.start).localeCompare(String(b.start)));
    const items = rows.map(r=>{
      const canc = S.cancels.has(date + '|' + r.id), hw = hwOn[date + '|' + r.id];
      const cab = g.canSchedule
        ? `<button class="cf-cab" data-gid="${g.id}" data-slot="${r.id}" data-cab="${esc(r.cab||'')}"
             onclick="editCab(event,this)" title="Изменить кабинет (${esc(r.cab||'не задан')})">каб. ${r.cab?esc(r.cab):'—'}</button>`
        : (r.cab ? `каб. ${esc(r.cab)}` : '');
      const act = (g.canTomorrow && scope === 'week')
        ? `<button class="cf-act" onclick="event.stopPropagation();${canc?'uncancelSlot':'cancelSlot'}('${g.id}','${date}','${r.id}',${off})"
             title="${canc?'Вернуть урок':'Отменить урок'}" aria-label="${canc?'Вернуть урок':'Отменить урок'}">${canc?'↺':'✕'}</button>`
        : '';
      return `<div class="cf-item${canc?' cancel':''}" ${g.canSchedule?'draggable="true"':''}
          ondragstart="cfDragStart(event,'${r.id}')" ondragend="cfDragEnd(event)"
          ondragover="cfItemOver(event)" ondragleave="cfItemLeave(event)"
          ondrop="cfItemDrop(event,'${g.id}','${r.id}')"
          data-slot="${r.id}" data-date="${date}">
        <div class="cf-top"><span class="t">${r.start}–${r.finish}</span>${act}</div>
        <div class="sub">${r.subject ? esc(r.subject) : '<span class="cf-base">разметка</span>'}${cab?` · ${cab}`:''}</div>
        ${canc?'<span class="cf-chip canc">отменён</span>':''}
        ${hw?`<span class="cf-chip hw">ДЗ: ${hw.length}</span>`:''}
      </div>`;
    }).join('') + extras.map(r=>`
      <div class="cf-item week-only" data-week="${r.id}" data-date="${date}">
        <div class="cf-top"><span class="t">${r.start}–${r.finish}</span>
          ${g.canTomorrow ? `<button class="cf-act" onclick="event.stopPropagation();weekDel('${g.id}','${r.id}')"
            title="Убрать урок этой недели" aria-label="Убрать урок этой недели">✕</button>` : ''}</div>
        <div class="sub">${r.subject ? esc(r.subject) : 'только эта неделя'}</div>
        <span class="cf-chip week">эта неделя</span>
      </div>`).join('') || '<div class="cf-empty">нет уроков</div>';
    return `<div class="cf-day" data-day="${wd}"
        ondragover="cfDragOver(event)" ondragleave="cfDragLeave(event)"
        ondrop="cfDrop(event,'${g.id}',${wd})">
      <h4>${DAY_NAMES[wd-1]} ${fmtRuDate(date)}</h4>${items}</div>`;
  }).join('');
  const empty = !(S.sched || []).length;
  return `
    <div class="cf-notifs">${typeof notifsBanner === 'function' ? notifsBanner() : ''}</div>
    <div class="cf-scope">
      <button class="cf-scopebtn${scope === 'week' ? ' on' : ''}" onclick="setCfScope('week')" title="Показать и поправить именно эту неделю">Эта неделя</button>
      <button class="cf-scopebtn${scope === 'global' ? ' on' : ''}" onclick="setCfScope('global')" title="Базовая сетка — действует на все недели">Глобально</button>
      ${empty ? '<span class="cf-sconehint">расписание пустое — начните с разметки</span>' : ''}
    </div>
    ${scope === 'global' ? cfCtorHTML(g) : ''}
    ${S.cfDirty ? `<div class="cf-dirtybar">
      <span class="cf-dirtybar-t">Не сохранено</span>
      <button class="cf-dirtybar-b sun" onclick="cfSave()">Сохранить</button>
      <button class="cf-dirtybar-b" onclick="cfUndo()" ${(S.cfUndo||[]).length ? '' : 'disabled'}>Отменить последнее</button>
    </div>` : ''}
    <div class="cf-head">
      <div class="cf-title">
        ${scope === 'week' ? `<div class="cf-weeknav">
          <button type="button" onclick="cfWeekNav(-1)" title="Предыдущая неделя" aria-label="Предыдущая неделя">‹</button>
          <span>${fmtRuDate(isoLocal(days[0]))} — ${fmtRuDate(isoLocal(days[5]))}</span>
          <button type="button" onclick="cfWeekNav(1)" title="Следующая неделя" aria-label="Следующая неделя">›</button>
        </div>` : `${fmtRuDate(isoLocal(days[0]))} — ${fmtRuDate(isoLocal(days[5]))}`}
        <span class="cf-hint">уроки можно перетаскивать между днями</span></div>
      <button class="cf-close" onclick="closeCalFocus()" aria-label="Закрыть">✕</button>
    </div>
    <div class="cf-row">${cols}</div>`;
}
function ctorState(){
  if(!S.ctor){
    S.ctor = {
      start: '08:30',
      brk: 10,
      dur: 45,
      open: true,
      days: [1,2,3,4,5,6],
      rows: [
        {dur: 45, cab: ''},
        {dur: 45, cab: ''},
        {dur: 45, cab: ''},
        {dur: 45, cab: ''},
        {dur: 45, cab: ''},
        {dur: 45, cab: ''},
        {dur: 45, cab: ''}
      ]
    };
  }
  return S.ctor;
}
const _m2t = m => String(Math.floor(m / 60) % 24).padStart(2,'0') + ':' + String(m % 60).padStart(2,'0');
const _t2m = t => { const x = String(t||'').match(/(\d{1,2})[:.](\d{2})/); return x ? (+x[1])*60 + (+x[2]) : 8*60 + 30; };
function ctorTimes(st){
  let t = _t2m(st.start);
  return st.rows.map(r => {
    const dur = Math.max(5, Math.min(120, +r.dur || 45));
    const s = t, f = t + dur;
    const brk = (r.brk != null) ? r.brk : st.brk;
    t = f + Math.max(0, Math.min(60, +brk || 0));
    return {start: _m2t(s), finish: _m2t(f), dur};
  });
}
function setCfScope(scope){
  S.cfScope = scope;
  if(scope === 'global') ctorState();
  paintCalFocus();
}
function cfCtorHTML(g){
  const st = ctorState();
  return `<div class="cf-ctor">
    <div class="cf-ctor-head">🧱 Конструктор разметки
      <span class="cf-ctor-sub">только время и длительность · названия и кабинеты — потом</span>
      <button class="cf-ctor-toggle" type="button" onclick="ctorToggle()">${st.open ? 'Свернуть' : 'Показать'}</button>
    </div>
    ${st.open ? cfCtorBody(g) : ''}
  </div>`;
}
function ctorRepaint(){
  if(document.getElementById('calfocus')) paintCalFocus();
  else if(document.getElementById('wz-ctor')) openWizardSched();
}
function ctorToggle(){
  const st = ctorState();
  st.open = !st.open;
  ctorRepaint();
}
function cfCtorBody(g){
  const st = ctorState();
  const times = ctorTimes(st);
  const rows = st.rows.map((r,i)=>{
    const row = `
    <div class="cf-ctor-row">
      <span class="cf-ctor-n">${i+1}</span>
      <span class="cf-ctor-time">${times[i].start}–${times[i].finish}</span>
      <div class="cf-step" title="Длительность урока">
        <button type="button" onclick="ctorStepDur(${i},-5,event)" aria-label="Короче">-</button>
        <span class="cf-step-val">${r.dur}</span>
        <button type="button" onclick="ctorStepDur(${i},5,event)" aria-label="Дольше">+</button>
      </div>
      <button class="cf-ctor-x" type="button" onclick="ctorDel(${i})" title="Убрать урок" aria-label="Убрать урок">✕</button>
    </div>`;
    if(i >= st.rows.length-1) return row;
    const brk = (r.brk != null) ? r.brk : st.brk;
    return row + `
    <div class="cf-gap">
      <span class="cf-gap-line"></span>
      <div class="cf-step cf-step-brk" title="Перемена после ${i+1}-го урока">
        <button type="button" onclick="ctorStepRowBrk(${i},-5,event)" aria-label="Меньше перемену">-</button>
        <span class="cf-step-val">${brk}</span>
        <button type="button" onclick="ctorStepRowBrk(${i},5,event)" aria-label="Больше перемену">+</button>
      </div>
      <span class="cf-gap-label">перемена</span>
    </div>`;
  }).join('');

  const days = [1,2,3,4,5,6].map(d=>`
    <label class="cf-daypill">
      <input type="checkbox" ${st.days.includes(d)?'checked':''} onchange="ctorDay(${d},this.checked)">
      <span>${DAY_NAMES[d-1]}</span>
    </label>`).join('');

  const total = st.rows.reduce((a,r)=>a + (+r.dur||45), 0);
  return `
    <div class="cf-ctor-top">
      <label class="cf-ctor-field"><span>Начало</span>
        <input type="time" value="${st.start}" onchange="ctorStart(this)"></label>
      <div class="cf-ctor-field"><span>Урок, мин</span>
        <div class="cf-step cf-step-wide">
          <button type="button" onclick="ctorStepAll(-5,event)" aria-label="Короче">-</button>
          <span class="cf-step-val">${st.dur}</span>
          <button type="button" onclick="ctorStepAll(5,event)" aria-label="Дольше">+</button>
        </div></div>
      <div class="cf-ctor-field"><span>Перемена</span>
        <div class="cf-step cf-step-wide">
          <button type="button" onclick="ctorStepBreak(-5,event)" aria-label="Меньше">-</button>
          <span class="cf-step-val">${st.brk}</span>
          <button type="button" onclick="ctorStepBreak(5,event)" aria-label="Больше">+</button>
        </div></div>
      <div class="cf-ctor-field"><span>Уроков</span>
        <div class="cf-step cf-step-wide">
          <button type="button" onclick="ctorStepCount(-1)" aria-label="Меньше">-</button>
          <span class="cf-step-val">${st.rows.length}</span>
          <button type="button" onclick="ctorStepCount(1)" aria-label="Больше">+</button>
        </div></div>
    </div>
    <div class="cf-ctor-body">
      <div class="cf-ctor-list">${rows}</div>
      <div class="cf-ctor-side">
        <div class="cf-side-block">
          <div class="cf-side-title">Дни</div>
          <div class="cf-ctor-days">${days}</div>
        </div>
        <div class="cf-side-block cf-side-sum">
          <div><span>Уроков</span><b>${st.rows.length}</b></div>
          <div><span>Перемен</span><b>${st.rows.length-1}</b></div>
          <div><span>Конец дня</span><b>${times[times.length-1].finish}</b></div>
          <div><span>Всего</span><b>${total} мин</b></div>
        </div>
        ${g ? `<button class="btn sun cf-side-go" onclick="ctorApply()">Создать разметку</button>
        <div class="cf-progress" id="ctor-progress" aria-hidden="true"><i></i></div>` : ''}
        <div class="cf-ctor-hint">${st.days.length} дн. × ${st.rows.length} уроков</div>
      </div>
    </div>`;
}
const _clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const _step = (delta, ev) => ev && ev.shiftKey ? Math.sign(delta) : delta;
function ctorStepAll(delta, ev){
  const st = ctorState();
  delta = _step(delta, ev);
  st.dur = _clamp((+st.dur || 45) + delta, 15, 120);
  st.rows.forEach(r => r.dur = st.dur);
  ctorRepaint();
}
function ctorStepDur(i, delta, ev){
  const st = ctorState();
  if(!st.rows[i]) return;
  delta = _step(delta, ev);
  st.rows[i].dur = _clamp((+st.rows[i].dur || 45) + delta, 5, 120);
  ctorRepaint();
}
function ctorStepBreak(delta, ev){
  const st = ctorState();
  delta = _step(delta, ev);
  st.brk = _clamp((+st.brk || 0) + delta, 0, 60);
  st.rows.forEach(r => r.brk = st.brk);
  ctorRepaint();
}
function ctorStepRowBrk(i, delta, ev){
  const st = ctorState();
  if(!st.rows[i] || i >= st.rows.length-1) return;
  delta = _step(delta, ev);
  const cur = (st.rows[i].brk != null) ? st.rows[i].brk : st.brk;
  st.rows[i].brk = _clamp((+cur || 0) + delta, 0, 60);
  ctorRepaint();
}
function ctorStepCount(delta){
  const st = ctorState();
  const n = _clamp(st.rows.length + delta, 1, 10);
  while(st.rows.length < n) st.rows.push({dur: st.dur || 45, brk: st.brk, cab: ''});
  while(st.rows.length > n) st.rows.pop();
  ctorRepaint();
}
function ctorIn(i, k, inp){
  const st = ctorState();
  if(!st.rows[i]) return;
  st.rows[i][k] = k === 'dur' ? (parseInt(inp.value, 10) || 45) : inp.value;
  refreshCtorTimes();
}
function ctorStart(inp){ ctorState().start = inp.value || '08:30'; refreshCtorTimes(); }
function ctorBreak(inp){ ctorState().brk = Math.max(0, Math.min(60, parseInt(inp.value, 10) || 0)); refreshCtorTimes(); }
function ctorAdd(){
  const st = ctorState();
  if(st.rows.length >= 10) return toast('Максимум 10 уроков в день','info');
  st.rows.push({dur: st.rows.length ? st.rows[st.rows.length-1].dur : (st.dur || 45), brk: st.brk, cab: ''});
  paintCalFocus();
}
function ctorDel(i){
  const st = ctorState();
  if(st.rows.length <= 1) return;
  st.rows.splice(i, 1);
  paintCalFocus();
}
function ctorDay(d, on){
  const st = ctorState();
  if(on){ if(!st.days.includes(d)) st.days.push(d); }
  else st.days = st.days.filter(x => x !== d);
  st.days.sort((a,b)=>a-b);
  ctorRepaint();
}
function refreshCtorTimes(){
  const box = document.querySelector('#calfocus .cf-ctor-rows'); if(!box) return;
  const times = ctorTimes(ctorState());
  [...box.querySelectorAll('.cf-ctor-row')].forEach((row,i)=>{
    const t = row.querySelector('.cf-ctor-time');
    if(t && times[i]) t.textContent = times[i].start + '–' + times[i].finish;
  });
  const hint = document.querySelector('#calfocus .cf-ctor-hint');
  const st = ctorState();
  if(hint) hint.textContent = st.days.length + ' дн. × ' + st.rows.length + ' уроков';
}
function ctorProgress(state, pct){
  const bar = document.querySelector('#calfocus .cf-progress');
  if(!bar) return;
  const fill = bar.querySelector('i');
  bar.classList.toggle('on', state !== 'off');
  bar.classList.toggle('done', state === 'done');
  bar.classList.toggle('fail', state === 'fail');
  if(fill && pct != null) fill.style.width = pct + '%';
}
async function ctorApply(){
  const g = _groupById(qp('id')); if(!g) return;
  const st = ctorState();
  if(!st.days.length) return toast('Выберите хотя бы один день','err');
  const times = ctorTimes(st);
  const sel = new Set(st.days);
  const rows = (S.sched || [])
    .filter(r => !sel.has(+r.day))
    .map(r => ({day:+r.day, slot:+r.slot, subject:r.subject || '',
                start:r.start, finish:r.finish, cab:r.cab || ''}))
    .sort((a,b) => a.day - b.day || a.slot - b.slot);
  const onDays = (S.sched || []).filter(r => sel.has(+r.day)).length;

  const keepCab = {};
  for(const r of (S.sched || [])) keepCab[(+r.day) + '|' + (+r.slot)] = r.cab || '';
  for(const d of st.days){
    times.forEach((t,i)=>rows.push({
      day: d, slot: i+1, subject: '', start: t.start, finish: t.finish,
      cab: keepCab[d + '|' + (i+1)] || ''
    }));
  }
  if(onDays && !confirm('На выбранных днях уже есть уроки (' + onDays + '). Заменить их разметкой? Остальные дни останутся как есть.')) return;
  const btn = document.querySelector('#calfocus .cf-side-go');
  if(btn){ btn.disabled = true; btn.textContent = 'Создаю…'; }
  let pct = 0;
  ctorProgress('on', 0);
  const timer = setInterval(()=>{
    pct = Math.min(85, pct + 7);
    ctorProgress('on', pct);
  }, 80);
  try{
    const r = await API.post('schedule?a=save', {gid: g.id, rows});
    S.sched = rows.map((row,i)=>({...row, id: 'tmp'+i}));
    const v = await API.get('groups?a=view&id=' + encodeURIComponent(g.id));
    if(v && v.schedule) S.sched = v.schedule;
    clearInterval(timer);
    ctorProgress('done', 100);
    setTimeout(()=>{
      ctorProgress('off', 0);
      paintCalFocus(); paintCalendar(g.id);
      toast('Разметка создана: ' + (times.length * st.days.length) + ' слотов, дни: ' +
        st.days.map(d => DAY_NAMES[d-1]).join(', '),'ok');
    }, 420);
  }catch(err){
    clearInterval(timer);
    ctorProgress('fail', 100);
    setTimeout(()=>ctorProgress('off', 0), 900);
    toast(err.message,'err');
    if(btn){ btn.disabled = false; btn.textContent = 'Создать разметку'; }
  }
}

function openCalFocus(date, slotId){
  const g = _groupById(qp('id')); if(!g) return;
  S.cfScope = (S.sched || []).length ? (S.cfScope || 'week') : 'global';
  closeCalFocus(true);
  const el = document.createElement('div');
  el.id = 'calfocus'; el.className = 'calfocus';
  el.innerHTML = `<div class="cf-panel">${calFocusInner(g)}</div>`;
  document.body.appendChild(el);
  document.body.classList.add('calfocus-open');
  void el.offsetWidth;
  el.classList.add('on');
  el.addEventListener('click', e=>{ if(e.target === el) closeCalFocus(); });
  if(!_cfEscBound){ document.addEventListener('keydown', _cfEsc); _cfEscBound = true; }
}
function closeCalFocus(instant){
  if(!instant && S.cfDirty){
    if(!confirm('Есть несохранённые изменения расписания. Закрыть без сохранения?')) return;
    S.cfDirty = false; S.cfUndo = [];
  }
  const el = document.getElementById('calfocus');
  document.body.classList.remove('calfocus-open');
  if(_cfEscBound){ document.removeEventListener('keydown', _cfEsc); _cfEscBound = false; }
  if(!el) return;
  el.classList.remove('on');
  if(instant) el.remove(); else setTimeout(()=>el.remove(), 280);
}
function paintCalFocus(){
  const box = document.getElementById('calfocus'); if(!box) return;
  const g = _groupById(qp('id')); if(!g) return;
  const panel = box.querySelector('.cf-panel');
  if(panel) panel.innerHTML = calFocusInner(g);
}
function cfWeekNav(delta){
  const gid = qp('id');
  S.weekOff = (S.weekOff || 0) + delta;
  S.cfScope = 'week';
  if(gid) paintCalendar(gid);
  paintCalFocus();
}
function calFocusAdd(gid){
  S.cfScope = 'global';
  ctorState();
  paintCalFocus();
}

function blocksOf(gid){
  S.blocks = S.blocks || {};
  if(!S.blocks[gid]){
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem('hw_blocks:' + gid) || '[]'); } catch(e){}
    S.blocks[gid] = Array.isArray(saved) ? saved : [];
  }
  return S.blocks[gid];
}
function blocksSave(gid){
  try { localStorage.setItem('hw_blocks:' + gid, JSON.stringify(blocksOf(gid))); } catch(e){}
}
function blockDur(r){
  const m = t => { const x = String(t||'').match(/(\d{1,2})[:.](\d{2})/); return x ? (+x[1])*60 + (+x[2]) : null; };
  const a = m(r.start), b = m(r.finish);
  return (a != null && b != null && b > a) ? (b - a) : 45;
}
function blocksHTML(gid){
  const arr = blocksOf(gid);
  if(!arr.length) return '<div class="cp-empty">пусто — нажмите +</div>';
  return arr.map((b,i)=>`<div class="cp-block" draggable="true"
      ondragstart="blockDragStart(event,${i})" ondragend="blockDragEnd(event)"
      title="Перетащите в день — урок встанет в конец дня">
      <b>${b.subject ? esc(b.subject) : 'без названия'}</b>
      <button class="cp-x" onclick="event.stopPropagation();blockRemove(${i})" title="Убрать блок" aria-label="Убрать блок">✕</button>
    </div>`).join('');
}
function cpHTML(g){
  const global = (S.cfScope || 'week') === 'global';
  if(!global){
    const nl = newWeekState();
    return `
    <h4 class="cp-title">Неделя</h4>
    <div class="cp-newlesson">
      <div class="cp-side-title">Новый урок на эту неделю</div>
      <div class="cp-nl-row"><span>Длительность</span>
        <div class="cf-step cf-step-wide">
          <button type="button" onclick="nlStep('dur',-5,event)">-</button>
          <span class="cf-step-val">${nl.dur}</span>
          <button type="button" onclick="nlStep('dur',5,event)">+</button>
        </div></div>
      <div class="cp-nl-row"><span>Перемена до</span>
        <div class="cf-step cf-step-wide">
          <button type="button" onclick="nlStep('gap',-5,event)">-</button>
          <span class="cf-step-val">${nl.gap}</span>
          <button type="button" onclick="nlStep('gap',5,event)">+</button>
        </div></div>
      ${g.canTomorrow?`<button class="cp-act sun" onclick="newWeekChip()">Создать урок</button>`:''}
      ${nl.chip ? `<div class="cp-chip-lesson" draggable="true"
          ondragstart="newLessonDragStart(event)" ondragend="newLessonDragEnd()"
          title="Перетащите в нужный день">урок · ${nl.dur} мин → в день</div>
        <div class="cp-nl-days">${[1,2,3,4,5,6].map(d=>`
          <button type="button" class="cp-nl-day" onclick="addWeekLesson('${g.id}',${d})"
            title="Добавить урок на ${DAY_NAMES[d-1]}">${DAY_NAMES[d-1]}</button>`).join('')}</div>` : ''}
    </div>
    <div class="cp-folder">
      <div class="cp-folder-head">
        <span class="cp-folder-name">Блоки</span>
        ${g.canSchedule?`<button class="cp-add" onclick="blockMenu('${g.id}')" title="Блоки уроков" aria-label="Блоки уроков">+</button>`:''}
      </div>
      <div id="cp-blocks" class="cp-blocks">${blocksHTML(g.id)}</div>
    </div>
    <div class="cp-actions">
      ${g.canTomorrow?`<button class="cp-act" onclick="cancelWeek('${g.id}')">Отменить неделю</button>
      <button class="cp-act" onclick="restoreWeek('${g.id}')">Вернуть всё</button>`:''}
    </div>`;
  }
  return `
    <h4 class="cp-title">Глобально</h4>
    <div class="cp-folder">
      <div class="cp-folder-head">
        <span class="cp-folder-name">Блоки</span>
        ${g.canSchedule?`<button class="cp-add" onclick="blockMenu('${g.id}')" title="Блоки уроков" aria-label="Блоки уроков">+</button>`:''}
      </div>
      <div id="cp-blocks" class="cp-blocks">${blocksHTML(g.id)}</div>
    </div>
    <div class="cp-trash">Отпустите,<br>чтобы удалить</div>`;
}
function renderBlocks(){
  const box = document.getElementById('cp-blocks'); if(!box) return;
  box.innerHTML = blocksHTML(qp('id'));
}
function blockMenu(gid){
  const arr = blocksOf(gid);
  openModal(`
    <h3 style="font-size:20px;margin-bottom:6px">Блоки уроков</h3>
    <p class="dim" style="font-size:13px">Перетащите блок на урок в разметке — название подставится в него.
      «+» создаёт новый блок.</p>
    <div class="blockmenu" style="margin-top:12px">
      ${arr.length ? arr.map((b,i)=>`<div class="blockpick" draggable="true"
          ondragstart="blockDragStart(event,${i})" ondragend="blockDragEnd(event)"
          title="Перетащите на урок в разметке">
          <b>${b.subject ? esc(b.subject) : 'без названия'}</b>
          <button class="cp-x" onclick="event.stopPropagation();blockRemove(${i});blockMenu('${gid}')" title="Убрать блок">✕</button>
        </div>`).join('') : '<div class="dim" style="font-size:13px">пока пусто</div>'}
    </div>
    <div class="row" style="margin-top:14px;gap:8px;flex-wrap:wrap">
      <input id="block-name" placeholder="Название урока" style="flex:1;min-width:180px">
      <button class="btn sun" onclick="blockAddNamed('${gid}')">+ Добавить урок</button>
    </div>
    <div class="row" style="margin-top:10px"><button class="btn ghost" onclick="closeModal()">Закрыть</button></div>`);
}
function blockAddNamed(gid){
  const el = document.getElementById('block-name');
  const name = (el ? el.value : '').trim();
  if(!name) return toast('Введите название','err');
  const arr = blocksOf(gid);
  if(arr.length >= 20) return toast('Хватит блоков','info');
  arr.push({subject: name, cab: ''});
  blocksSave(gid);
  renderBlocks(); blockMenu(gid);
  toast('Блок: ' + esc(name), 'ok');
}
function blockAddDefault(gid){
  const arr = blocksOf(gid);
  if(arr.length >= 20) return toast('Хватит блоков','info');
  arr.push({subject: '', cab: ''});
  blocksSave(gid);
  renderBlocks();
  toast('Блок добавлен — перетащите в день','ok');
}
function blockDurStep(i, delta, ev){
  const arr = blocksOf(qp('id'));
  const b = arr[i]; if(!b) return;
  const step = ev && ev.shiftKey ? Math.sign(delta) : delta;
  b.dur = Math.max(15, Math.min(180, (+b.dur || 40) + step));
  blocksSave(qp('id'));
  renderBlocks();
}
function openBlockMenu(gid){
  const seen = new Map();
  for(const r of (S.sched || [])){
    const sub = String(r.subject || '').trim(); if(!sub) continue;
    const key = sub.toLowerCase() + '|' + String(r.cab || '').trim();
    if(!seen.has(key)) seen.set(key, {subject: sub, cab: String(r.cab || '').trim(), dur: blockDur(r)});
  }
  if(!seen.size){
    for(const r of (S.sched || [])){
      const key = 't|' + r.start + '|' + r.finish;
      if(!seen.has(key)) seen.set(key, {
        subject: '', cab: '', dur: blockDur(r),
        label: String(r.start || '') + '–' + String(r.finish || '')
      });
    }
  }
  S.blockPick = [...seen.values()];
  if(!S.blockPick.length) return toast('Сначала задайте разметку', 'err');
  openModal(`
    <h3 style="font-size:20px;margin-bottom:6px">Какой урок добавить?</h3>
    <p class="dim" style="font-size:13px">Урок появится в папке «Блоки» — перетащите его в нужный день.</p>
    <div class="blockmenu" style="margin-top:12px">
      ${S.blockPick.map((b,i)=>`<button class="blockpick" onclick="addBlockPick(${i})">
        <b>${b.subject ? esc(b.subject) : esc(b.label || 'урок')}</b><span>${b.cab?'каб. '+esc(b.cab)+' · ':''}${b.dur} мин</span></button>`).join('')}
    </div>
    <div class="row" style="margin-top:16px"><button class="btn ghost" onclick="closeModal()">Отмена</button></div>`);
}
function addBlockPick(i){
  const b = (S.blockPick || [])[i]; if(!b) return;
  blocksOf(qp('id')).push({subject: b.subject || '', cab: b.cab || '', dur: b.dur || 45});
  closeModal(); renderBlocks();
  toast('Блок: ' + (b.subject || (b.label || 'урок')), 'ok');
}
function blockRemove(i){
  const gid = qp('id');
  const arr = blocksOf(gid);
  arr.splice(i, 1);
  blocksSave(gid);
  renderBlocks();
}
function blockDragStart(e, i){
  CF_BLOCK = i;
  try{
    e.dataTransfer.setData('application/x-block', String(i));
    e.dataTransfer.effectAllowed = 'copy';
    const c = document.createElement('canvas'); c.width = c.height = 1;
    e.dataTransfer.setDragImage(c, 0, 0);
  }catch(err){}
  e.currentTarget.classList.add('drag');
}
function blockDragEnd(){
  CF_BLOCK = null;
  document.querySelectorAll('.cp-block.drag').forEach(d=>d.classList.remove('drag'));
  document.querySelectorAll('.cf-day.over').forEach(d=>d.classList.remove('over'));
  clearCfGhost();
}
function cpDragOver(e){
  const panel = e.currentTarget;
  if(panel.dataset.trash !== '1' || !CF_DRAG) return;
  e.preventDefault();
  try{ e.dataTransfer.dropEffect = 'move'; }catch(err){}
  panel.classList.add('trash-over');
}
function cpDragLeave(e){
  if(e.currentTarget.contains(e.relatedTarget)) return;
  e.currentTarget.classList.remove('trash-over');
}
function cpDrop(e){
  const panel = e.currentTarget;
  panel.classList.remove('trash-over');
  if(panel.dataset.trash !== '1' || !CF_DRAG) return;
  e.preventDefault();
  const sid = CF_DRAG;
  CF_DRAG = null;
  trashLesson(sid);
}
async function trashLesson(sid){
  const gid = qp('id');
  const row = (S.sched || []).find(r => r.id === sid);
  const day = row ? +row.day : null;
  try{
    const res = await API.post('schedule?a=del', {gid, id: sid});
    if(res && res.rows && day != null)
      S.sched = (S.sched || []).filter(r => +r.day !== day).concat(res.rows);
    toast(row ? ('Урок удалён: ' + esc(row.subject)) : 'Урок удалён', 'info');
  }catch(err){ toast(err.message, 'err'); }
  paintCalFocus(); paintCalendar(gid);
}

async function blockDrop(gid, day, i){
  const b = blocksOf(gid)[i]; if(!b) return;
  try{
    const res = await API.post('schedule?a=add', {gid, day, subject: b.subject, cab: b.cab || '', dur: b.dur || 45});
    if(res && res.rows) S.sched = (S.sched || []).filter(r=>+r.day !== day).concat(res.rows);
    toast('Урок добавлен: ' + esc(b.subject), 'ok');
  }catch(err){ toast(err.message, 'err'); }
  paintCalFocus(); paintCalendar(gid);
}

function weekPairs(onlyCancelled){
  const days = weekDates(S.weekOff || 0), out = [];
  for(const d of days){
    const wd = d.getDay(); if(wd === 0) continue;
    const date = isoLocal(d);
    for(const r of (S.sched || [])){
      if(+r.day !== wd) continue;
      const has = S.cancels.has(date + '|' + r.id);
      if(onlyCancelled === has) out.push([date, r.id]);
    }
  }
  return out;
}
async function cancelWeek(gid){
  const pairs = weekPairs(false);
  if(!pairs.length) return toast('На этой неделе нет уроков', 'info');
  pairs.forEach(([date,id])=>S.cancels.add(date + '|' + id));
  S.audit = [];
  paintCalFocus(); paintCalendar(gid);
  const res = await Promise.allSettled(pairs.map(([date,id])=>API.post('schedule?a=cancel',{gid,date,slot:id})));
  const bad = res.filter(x=>x.status === 'rejected');
  if(bad.length) toast((bad[0].reason && bad[0].reason.message) || 'Не всё отменилось', 'err');
  else toast('Неделя отменена: ' + pairs.length, 'info');
}
async function restoreWeek(gid){
  const pairs = weekPairs(true);
  if(!pairs.length) return toast('Отмен на этой неделе нет', 'info');
  pairs.forEach(([date,id])=>S.cancels.delete(date + '|' + id));
  S.audit = [];
  paintCalFocus(); paintCalendar(gid);
  const res = await Promise.allSettled(pairs.map(([date,id])=>API.post('schedule?a=uncancel',{gid,date,slot:id})));
  const bad = res.filter(x=>x.status === 'rejected');
  if(bad.length) toast((bad[0].reason && bad[0].reason.message) || 'Не всё вернулось', 'err');
  else toast('Отмены сняты: ' + pairs.length, 'info');
}

function editCab(e, btn){
  e.preventDefault(); e.stopPropagation();
  const item = btn.closest('.cf-item');
  const gid = btn.dataset.gid, slot = btn.dataset.slot, cur = btn.dataset.cab || '';
  const inp = document.createElement('input');
  inp.className = 'cf-cab-inp';
  inp.value = cur; inp.maxLength = 16; inp.placeholder = 'каб.';
  inp.size = 7;
  item.draggable = false;
  btn.replaceWith(inp);
  inp.focus(); inp.select();
  let done = false;
  const finish = async (save) => {
    if(done) return; done = true;
    const v = inp.value.trim().slice(0, 16);
    if(!save || v === cur){ paintCalFocus(); return; }
    try{
      await API.post('schedule?a=cab', {gid, id: slot, cab: v});
      const row = (S.sched || []).find(x => x.id === slot);
      if(row) row.cab = v;
      toast(v ? 'Кабинет: ' + esc(v) : 'Кабинет убран', 'ok');
    }catch(err){ toast(err.message, 'err'); }
    paintCalFocus();
  };
  inp.addEventListener('keydown', ev=>{
    if(ev.key === 'Enter'){ ev.preventDefault(); finish(true); }
    else if(ev.key === 'Escape'){ ev.preventDefault(); finish(false); }
  });
  inp.addEventListener('blur', ()=>finish(true));
  inp.addEventListener('mousedown', ev=>ev.stopPropagation());
  inp.addEventListener('dragstart', ev=>ev.preventDefault());
}

let CF_DRAG = null;
let CF_BLOCK = null;
let CF_GHOST_DAY = null;
let CF_NEW = false;
function cfPushUndo(){
  S.cfUndo = S.cfUndo || [];
  S.cfUndo.push(JSON.parse(JSON.stringify(S.sched || [])));
  if(S.cfUndo.length > 30) S.cfUndo.shift();
  S.cfDirty = true;
}
async function cfSave(){
  const gid = qp('id'); if(!gid) return;
  const rows = (S.sched || []).map(r => ({day:+r.day, slot:+r.slot, subject:r.subject || '',
    start:r.start, finish:r.finish, cab:r.cab || ''}));
  try{
    await API.post('schedule?a=save', {gid, rows});
    const v = await API.get('groups?a=view&id=' + encodeURIComponent(gid));
    if(v && v.schedule) S.sched = v.schedule;
    S.cfDirty = false; S.cfUndo = [];
    paintCalFocus(); paintCalendar(gid);
    toast('Расписание сохранено','ok');
  }catch(err){ toast(err.message,'err'); }
}
function cfUndo(){
  const prev = (S.cfUndo || []).pop();
  if(!prev) return toast('Нечего отменять','info');
  S.sched = prev;
  S.cfDirty = true;
  paintCalFocus(); paintCalendar(qp('id'));
  toast('Отменено последнее действие','info');
}

function newWeekState(){
  S.newWeek = S.newWeek || {dur: 40, gap: 10, chip: false};
  return S.newWeek;
}
function nlStep(key, delta, ev){
  const st = newWeekState();
  const step = ev && ev.shiftKey ? Math.sign(delta) : delta;
  if(key === 'dur') st.dur = Math.max(15, Math.min(120, (+st.dur || 40) + step));
  else st.gap = Math.max(0, Math.min(60, (+st.gap || 0) + step));
  paintCalFocus();
}
function newWeekChip(){
  const st = newWeekState();
  st.chip = true;
  paintCalFocus();
  toast('Перетащите «урок» в нужный день','info');
}
function newLessonDragStart(e){
  CF_NEW = true;
  try{
    e.dataTransfer.setData('text/plain', 'new-week-lesson');
    e.dataTransfer.effectAllowed = 'copy';
    const c = document.createElement('canvas'); c.width = c.height = 1;
    e.dataTransfer.setDragImage(c, 0, 0);
  }catch(err){}
}
function newLessonDragEnd(){ CF_NEW = false;
  document.querySelectorAll('.cf-day.over').forEach(d=>d.classList.remove('over')); }
async function addWeekLesson(gid, wd){
  const st = newWeekState();
  const days = weekDates(S.weekOff || 0);
  const date = isoLocal(days[wd-1]);
  const all = [...(S.sched || []).filter(r => +r.day === wd),
               ...(S.weekRows || []).filter(r => r.date === date)]
    .sort((a,b)=>String(a.start).localeCompare(String(b.start)));
  const last = all[all.length-1];
  const startM = last ? _t2m(last.finish) + (+st.gap || 0) : _t2m('08:30');
  const start = _m2t(startM), finish = _m2t(startM + (+st.dur || 40));
  try{
    const r = await API.post('schedule?a=week_add', {gid, date, start, finish});
    S.weekRows = S.weekRows || [];
    S.weekRows.push({id: r.id, date, slot: r.slot, subject: '', start, finish, cab: ''});
    st.chip = false;
    paintCalFocus(); paintCalendar(gid);
    toast('Урок на ' + date + ' · ' + start + '–' + finish,'ok');
  }catch(err){ toast(err.message,'err'); }
}
async function weekDel(gid, id){
  try{
    await API.post('schedule?a=week_del', {gid, id});
    S.weekRows = (S.weekRows || []).filter(r => String(r.id) !== String(id));
    paintCalFocus(); paintCalendar(gid);
    toast('Урок этой недели убран','info');
  }catch(err){ toast(err.message,'err'); }
}

function cfItemOver(e){
  if(CF_BLOCK == null) return;
  e.preventDefault(); e.stopPropagation();
  e.currentTarget.classList.add('blockover');
}
function cfItemLeave(e){ e.currentTarget.classList.remove('blockover'); }
async function cfItemDrop(e, gid, slotId){
  if(CF_BLOCK == null) return;
  e.preventDefault(); e.stopPropagation();
  e.currentTarget.classList.remove('blockover');
  const i = CF_BLOCK; CF_BLOCK = null;
  const b = blocksOf(gid)[i];
  if(!b || !b.subject) return toast('Сначала задайте название блока','info');
  cfPushUndo();
  S.sched = (S.sched || []).map(r => String(r.id) === String(slotId) ? {...r, subject: b.subject} : r);
  paintCalFocus(); paintCalendar(gid);
  toast('Название «' + esc(b.subject) + '» — не забудьте сохранить','info');
}
function cfDragStart(e, id){
  CF_DRAG = id;
  try{
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    e.dataTransfer.setDragImage(c, 0, 0);
  }catch(err){}
  e.currentTarget.classList.add('drag');
}
function cfDragEnd(){
  CF_DRAG = null;
  clearCfGhost();
  document.querySelectorAll('.cf-day.over').forEach(d=>d.classList.remove('over'));
  document.querySelectorAll('.cf-item.drag').forEach(d=>d.classList.remove('drag'));
  document.querySelectorAll('.cf-side.trash-over').forEach(p=>p.classList.remove('trash-over'));
}
function clearCfGhost(){
  document.querySelectorAll('.cf-ghost').forEach(g=>g.remove());
  CF_GHOST_DAY = null;
}
function cfDropIndex(col, y){
  const items = [...col.querySelectorAll('.cf-item:not(.cf-ghost)')];
  for(let i = 0; i < items.length; i++){
    const r = items[i].getBoundingClientRect();
    if(y < r.top + r.height / 2) return i;
  }
  return items.length;
}
function cfShowGhost(col, idx){
  const key = col.getAttribute('data-day') + ':' + idx;
  if(CF_GHOST_DAY === key) return;
  clearCfGhost();
  CF_GHOST_DAY = key;
  const r = (S.sched || []).find(x=>x.id === CF_DRAG);
  const gh = document.createElement('div');
  gh.className = 'cf-ghost';
  gh.innerHTML = r
    ? `<div class="t">${r.start}–${r.finish}</div><div class="sub">${esc(r.subject)}</div>`
    : 'сюда';
  const items = [...col.querySelectorAll('.cf-item:not(.cf-ghost)')];
  col.insertBefore(gh, items[idx] || null);
}
function cfDragOver(e){
  e.preventDefault();
  try{ e.dataTransfer.dropEffect = CF_BLOCK === null ? 'move' : 'copy'; }catch(err){}
  const col = e.currentTarget;
  col.classList.add('over');
  if(CF_BLOCK === null) cfShowGhost(col, cfDropIndex(col, e.clientY));
}
function cfDragLeave(e){
  if(e.currentTarget.contains(e.relatedTarget)) return;
  e.currentTarget.classList.remove('over');
  clearCfGhost();
}
function cfDrop(e, gid, day){
  e.preventDefault();
  const col = e.currentTarget;
  if(CF_NEW){
    CF_NEW = false;
    clearCfGhost();
    document.querySelectorAll('.cf-day.over').forEach(d=>d.classList.remove('over'));
    addWeekLesson(gid, day);
    return;
  }
  if(CF_BLOCK !== null){
    const idxB = CF_BLOCK;
    clearCfGhost();
    document.querySelectorAll('.cf-day.over').forEach(d=>d.classList.remove('over'));
    blockDrop(gid, day, idxB);
    return;
  }
  const idx = cfDropIndex(col, e.clientY);
  const items = [...col.querySelectorAll('.cf-item:not(.cf-ghost)')];
  const before = items[idx] ? items[idx].getAttribute('data-slot') : '';
  const id = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || CF_DRAG;
  clearCfGhost();
  document.querySelectorAll('.cf-day.over').forEach(d=>d.classList.remove('over'));
  if(id) moveSlot(gid, id, day, before);
}
async function moveSlot(gid, sid, day, before){
  try{
    const res = await API.post('schedule?a=move', {gid, id: sid, day, before: before || ''});
    if(res && res.rows){
      const days = new Set(res.rows.map(r=>+r.day));
      S.sched = (S.sched || []).filter(r=>!days.has(+r.day)).concat(res.rows);
    }
  }catch(err){
    toast(err.message, 'err');
  }
  paintCalFocus(); paintCalendar(gid);
}

async function cancelSlot(gid,date,slotId,off){
  S.weekOff=off;
  const had=_setCancelled(gid,date,slotId,true);
  try{
    await API.post('schedule?a=cancel',{gid,date,slot:slotId});
    toast('Урок отменён — ДЗ перенесено на следующий урок предмета','info');
  }catch(err){
    if(!had) _setCancelled(gid,date,slotId,false);
    toast(err.message,'err');
  }
}
async function uncancelSlot(gid,date,slotId,off){
  S.weekOff=off;
  const had=_setCancelled(gid,date,slotId,false);
  try{ await API.post('schedule?a=uncancel',{gid,date,slot:slotId}); }
  catch(err){
    if(had) _setCancelled(gid,date,slotId,true);
    toast(err.message,'err');
  }
}

function openAddHw(gid){
  const subs=[...new Set((S.sched||[]).map(r=>r.subject))];
  if(!subs.length) return toast('Сначала задайте расписание','err');
  openModal(`
    <h3 style="font-size:20px;margin-bottom:6px">Новое ДЗ 📚</h3>
    <p class="dim" style="font-size:13px">ДЗ привязано к предмету и активно до ближайшего урока этого предмета.</p>
    <form onsubmit="return submitHw(event,'${gid}')">
      <div class="field"><label>Предмет</label><select id="l-sub">${subs.map(s=>`<option>${esc(s)}</option>`).join('')}</select></div>
      <div class="field"><label>Задание</label><textarea id="l-text" required placeholder="Упражнение 134…"></textarea></div>
      <div class="row" style="margin-top:16px"><button class="btn sun">Опубликовать</button>
      <button type="button" class="btn ghost" onclick="closeModal()">Отмена</button></div>
    </form>`);
}
async function submitHw(e,gid){
  e.preventDefault();
  try{
    const gk=await API.get('groups?a=key&id='+gid);
    if(!gk.wrapped) throw new Error('Нет ключа группы');
    const key=await decryptWrapped(gk.wrapped);
    const iv=rnd(12);
    const ct=await aesGcmEncrypt(key,iv,enc.encode($('#l-text').value));
    await API.post('lessons?a=add',{gid,title:$('#l-sub').value,sub:$('#l-sub').value,
      iv:b64.fromBuf(iv),ct:b64.fromBuf(ct)});
    closeModal(); render(); toast('ДЗ выложено','key');
  }catch(err){ toast(err.message,'err'); }
  return false;
}
async function openEditHw(lid){
  const l=S.lessons.find(x=>x.id===lid); if(!l) return;
  let text=''; try{ text=await decryptLesson(l)||''; }catch(e){}
  const subs=[...new Set((S.sched||[]).map(r=>r.subject))];
  openModal(`
    <h3 style="font-size:20px;margin-bottom:6px">Правка ДЗ ✏️</h3>
    <p class="dim" style="font-size:13px">Править можно любое ДЗ группы — факт правки попадёт в аудит.</p>
    <form onsubmit="return submitEditHw(event,'${lid}')">
      <div class="field"><label>Предмет</label><select id="e-sub">${subs.map(s=>`<option ${s===l.sub?'selected':''}>${esc(s)}</option>`).join('')}</select></div>
      <div class="field"><label>Задание</label><textarea id="e-text" required>${esc(text)}</textarea></div>
      <div class="row" style="margin-top:16px"><button class="btn sun">Сохранить и перешифровать</button>
      <button type="button" class="btn ghost" onclick="closeModal()">Отмена</button></div>
    </form>`);
}
async function submitEditHw(e,lid){
  e.preventDefault();
  const l=S.lessons.find(x=>x.id===lid);
  try{
    const gk=await API.get('groups?a=key&id='+l.gid);
    const key=await decryptWrapped(gk.wrapped);
    const iv=rnd(12);
    const ct=await aesGcmEncrypt(key,iv,enc.encode($('#e-text').value));
    await API.post('lessons?a=edit',{lid,title:$('#e-sub').value,sub:$('#e-sub').value,
      iv:b64.fromBuf(iv),ct:b64.fromBuf(ct)});
    closeModal(); render(); toast('ДЗ исправлено (запись в аудите)','info');
  }catch(err){ toast(err.message,'err'); }
  return false;
}
async function delLesson(lid){
  if(!confirm('Удалить ДЗ?')) return;
  try{ await API.post('lessons?a=del',{lid}); render(); }catch(err){ toast(err.message,'err'); }
}
async function toggleDone(lid){
  const l = (S.lessons||[]).find(x=>x.id===lid) || (S.feed||[]).find(x=>x.id===lid);
  if(!l || !S.ses || !Array.isArray(l.doneBy)){
    try{ await API.post('lessons?a=done',{lid}); render(); }catch(err){ toast(err.message,'err'); }
    return;
  }
  const wasDone = l.doneBy.includes(S.ses.uid);
  const before = l.doneBy.slice();
  l.doneBy = wasDone ? l.doneBy.filter(x=>x!==S.ses.uid) : [...l.doneBy, S.ses.uid];
  applyDoneUI(l, wasDone ? -1 : +1);
  try{
    await API.post('lessons?a=done',{lid});
  }catch(err){
    l.doneBy = before;
    applyDoneUI(l, wasDone ? +1 : -1);
    toast(err.message,'err');
  }
}

async function setReaction(lid, kind){
  const l = (S.lessons||[]).find(x=>x.id===lid) || (S.feed||[]).find(x=>x.id===lid);
  if(!l) return;
  const before = JSON.parse(JSON.stringify(l.reactions || {}));
  const rs = l.reactions = l.reactions || {};
  const my = myReaction(l);
  if(my === kind){
    const n = Math.max(0, ((rs[kind] || {}).n || 1) - 1);
    if(n) rs[kind] = {n, mine:false}; else delete rs[kind];
  } else {
    if(my){
      const n = Math.max(0, ((rs[my] || {}).n || 1) - 1);
      if(n) rs[my] = {n, mine:false}; else delete rs[my];
    }
    rs[kind] = {n: (((rs[kind] || {}).n) || 0) + 1, mine:true};
  }
  rememberReaction(kind);
  paintReactions(l);
  try{
    const r = await API.post('lessons?a=react', {lid, kind});
    if(r && r.reactions){ l.reactions = r.reactions; paintReactions(l); }
  }catch(err){
    l.reactions = before;
    paintReactions(l);
    toast(err.message,'err');
  }
}
function rememberReaction(kind){
  try{
    const a = recentReactions().filter(k=>k!==kind);
    a.unshift(kind);
    localStorage.setItem('hw_reactions_recent', JSON.stringify(a.slice(0,5)));
  }catch(e){}
}
function paintReactions(l){
  document.querySelectorAll('article.lesson[data-lid="'+l.id+'"] .lreactions').forEach(box=>{
    const open = box.classList.contains('open');
    const full = box.classList.contains('full');
    box.innerHTML = reactionBarHTML(l);
    box.classList.toggle('open', open);
    box.classList.toggle('full', full);
  });
}
function toggleReactPop(btn){
  const box = btn.closest('.lreactions');
  if(box) box.classList.toggle('open');
}
function toggleReactFull(btn){
  const box = btn.closest('.lreactions');
  if(box) box.classList.toggle('full');
}
document.addEventListener('click', e=>{
  if(e.target.closest && e.target.closest('.lreactions')) return;
  document.querySelectorAll('.lreactions.open').forEach(b=>b.classList.remove('open'));
});

const LIVE = {timer:null, rev:null, serverRev:null, busy:false, on:false};

function startLivePoll(){
  if(!S.ses) return;
  LIVE.on = true;
  if(!LIVE.timer && !LIVE.busy) LIVE.timer = setTimeout(liveTick, 1000);
}
function stopLivePoll(){
  LIVE.on = false;
  if(LIVE.timer) clearTimeout(LIVE.timer);
  LIVE.timer = null;
}
function liveIds(){
  const seen = new Set();
  for(const l of (S.feed || [])) seen.add(l.id);
  for(const l of (S.lessons || [])) seen.add(l.id);
  return [...seen].slice(0, 60);
}
async function liveTick(){
  LIVE.timer = null;
  if(LIVE.on && !LIVE.timer) LIVE.timer = setTimeout(liveTick, IS_MOBILE ? 4000 : 1000);
  if(!document.hidden && !LIVE.busy){
    LIVE.busy = true;
    try{
      const ids = liveIds();
      const q = ids.length ? ('&ids=' + encodeURIComponent(ids.join(','))) : '';
      const r = await API.get('lessons?a=poll' + q);
      applyLive(r);
      await maybeSilentRefresh();
    }catch(e){ }
    LIVE.busy = false;
  }
  if(LIVE.on && !LIVE.timer) LIVE.timer = setTimeout(liveTick, 1000);
}
function applyLive(r){
  if(!r) return;
  if(r.reactions){
    const byId = new Map();
    for(const l of (S.feed || [])) byId.set(l.id, l);
    for(const l of (S.lessons || [])) byId.set(l.id, l);
    for(const [lid, next] of Object.entries(r.reactions)){
      const l = byId.get(lid);
      if(!l) continue;
      if(JSON.stringify(next) !== JSON.stringify(l.reactions || {})){
        l.reactions = next;
        paintReactions(l);
      }
    }
  }
  if(r.rev) LIVE.serverRev = r.rev;
}
function canSilentRefresh(){
  if(document.querySelector('#modal-root .mcard')) return false;
  const a = document.activeElement;
  if(a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) return false;
  return !SILENT_BUSY;
}
let SILENT_BUSY = false;
async function maybeSilentRefresh(){
  if(LIVE.rev === null){ LIVE.rev = LIVE.serverRev; return; }
  if(!LIVE.serverRev || LIVE.serverRev === LIVE.rev) return;
  if(!canSilentRefresh()) return;
  SILENT_BUSY = true;
  const y = window.scrollY;
  try{
    await render(null, true);
    window.scrollTo(0, y);
    LIVE.rev = LIVE.serverRev;
  }catch(e){}
  SILENT_BUSY = false;
}

function openPublishers(gid){
  const g=S.groups.find(x=>x.id===gid);
  openModal(`
    <h3 style="font-size:20px;margin-bottom:6px">Кто выкладывает ДЗ</h3>
    <p class="dim" style="font-size:13px">Куратор всегда издатель. Назначайте остальных участников.</p>
    <div style="display:grid;gap:8px;margin-top:14px">
      ${g.members.map(m=>`<div class="row" style="justify-content:space-between;background:rgba(255,255,255,.4);border-radius:8px;padding:8px 12px">
        <span>${esc(m.nick)} ${m.id===g.createdBy?'<span class="b cur">куратор</span>':''}</span>
        ${m.id===g.createdBy?'':(S.pubs.includes(m.id)
          ?`<button class="btn tiny ghost" onclick="togglePub('${gid}','${m.id}','remove')">Снять</button>`
          :`<button class="btn tiny sun" onclick="togglePub('${gid}','${m.id}','add')">Назначить</button>`)}
      </div>`).join('')}
    </div>
    <div class="row" style="margin-top:16px"><button class="btn ghost" onclick="closeModal()">Готово</button></div>`);
}
async function togglePub(gid,uid,mode){
  try{
    await API.post('groups?a=publishers',{gid,uid,mode});
    S.pubs=mode==='add'?[...S.pubs,uid]:S.pubs.filter(p=>p!==uid);
    openPublishers(gid); render();
  }catch(err){ toast(err.message,'err'); }
}
async function kickMember(gid,mid){
  if(!confirm('Исключить участника?')) return;
  try{ await API.post('groups?a=kick',{gid,mid}); render(); }catch(err){ toast(err.message,'err'); }
}
async function delGroup(gid,name){
  const g=_groupById(gid); name = name || (g && g.name) || 'группу';
  if(!confirm('Удалить «'+name+'» со всеми ДЗ и расписанием? Это необратимо.')) return;
  try{ await API.post('groups?a=del',{gid}); closeModal(); go('#/groups'); }catch(err){ toast(err.message,'err'); }
}
function paintGtab(g, htmlOverride){
  const body=document.getElementById('gtab-body');
  if(!body || !g) return false;
  const t=S.gtab||'hw';
  document.querySelectorAll('.gtab').forEach(b=>b.classList.toggle('on', b.dataset.tab===t));
  body.innerHTML = (htmlOverride != null) ? htmlOverride : groupTabBody(g,t);
  body.classList.remove('tabin'); void body.offsetWidth; body.classList.add('tabin');
  if(t==='hw' && typeof hydrate==='function') hydrate();
  if(t==='audit') setupAuditObserver(); // Запуск обсервера прокрутки для аудита
  return true;
}
function switchGtab(t){
  S.gtab=t;
  const g=_groupById(qp('id'));
  if(!g || !document.getElementById('gtab-body')){ render(); return; }
  if(t==='audit' && !S.audit.length){
    paintGtab(g,'<div class="paper" style="padding:22px 18px"><div class="empty dim">Загружаем журнал…</div></div>');
    API.get('groups?a=audit&id='+encodeURIComponent(g.id))
      .then(r=>{ S.audit=r.log||[]; if(S.gtab==='audit' && qp('id')===g.id) paintGtab(g); })
      .catch(e=>toast(e.message,'err'));
    return;
  }
  paintGtab(g);
}
function weekNav(off){
  S.weekOff=off;
  const g=_groupById(qp('id'));
  if(!g || !paintCalendar(g.id, null, true)) render();
}

function openSlugRequest(gid){
  openModal(`
    <h3 style="font-size:20px;margin-bottom:6px">Красивая ссылка группы</h3>
    <p class="dim" style="font-size:13px">Латиница/цифры/_/-, 3–24 символа. Назначается сразу, менять можно в любой момент.</p>
    <div class="field"><div class="slugrow"><span>h.alc1.ru/g/</span>
      <input id="sl-slug" maxlength="24" placeholder="math-club"></div></div>
    <div class="row" style="margin-top:14px"><button class="btn sun" onclick="submitSlugReq('${gid}')">Назначить</button>
      <button class="btn ghost" onclick="closeModal()">Отмена</button></div>`);
}
async function submitSlugReq(gid){
  try{
    const r = await API.post('customlink?a=request',{kind:'group',gid,slug:$('#sl-slug').value.trim()});
    closeModal(); toast('🎯 Ссылка /g/'+r.slug+' назначена','ok'); render();
  }catch(err){ toast(err.message,'err'); }
}
function openUserSlug(){
  openModal(`
    <h3 style="font-size:20px;margin-bottom:6px">Ссылка профиля</h3>
    <p class="dim" style="font-size:13px">Латиница/цифры/_/-, 3–24 символа. Назначается сразу, менять можно в любой момент.</p>
    <div class="field"><div class="slugrow"><span>h.alc1.ru/@</span>
      <input id="us-slug" maxlength="24" value="${esc(me().slug||'')}"></div></div>
    <div class="row" style="margin-top:14px"><button class="btn sun" onclick="submitUserSlug()">Назначить</button>
      <button class="btn ghost" onclick="closeModal()">Отмена</button></div>`);
}
async function submitUserSlug(){
  try{
    const r = await API.post('customlink?a=request',{kind:'user',slug:$('#us-slug').value.trim()});
    closeModal(); toast('🎯 Ссылка /@'+r.slug+' назначена','ok'); render();
  }catch(err){ toast(err.message,'err'); }
}
async function decideReq(nid,ok){
  try{
    await API.post('customlink?a=decide',{id:nid,ok});
    await API.post('auth?a=notif-read',{id:nid});
    dropNotifRow(nid);
    toast(ok?'✅ Ссылка одобрена':'🚫 Заявка отклонена','info');
  }catch(err){ toast(err.message,'err'); }
}
function dropNotifRow(nid){
  const el = document.querySelector('.notif-row[data-nid="'+nid+'"]');
  S.notifs = (S.notifs||[]).filter(n=>n.id!==nid);
  if(!el) return;
  const bar = el.closest('.notifbar');
  el.classList.add('notif-out');
  setTimeout(()=>{
    el.remove();
    if(bar && !bar.querySelector('.notif-row')){
      bar.classList.add('notif-out-bar');
      setTimeout(()=>bar.remove(), 260);
    }
  }, 240);
}
async function markRead(nid){
  dropNotifRow(nid);
  try{ await API.post('auth?a=notif-read',{id:nid}); }catch(e){}
}
async function applySlug(kind,slug,gid){
  try{
    const r=await API.post('customlink?a=apply',{kind,slug,gid:gid||null});
    toast('🎯 Ссылка назначена: /'+(kind==='group'?'g':'@')+'/'+esc(r.slug),'ok');
    render();
  }catch(err){ toast(err.message,'err'); }
}
async function decideReqById(rid,ok){
  try{
    await API.post('customlink?a=decide',{id:rid,ok});
    S.linkReqs=(S.linkReqs||[]).filter(r=>r.id!==rid);
    render(); toast(ok?'✅ Ссылка одобрена':'🚫 Заявка отклонена','info');
  }catch(err){ toast(err.message,'err'); }
}
async function reportUser(uid){
  if(!confirm('Пожаловаться на пользователя? Владелец увидит его при 5+ жалобах.')) return;
  try{ const r=await API.post('reports?a=report',{uid}); toast('Жалоба учтена ('+r.count+' из 5)','info'); }
  catch(err){ toast(err.message,'err'); }
}
async function resetUuid(gid){
  if(!confirm('Сбросить UUID группы? Старая строка с UUID перестанет работать.')) return;
  try{
    await API.post('groups?a=reset_uuid',{id:gid});
    toast('♻ UUID обновлён','ok');
  }catch(err){ toast(err.message,'err'); }
}

function _groupById(gid){
  return (S.groups||[]).find(x=>x.id===gid) || (S.groupMap && S.groupMap.get(gid)) || null;
}
function openMembers(gid){
  const g = _groupById(gid);
  if(!g) return toast('Группа не загружена','err');
  const rows = (g.members||[]).map(m=>{
    const isCur = m.id===g.createdBy;
    const adm = (m.groupRole==='admin') || m.isAdmin;
    return `<div class="row" style="justify-content:space-between;align-items:center;gap:10px;background:rgba(255,255,255,.4);border-radius:8px;padding:8px 12px;margin-bottom:6px">
      <span>👤 <b>${esc(m.nick)}</b>
        ${isCur?'<span class="b cur">куратор</span>':''}
        ${adm?'<span class="b mod">админ</span>':''}
        ${(S.pubs||[]).includes(m.id)?'<span class="b mod">дз</span>':''}</span>
      <button class="btn tiny ghost" onclick="memberMenu('${gid}','${m.id}')">…</button>
    </div>`;
  }).join('') || '<div class="empty">Участников нет</div>';
  openModal(`
    <h3 style="font-size:20px;margin-bottom:6px">Участники</h3>
    <p class="dim" style="font-size:13px;margin-bottom:12px">Владелец группы может назначать администраторов.</p>
    ${rows}
    <button class="btn ghost" style="margin-top:10px" onclick="closeModal()">Закрыть</button>`);
}
function memberMenu(gid, uid){
  const g = _groupById(gid);
  const m = g && (g.members||[]).find(x=>x.id===uid);
  if(!m) return toast('Участник не найден','err');
  const isOwner = g.canManage;
  const isCur = uid === g.createdBy;
  const adm = (m.groupRole==='admin') || m.isAdmin;
  const adminBtn = (isOwner && !isCur)
    ? `<button class="btn sun" style="width:100%;margin-bottom:8px" onclick="setGroupAdmin('${gid}','${uid}',${!adm})">${adm?'Снять администратора':'Назначить администратором'}</button>`
    : '';
  const kickBtn = (isOwner && !isCur)
    ? `<button class="btn ghost" style="width:100%;margin-bottom:8px" onclick="kickMember('${gid}','${uid}')">Исключить из группы</button>`
    : '';
  openModal(`
    <h3 style="font-size:20px;margin-bottom:10px">${esc(m.nick)}</h3>
    ${adminBtn}${kickBtn}
    <button class="btn ghost" style="width:100%;margin-bottom:8px" onclick="closeModal();go('#/user?id=${uid}')">Открыть профиль</button>
    <button class="btn ghost" style="width:100%" onclick="closeModal()">Отмена</button>`);
}
async function setGroupAdmin(gid, uid, on){
  try{
    await API.post('groups?a=set_admin',{id:gid,uid,on});
    const g = _groupById(gid);
    if(g && g.members){ const m = g.members.find(x=>x.id===uid); if(m){ m.groupRole = on?'admin':'member'; m.isAdmin = on; } }
    closeModal(); toast(on?'⭐ Администратор назначен':'Администратор снят','ok'); render();
  }catch(err){ toast(err.message,'err'); }
}

const SCOPE_NAMES = {all:'все', admins:'администраторы', owner:'владелец'};
function _scopeOpts(v){
  return ['all','admins','owner'].map(k=>`<option value="${k}"${v===k?' selected':''}>${SCOPE_NAMES[k]}</option>`).join('');
}
function openGroupSettings(gid){
  const g = _groupById(gid);
  if(!g || !g.canManage) return toast('Настройками управляет только владелец группы','err');
  const st = g.settings || {sched:'owner',tomorrow:'owner',publish:'owner'};
  openModal(`
    <h3 style="font-size:20px;margin-bottom:10px">Настройки группы</h3>
    <div class="row" style="margin-bottom:18px">
      <button class="btn sun" onclick="saveGroupSettings('${gid}')">Сохранить</button>
      <button class="btn ghost" onclick="closeModal()">Отмена</button>
    </div>
    <div onclick="toggleRights()" style="cursor:pointer;display:flex;align-items:center;gap:8px;font-weight:700;font-size:11px;letter-spacing:.08em;text-transform:uppercase;opacity:.7;user-select:none">
      <span>📁 Настройки прав</span><span id="gs-caret" style="font-size:12px">▸</span>
    </div>
    <div id="gs-rights" hidden style="margin-top:12px">
      <p class="dim" style="font-size:12px;margin-bottom:10px">Менять эти права может только владелец группы.</p>
      <div class="field"><label for="gs-sched">Кто меняет глобальное расписание</label>
        <select id="gs-sched">${_scopeOpts(st.sched)}</select></div>
      <div class="field"><label for="gs-tomorrow">Кто меняет расписание на завтра</label>
        <select id="gs-tomorrow">${_scopeOpts(st.tomorrow)}</select></div>
      <div class="field"><label for="gs-publish">Кто выкладывает ДЗ</label>
        <select id="gs-publish">${_scopeOpts(st.publish)}</select></div>
    </div>
    <div style="margin-top:22px;padding-top:16px;border-top:1.5px dashed rgba(0,0,0,.14)">
      <div class="row" style="flex-wrap:wrap;gap:8px">
        <button class="btn ghost" onclick="openMembers('${gid}')">👥 Участники</button>
        <button class="btn ghost" onclick="openPublishers('${gid}')">✍️ Издатели ДЗ</button>
        <button class="btn ghost" onclick="openSlugRequest('${gid}')">✨ Красивая ссылка</button>
        <button class="btn ghost" onclick="resetUuid('${gid}')">♻ Сбросить UUID</button>
      </div>
      <button class="btn tiny red" style="margin-top:18px" onclick="delGroup('${gid}')">🗑 Удалить группу</button>
    </div>`);
}
function toggleRights(){
  const box = $('#gs-rights'), caret = $('#gs-caret');
  if(!box) return;
  const hidden = box.hasAttribute('hidden');
  if(hidden){ box.removeAttribute('hidden'); if(caret) caret.textContent = '▾'; }
  else { box.setAttribute('hidden',''); if(caret) caret.textContent = '▸'; }
}
async function saveGroupSettings(gid){
  try{
    const r = await API.post('groups?a=set_settings',{id:gid,
      sched:$('#gs-sched').value, tomorrow:$('#gs-tomorrow').value, publish:$('#gs-publish').value});
    const g = _groupById(gid); if(g) g.settings = r.settings;
    closeModal(); toast('⚙ Настройки сохранены','ok');
  }catch(err){ toast(err.message,'err'); }
}

function toggleNavFolder(){
  S.navOpen = !S.navOpen;
  render();
}