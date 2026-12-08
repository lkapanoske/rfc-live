// RFC Live demo data. Replace this object later with approved RFC data.
const DEMO_DATA = {
  occupancyRange: '50–70',
  weeklyPeak: '≈ 85 people',
  weeklyPeakTime: '6–7 PM',
  totalPoolLanes: 6,
  availablePoolLanes: 4,
  quietTip: 'The gym is typically less busy between 9 AM – 12 PM.'
};

function updateGreeting(){
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning, Zags.' : hour < 17 ? 'Good afternoon, Zags.' : 'Good evening, Zags.';
  document.getElementById('greeting').textContent = greeting;
}
function renderDays(){
  const el = document.getElementById('days');
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay()+6)%7));
  const names = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  el.innerHTML = names.map((name,i)=>{
    const d = new Date(monday); d.setDate(monday.getDate()+i);
    const date = d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
    const today = d.toDateString() === now.toDateString();
    return `<button class="day ${today?'selected':''}" aria-pressed="${today}">${name}<small>${date}</small>${today?'<span class="today">Today</span>':''}</button>`;
  }).join('');
  el.querySelectorAll('.day').forEach(btn=>btn.addEventListener('click',()=>{
    el.querySelectorAll('.day').forEach(b=>{b.classList.remove('selected');b.setAttribute('aria-pressed','false');b.querySelector('.today')?.remove();});
    btn.classList.add('selected');btn.setAttribute('aria-pressed','true');
  }));
}
function renderLanes(){
  document.getElementById('lane-count').textContent = `${DEMO_DATA.availablePoolLanes} / ${DEMO_DATA.totalPoolLanes}`;
  document.getElementById('lanes').innerHTML = Array.from({length:DEMO_DATA.totalPoolLanes},(_,i)=>{
    const open = i < DEMO_DATA.availablePoolLanes;
    return `<div class="lane"><span class="lane-dot ${open?'open':''}"></span><span>${i+1}</span></div>`;
  }).join('');
}

document.querySelectorAll('.tab').forEach(tab=>tab.addEventListener('click',()=>{
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  tab.classList.add('active');
  document.getElementById(tab.dataset.target).scrollIntoView({behavior:'smooth',block:'center'});
}));
document.getElementById('week-toggle').addEventListener('click',()=>{
  document.getElementById('days').scrollIntoView({behavior:'smooth',block:'center'});
});
document.getElementById('estimate').textContent = DEMO_DATA.occupancyRange;
updateGreeting(); renderDays(); renderLanes();
