'use client';
import {useEffect,useState} from 'react';
import PhotoAlbum,{PhotoCover,getCoverId,saveCoverId} from './photo-album';
import {Baby,Milk,Utensils,Moon,Pill,CalendarDays,ShoppingBag,ClipboardList,House,Settings,Plus,Check,ChevronLeft,ChevronRight,PenLine,Trash2,X,Clock,Heart,Droplets,Syringe,ChartNoAxesColumnIncreasing,Download,Bell,StickyNote,Images,Palette} from 'lucide-react';

type Child={id:string;name:string;birth:string};
type Entry={id:string;childId:string;type:string;details:string;at:string};
type Reminder={id:string;childId:string;title:string;at:string;type:string;done?:boolean};
type Need={id:string;text:string;done:boolean};
type GrowthMeasurement={id:string;childId:string;date:string;weight?:number;height?:number;note:string};
type Data={children:Child[];entries:Entry[];reminders:Reminder[];growth:GrowthMeasurement[];active:string};
type Draft={id?:string;mode:'entry'|'reminder';type:string;details:string;at:string};
type View='home'|'journal'|'schedule'|'needs'|'settings'|'growth'|'photos';
const themes=[
 {id:'classic',name:'كحلي وتركواز',colors:['#173c45','#167d71','#def0eb','#f4f7f7']},
 {id:'rose',name:'وردي وموف',colors:['#613552','#a04973','#f7e3ed','#fff7fa']},
 {id:'peach',name:'خوخي وبيج',colors:['#704035','#ac583f','#fbe5d9','#fff8f1']},
 {id:'lavender',name:'لافندر',colors:['#42335e','#7052a0','#ede6fa','#f8f5ff']},
 {id:'mint',name:'أخضر نعناعي',colors:['#295943','#347c57','#e1f2e5','#f3faf5']},
 {id:'dark',name:'الوضع الداكن',colors:['#142630','#22404b','#87cfc3','#172d36']}
] as const;
type ThemeId=typeof themes[number]['id'];
const initial:Data={children:[],entries:[],reminders:[],growth:[],active:''};
const uid=()=>globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2)+Date.now().toString(36);
const types=[
 {name:'رضاعة',label:'الرضاعة',icon:Milk,color:'teal',placeholder:'نوع الرضاعة والكمية أو المدة'},
 {name:'وجبة',label:'الوجبات',icon:Utensils,color:'orange',placeholder:'نوع الوجبة والكمية'},
 {name:'نوم',label:'النوم',icon:Moon,color:'purple',placeholder:'مدة النوم أو وقت البداية والنهاية'},
 {name:'دواء',label:'الأدوية',icon:Pill,color:'rose',placeholder:'اسم الدواء والجرعة كما وصفها الطبيب'},
 {name:'حفاضة',label:'الحفاضات',icon:Droplets,color:'blue',placeholder:'مبللة، براز، أو ملاحظات'},
 {name:'تطعيم',label:'التطعيمات',icon:Syringe,color:'teal',placeholder:'اسم التطعيم وملاحظات'},
 {name:'نمو',label:'الوزن والطول',icon:ChartNoAxesColumnIncreasing,color:'purple',placeholder:'الوزن، الطول، أو القياسات'},
 {name:'ملاحظة',label:'الملاحظات',icon:StickyNote,color:'orange',placeholder:'اكتب ملاحظتك'}
];
const info=(name:string)=>types.find(t=>t.name===name)||types[7];
const nav=[{id:'home',label:'اليوم',icon:House},{id:'journal',label:'السجل',icon:ClipboardList},{id:'schedule',label:'المواعيد',icon:CalendarDays},{id:'needs',label:'الاحتياجات',icon:ShoppingBag},{id:'photos',label:'الصور',icon:Images},{id:'settings',label:'الإعدادات',icon:Settings}] as const;
const local=(d:Date)=>{const p=(v:number)=>String(v).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes())};
const dateKey=(d:Date)=>local(d).slice(0,10);
const readable=(s:string)=>new Date(s).toLocaleString('ar-EG',{dateStyle:'medium',timeStyle:'short'});
const timeOnly=(s:string)=>new Date(s).toLocaleTimeString('ar-EG',{hour:'numeric',minute:'2-digit'});
function ageText(birth:string){if(!birth)return 'أضف تاريخ الميلاد من الإعدادات';const b=new Date(birth+'T00:00:00'),n=new Date();if(!Number.isFinite(b.valueOf())||b>n)return 'تاريخ الميلاد غير محدد';let m=(n.getFullYear()-b.getFullYear())*12+n.getMonth()-b.getMonth();if(n.getDate()<b.getDate())m--;return m===0?'أقل من شهر':m+' شهر';}
function ActivityIcon({type}:{type:string}){const t=info(type),Icon=t.icon;return <span className={'activity-icon '+t.color}><Icon size={21} strokeWidth={1.9}/></span>}

const measurementDate=(s:string)=>new Date(s+'T12:00:00').toLocaleDateString('ar-EG',{day:'numeric',month:'short',year:'numeric'});
const formatMeasurement=(n:number)=>new Intl.NumberFormat('ar-EG',{maximumFractionDigits:2}).format(n);
function GrowthChart({records,metric}:{records:GrowthMeasurement[];metric:'weight'|'height'}){
 const points=records.filter(r=>typeof r[metric]==='number'&&Number.isFinite(Number(r[metric]))).slice().sort((a,b)=>a.date.localeCompare(b.date)).map(r=>({date:r.date,value:r[metric] as number}));
 const title=metric==='weight'?'الوزن':'الطول',unit=metric==='weight'?'كجم':'سم',color=metric==='weight'?'var(--chart-weight)':'var(--chart-height)';
 if(!points.length)return <section className="growth-chart"><h3>{title} ({unit})</h3><div className="empty">أضف أول قياس لعرض المتابعة.</div></section>;
 const min=Math.min(...points.map(p=>p.value)),max=Math.max(...points.map(p=>p.value)),pad=Math.max((max-min)*0.2,metric==='weight'?0.1:0.5);
 const low=Math.max(0,min-pad),high=max+pad;
 const times=points.map(p=>new Date(p.date+'T12:00:00').getTime()),first=times[0],last=times[times.length-1];
 const px=(i:number)=>last===first?175:48+(times[i]-first)/(last-first)*274;
 const py=(v:number)=>126-(v-low)/(high-low)*98;
 const positions=points.map((p,i)=>px(i)+','+py(p.value)).join(' ');
 return <section className="growth-chart"><div className="section-heading"><h3>{title} ({unit})</h3><span className="growth-current" style={{color}}>{formatMeasurement(points[points.length-1].value)} {unit}</span></div>
 <svg className="growth-svg" viewBox="0 0 344 156" role="img" aria-label={'رسم تغير '+title+' حسب القياسات المسجلة'}>
 {[low,(low+high)/2,high].map((v,i)=><g key={i}><line x1="48" x2="322" y1={py(v)} y2={py(v)} stroke="var(--line)" strokeDasharray="4 4"/><text x="4" y={py(v)+4} fontSize="10" fill="var(--muted)">{Number(v.toFixed(2))}</text></g>)}
 {points.length>1&&<polyline points={positions} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>}
 {points.map((p,i)=><circle key={i} cx={px(i)} cy={py(p.value)} r="4" fill={color} stroke="var(--surface)" strokeWidth="1.5"><title>{measurementDate(p.date)}: {formatMeasurement(p.value)} {unit}</title></circle>)}
 </svg><div className="growth-chart-dates"><span>{measurementDate(points[0].date)}</span>{points.length>1&&<span>{measurementDate(points[points.length-1].date)}</span>}</div><small>{points.length===1?'أضف قياسًا آخر لتظهر مقارنة التغير.':'الرسم يعرض القياسات الفعلية فقط.'}</small></section>
}

export default function Home(){
 const [data,setData]=useState<Data>(initial),[shopping,setShopping]=useState<Need[]>([]),[ready,setReady]=useState(false),[view,setView]=useState<View>('home');
 const [coverId,setCoverId]=useState('');
 const [theme,setTheme]=useState<ThemeId>('classic');
 useEffect(()=>{try{const saved=localStorage.getItem('petra-color-theme');if(themes.some(t=>t.id===saved))setTheme(saved as ThemeId)}catch{}},[]);
 useEffect(()=>{document.documentElement.dataset.theme=theme},[theme]);
 const changeTheme=(t:ThemeId)=>{setTheme(t);document.documentElement.dataset.theme=t;try{localStorage.setItem('petra-color-theme',t);setNotice('تم حفظ الألوان الجديدة')}catch{setNotice('تم تغيير الألوان، لكن تعذّر حفظ الاختيار في المتصفح')}};
 const [growthWeight,setGrowthWeight]=useState(''),[growthHeight,setGrowthHeight]=useState(''),[growthDate,setGrowthDate]=useState(''),[growthNote,setGrowthNote]=useState(''),[growthEdit,setGrowthEdit]=useState<string|null>(null);
 const [draft,setDraft]=useState<Draft|null>(null),[day,setDay]=useState(''),[filter,setFilter]=useState('الكل'),[need,setNeed]=useState(''),[editingNeed,setEditingNeed]=useState<string|null>(null),[birth,setBirth]=useState(''),[notice,setNotice]=useState(''),[storageError,setStorageError]=useState(false);
 useEffect(()=>{let old:Data=initial;let items:Need[]=[];try{const raw=localStorage.getItem('petra-v1');if(raw){const x=JSON.parse(raw);old={...initial,...x};}const s=localStorage.getItem('petra-shopping');if(s)items=JSON.parse(s);}catch{setStorageError(true);return;}
 const found=old.children.find(c=>['بترا','بيترا','petra'].includes(c.name.trim().toLowerCase()))||old.children.find(c=>c.id==='petra-personal');
 const child=found||{id:'petra-personal',name:'بترا',birth:''};
 setData({...old,children:found?old.children:[...old.children,child],active:child.id});setBirth(child.birth);setShopping(items);setDay(dateKey(new Date()));setGrowthDate(dateKey(new Date()));setCoverId(getCoverId());setReady(true);},[]);
 useEffect(()=>{if(!ready)return;try{localStorage.setItem('petra-v1',JSON.stringify(data));localStorage.setItem('petra-shopping',JSON.stringify(shopping));setStorageError(false);}catch{setStorageError(true)}},[data,shopping,ready]);
 const child=data.children.find(c=>c.id===data.active);
 const entries=data.entries.filter(e=>e.childId===child?.id).sort((a,b)=>b.at.localeCompare(a.at));
 const reminders=data.reminders.filter(e=>e.childId===child?.id).sort((a,b)=>a.at.localeCompare(b.at));
 const growth=(data.growth||[]).filter(m=>m.childId===child?.id).slice().reverse().sort((a,b)=>b.date.localeCompare(a.date));
 const latestWeight=growth.find(m=>typeof m.weight==='number');
 const latestHeight=growth.find(m=>typeof m.height==='number');
 const oldGrowth=entries.filter(e=>e.type==='نمو');
 const todays=entries.filter(e=>dateKey(new Date(e.at))===day);
 const today=ready?dateKey(new Date()):'';
 const pending=reminders.filter(r=>!r.done);
 const filtered=entries.filter(e=>dateKey(new Date(e.at))===day&&(filter==='الكل'||e.type===filter));
 const show=(v:View)=>{setView(v);setDraft(null);setNotice('');setFilter('الكل');};
 const changeCover=(id:string)=>{if(!saveCoverId(id))return false;setCoverId(id);return true};
 const clearGrowth=()=>{setGrowthEdit(null);setGrowthWeight('');setGrowthHeight('');setGrowthDate(dateKey(new Date()));setGrowthNote('')};
 const validMeasurement=(s:string)=>s.trim()===''||(Number.isFinite(Number(s))&&Number(s)>0);
 const canSaveGrowth=!!growthDate&&growthDate<=today&&(growthWeight.trim()!==''||growthHeight.trim()!=='')&&validMeasurement(growthWeight)&&validMeasurement(growthHeight);
 const saveGrowth=()=>{if(!child||!canSaveGrowth)return;const m:GrowthMeasurement={id:growthEdit||uid(),childId:child.id,date:growthDate,weight:growthWeight.trim()?Number(growthWeight):undefined,height:growthHeight.trim()?Number(growthHeight):undefined,note:growthNote.trim()};setData(d=>({...d,growth:growthEdit?(d.growth||[]).map(x=>x.id===growthEdit?m:x):[...(d.growth||[]),m]}));clearGrowth();setNotice('تم حفظ القياس')};
 const editGrowth=(m:GrowthMeasurement)=>{setGrowthEdit(m.id);setGrowthWeight(m.weight===undefined?'':String(m.weight));setGrowthHeight(m.height===undefined?'':String(m.height));setGrowthDate(m.date);setGrowthNote(m.note||'');setNotice('');document.getElementById('growth-form')?.scrollIntoView({behavior:'smooth',block:'start'})};
 const removeGrowth=(m:GrowthMeasurement)=>{if(window.confirm('حذف هذا القياس؟')){setData(d=>({...d,growth:(d.growth||[]).filter(x=>x.id!==m.id)}));if(growthEdit===m.id)clearGrowth()}};
 const open=(type:string,mode:Draft['mode']='entry')=>{const d=new Date();if(mode==='reminder')d.setHours(d.getHours()+1);setDraft({mode,type,details:'',at:local(d)});setNotice('')};
 const editEntry=(e:Entry)=>{setDraft({id:e.id,mode:'entry',type:e.type,details:e.details,at:local(new Date(e.at))});setNotice('')};
 const editReminder=(e:Reminder)=>{setDraft({id:e.id,mode:'reminder',type:e.type,details:e.title,at:local(new Date(e.at))});setNotice('')};
 const save=()=>{if(!draft||!child||!draft.details.trim()||!draft.at)return;const dt=new Date(draft.at);if(!Number.isFinite(dt.valueOf()))return;const at=dt.toISOString();
 if(draft.mode==='entry'){const e={id:draft.id||uid(),childId:child.id,type:draft.type,details:draft.details.trim(),at};setData(d=>({...d,entries:draft.id?d.entries.map(x=>x.id===draft.id?e:x):[...d.entries,e]}));setDay(dateKey(dt));}
 else {const e={id:draft.id||uid(),childId:child.id,type:draft.type,title:draft.details.trim(),at};setData(d=>({...d,reminders:draft.id?d.reminders.map(x=>x.id===draft.id?{...x,...e}:x):[...d.reminders,e]}));}
 setDraft(null);setNotice('تم الحفظ');};
 const moveDay=(delta:number)=>{const d=new Date(day+'T12:00:00');d.setDate(d.getDate()+delta);setDay(dateKey(d))};
 const removeEntry=(e:Entry)=>{if(window.confirm('حذف هذا التسجيل؟'))setData(d=>({...d,entries:d.entries.filter(x=>x.id!==e.id)}))};
 const removeReminder=(e:Reminder)=>{if(window.confirm('حذف هذا الموعد؟'))setData(d=>({...d,reminders:d.reminders.filter(x=>x.id!==e.id)}))};
 const exportData=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({data,shopping},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='petra-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 const saveNeed=()=>{if(!need.trim())return;setShopping(s=>editingNeed?s.map(a=>a.id===editingNeed?{...a,text:need.trim()}:a):[...s,{id:uid(),text:need.trim(),done:false}]);setNeed('');setEditingNeed(null);setNotice('تم حفظ الاحتياج')};
 const listEntry=(e:Entry)=><div className="record" key={e.id}><ActivityIcon type={e.type}/><div className="record-body"><strong>{e.type}</strong><p>{e.details}</p><small>{timeOnly(e.at)}</small></div><button className="icon-btn" aria-label={'تعديل '+e.type} onClick={()=>editEntry(e)}><PenLine size={17}/></button><button className="icon-btn danger" aria-label={'حذف '+e.type} onClick={()=>removeEntry(e)}><Trash2 size={17}/></button></div>;
 const listReminder=(r:Reminder)=><div className={'record '+(r.done?'completed':'')} key={r.id}><ActivityIcon type={r.type}/><div className="record-body"><strong>{r.title}</strong><p>{readable(r.at)}</p>{!r.done&&new Date(r.at).getTime()<=Date.now()&&<span className="overdue">موعد فات وقتُه</span>}{r.done&&<small>تم الإنجاز</small>}</div><button className="icon-btn complete" aria-label={r.done?'إلغاء الإنجاز':'تم الإنجاز'} onClick={()=>setData(d=>({...d,reminders:d.reminders.map(x=>x.id===r.id?{...x,done:!x.done}:x)}))}><Check size={20}/></button><button className="icon-btn" aria-label="تعديل الموعد" onClick={()=>editReminder(r)}><PenLine size={17}/></button><button className="icon-btn danger" aria-label="حذف الموعد" onClick={()=>removeReminder(r)}><Trash2 size={17}/></button></div>;
 if(!ready)return <main className="loading">{storageError?'تعذّر قراءة البيانات المحفوظة. لم يتم استبدالها.':'جارٍ تحميل يوميات بترا...'}</main>;
 return <div className="app-shell">
 <header className="header"><div className="brand"><span className="brand-icon"><Heart size={23} strokeWidth={2.2}/></span><div><strong>Petra<span>.</span></strong><small>يوميات بترا</small></div></div><button className="icon-btn header-settings" onClick={()=>show('settings')} aria-label="الإعدادات"><Settings size={23}/></button></header>
 <aside className="desktop-nav">{nav.map(n=><button key={n.id} className={view===n.id?'active':''} onClick={()=>show(n.id)}><n.icon size={21}/>{n.label}</button>)}</aside>
 <main className="main">
 {storageError&&<div className="warning" role="alert">تعذّر حفظ البيانات على هذا المتصفح. لا تغلق الصفحة قبل حفظ نسخة احتياطية.</div>}
 {notice&&<div className="toast" role="status"><Check size={17}/>{notice}<button aria-label="إغلاق الرسالة" onClick={()=>setNotice('')}><X size={16}/></button></div>}
 {view==='home'&&<>
 <section className="hero"><div><span className="hero-kicker">يوميات طفلك</span><h1>يوميات بترا <Heart size={23} fill="currentColor"/></h1><p>{ageText(child?.birth||'')}</p><button className="hero-link" onClick={()=>show('settings')}>تعديل بيانات بترا <ChevronLeft size={16}/></button></div><div className="hero-art petra-portrait"><PhotoCover coverId={coverId}/><span className="heart-spark" aria-hidden="true"><Heart size={19} fill="currentColor"/></span></div></section>
 <button className="album-home-link" onClick={()=>show('photos')}><span className="activity-icon teal"><Images size={22}/></span><span><strong>ألبوم صور بترا</strong><small>أضف الصور والذكريات</small></span><ChevronLeft size={21}/></button>
 <div className="section-heading"><h2>تسجيل سريع</h2><small>اختار النشاط</small></div>
 <div className="quick-grid">{types.map(t=><button key={t.name} className="quick-card" onClick={()=>t.name==='نمو'?show('growth'):open(t.name)}><span className={'activity-icon '+t.color}><t.icon size={23} strokeWidth={1.8}/></span><strong>{t.label}</strong><span className="quick-add"><Plus size={15}/></span></button>)}</div>
 <section className="panel growth-preview"><div className="section-heading"><h2><ChartNoAxesColumnIncreasing size={20}/> نمو بترا</h2><button className="text-button" onClick={()=>show('growth')}>متابعة النمو <ChevronLeft size={17}/></button></div><div className="growth-metrics"><div><small>آخر وزن</small><strong>{latestWeight?formatMeasurement(latestWeight.weight as number)+' كجم':'—'}</strong><small>{latestWeight?measurementDate(latestWeight.date):'لم يُسجل بعد'}</small></div><div><small>آخر طول</small><strong>{latestHeight?formatMeasurement(latestHeight.height as number)+' سم':'—'}</strong><small>{latestHeight?measurementDate(latestHeight.date):'لم يُسجل بعد'}</small></div></div></section>
 <div className="section-heading"><h2>ملخص اليوم</h2><span className="date-label">{new Date().toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'})}</span></div>
 <section className="summary-grid">{types.slice(0,4).map(t=><button className="stat-card" key={t.name} onClick={()=>{show('journal');setDay(today);setFilter(t.name)}}><t.icon size={18}/><strong>{entries.filter(e=>e.type===t.name&&dateKey(new Date(e.at))===today).length}</strong><small>{t.label}</small></button>)}</section>
 <section className="panel"><div className="section-heading"><h2><Bell size={20}/> المواعيد</h2><button className="text-button" onClick={()=>open('وجبة','reminder')}>إضافة موعد <Plus size={17}/></button></div>{pending.length?pending.slice(0,3).map(listReminder):<div className="empty">مفيش مواعيد معلّقة. أضف موعد حسب روتين بترا.</div>}<button className="text-button more" onClick={()=>show('schedule')}>عرض المواعيد <ChevronLeft size={17}/></button></section>
 <section className="panel"><div className="section-heading"><h2>آخر التسجيلات</h2><button className="text-button" onClick={()=>{show('journal');setDay(today)}}>السجل <ChevronLeft size={16}/></button></div>{entries.length?entries.slice(0,4).map(listEntry):<div className="empty"><ClipboardList size={28}/>لسه مفيش تسجيلات. ابدأ بأول نشاط.</div>}</section>
 </>}

 {view==='photos'&&<PhotoAlbum coverId={coverId} onCover={changeCover} onBack={()=>show('home')}/>}
 {view==='growth'&&<>
 <div className="page-heading"><div><h1>نمو بترا</h1><p>متابعة الوزن والطول وتغيّرهما مع الوقت.</p></div><button className="secondary" onClick={()=>show('home')}><ChevronRight size={18}/> اليوم</button></div>
 <div className="growth-metrics growth-top"><div><small>آخر وزن</small><strong>{latestWeight?formatMeasurement(latestWeight.weight as number)+' كجم':'—'}</strong><small>{latestWeight?measurementDate(latestWeight.date):'لا توجد قياسات'}</small></div><div><small>آخر طول</small><strong>{latestHeight?formatMeasurement(latestHeight.height as number)+' سم':'—'}</strong><small>{latestHeight?measurementDate(latestHeight.date):'لا توجد قياسات'}</small></div></div>
 <section className="panel" id="growth-form"><div className="section-heading"><h2>{growthEdit?'تعديل القياس':'إضافة قياس جديد'}</h2>{growthEdit&&<button className="text-button" onClick={clearGrowth}><X size={17}/> إلغاء التعديل</button>}</div>
 <form className="settings-form" onSubmit={e=>{e.preventDefault();saveGrowth()}}>
 <div className="growth-inputs"><label>الوزن بالكيلو (كجم)<input min="0.01" step="any" type="number" inputMode="decimal" placeholder="مثال: 8.2" value={growthWeight} onChange={e=>setGrowthWeight(e.target.value)}/></label><label>الطول بالسنتيمتر (سم)<input min="0.01" step="any" type="number" inputMode="decimal" placeholder="مثال: 70" value={growthHeight} onChange={e=>setGrowthHeight(e.target.value)}/></label></div>
 <label>تاريخ القياس<input type="date" max={today} value={growthDate} required onChange={e=>setGrowthDate(e.target.value)}/></label>
 <label>ملاحظات (اختياري)<textarea rows={2} value={growthNote} onChange={e=>setGrowthNote(e.target.value)} placeholder="مثال: قياس في عيادة الطبيب"/></label>
 <button className="primary wide" disabled={!canSaveGrowth}>{growthEdit?'حفظ التعديل':'حفظ القياس'} <Check size={19}/></button><small>يمكنك تسجيل الوزن أو الطول أو الاثنين معًا.</small>
 </form></section>
 <section className="panel"><h2>تطور القياسات</h2><div className="growth-charts"><GrowthChart records={growth} metric="weight"/><GrowthChart records={growth} metric="height"/></div></section>
 <section className="panel"><h2>سجل القياسات ({growth.length})</h2>{growth.length?growth.map(m=><div className="record" key={m.id}><ActivityIcon type="نمو"/><div className="record-body"><strong>{measurementDate(m.date)}</strong><div className="record-measurements">{m.weight!==undefined&&<span>{formatMeasurement(m.weight)} كجم</span>}{m.height!==undefined&&<span>{formatMeasurement(m.height)} سم</span>}</div>{m.note&&<p>{m.note}</p>}</div><button className="icon-btn" aria-label="تعديل القياس" onClick={()=>editGrowth(m)}><PenLine size={17}/></button><button className="icon-btn danger" aria-label="حذف القياس" onClick={()=>removeGrowth(m)}><Trash2 size={17}/></button></div>):<div className="empty">لسه مفيش قياسات مسجلة.</div>}</section>
 {oldGrowth.length>0&&<section className="panel"><h2>ملاحظات النمو السابقة</h2>{oldGrowth.map(listEntry)}</section>}
 <p className="warning">المتابعة تعرض القياسات التي دخلتها فقط، ولا تقيّم إذا كان النمو طبيعيًا أو غير طبيعي. تقييم النمو يحتاج طبيب الأطفال.</p>
 </>}

 {view==='journal'&&<><div className="page-heading"><div><h1>سجل بترا</h1><p>كل الأنشطة المسجلة بالتاريخ والوقت.</p></div><button className="primary" onClick={()=>open('رضاعة')}><Plus size={19}/> تسجيل</button></div><div className="panel date-switch"><button className="icon-btn" aria-label="اليوم السابق" onClick={()=>moveDay(-1)}><ChevronRight size={22}/></button><input aria-label="تاريخ السجل" type="date" value={day} onChange={e=>setDay(e.target.value||today)}/><button className="icon-btn" aria-label="اليوم التالي" onClick={()=>moveDay(1)}><ChevronLeft size={22}/></button><button className="text-button" onClick={()=>setDay(today)}>اليوم</button></div><div className="filters">{['الكل',...types.map(t=>t.name)].map(t=><button key={t} className={filter===t?'selected':''} onClick={()=>setFilter(t)}>{t}</button>)}</div><section className="panel">{filtered.length?filtered.map(listEntry):<div className="empty"><ClipboardList size={30}/>لا توجد تسجيلات في هذا اليوم.</div>}</section></>}
 {view==='schedule'&&<><div className="page-heading"><div><h1>مواعيد بترا</h1><p>رتب مواعيد الرضاعة والوجبات والأدوية.</p></div><button className="primary" onClick={()=>open('وجبة','reminder')}><Plus size={19}/> موعد</button></div><div className="schedule-overview"><div><span>مواعيد معلّقة</span><strong>{pending.length}</strong></div><div><span>تم الإنجاز</span><strong>{reminders.length-pending.length}</strong></div></div><section className="panel"><h2>المواعيد المعلّقة</h2>{pending.length?pending.map(listReminder):<div className="empty">لا توجد مواعيد معلّقة.</div>}</section>{reminders.some(r=>r.done)&&<section className="panel"><h2>تم الإنجاز</h2>{reminders.filter(r=>r.done).map(listReminder)}</section>}<p className="warning"><Bell size={16}/> المواعيد تظهر داخل الموقع فقط، ولا تُرسل إشعارات عند إغلاقه. لا تعتمد عليها وحدها لتذكّر الأدوية.</p></>}
 {view==='needs'&&<><div className="page-heading"><div><h1>احتياجات بترا</h1><p>قائمة المشتريات والمستلزمات.</p></div></div><section className="panel"><form className="need-form" onSubmit={e=>{e.preventDefault();saveNeed()}}><input aria-label="اسم الاحتياج" value={need} onChange={e=>setNeed(e.target.value)} placeholder="مثال: حفاضات أو مناديل"/><button className="primary" disabled={!need.trim()}>{editingNeed?'حفظ':'إضافة'} <Plus size={17}/></button>{editingNeed&&<button type="button" className="icon-btn" aria-label="إلغاء التعديل" onClick={()=>{setEditingNeed(null);setNeed('')}}><X size={21}/></button>}</form><div className="progress"><span>تم شراء {shopping.filter(s=>s.done).length} من {shopping.length}</span><div><i style={{width:(shopping.length?shopping.filter(s=>s.done).length/shopping.length*100:0)+'%'}}/></div></div>{shopping.length?shopping.map(s=><div className="record" key={s.id}><label className="need-check"><input type="checkbox" checked={s.done} onChange={e=>setShopping(a=>a.map(x=>x.id===s.id?{...x,done:e.target.checked}:x))}/><span className={s.done?'crossed':''}>{s.text}</span></label><button className="icon-btn" aria-label="تعديل الاحتياج" onClick={()=>{setEditingNeed(s.id);setNeed(s.text)}}><PenLine size={17}/></button><button className="icon-btn danger" aria-label="حذف الاحتياج" onClick={()=>{if(window.confirm('حذف الاحتياج؟'))setShopping(a=>a.filter(x=>x.id!==s.id))}}><Trash2 size={17}/></button></div>):<div className="empty"><ShoppingBag size={29}/>القائمة فاضية. أضف أول احتياج.</div>}</section></>}
 {view==='settings'&&<><div className="page-heading"><div><h1>إعدادات بترا</h1><p>ملف الطفل والمظهر وبياناتك المحفوظة.</p></div></div>
 <section className="panel theme-panel"><div className="section-heading"><h2><Palette size={21}/> ألوان الموقع</h2><span className="theme-active">{themes.find(t=>t.id===theme)?.name}</span></div><p className="subtle">اختار الألوان اللي تحبها. التغيير يظهر فورًا ويتحفظ على هذا الجهاز.</p><div className="theme-grid">{themes.map(t=><button key={t.id} className={'theme-choice '+(theme===t.id?'selected':'')} aria-pressed={theme===t.id} onClick={()=>changeTheme(t.id)}><span className="theme-preview" style={{background:t.colors[3]}}><span className="preview-banner" style={{background:t.colors[0]}}/><span className="preview-cards"><i style={{background:t.colors[1]}}/><i style={{background:t.colors[2]}}/></span><span className="preview-line" style={{background:t.colors[2]}}/></span><span className="theme-option-label"><strong>{t.name}</strong><span className="theme-radio">{theme===t.id&&<Check size={14}/>}</span></span></button>)}</div></section>
 <section className="panel settings-form"><div className="profile"><span className="activity-icon petra-profile"><PhotoCover coverId={coverId}/></span><strong>بترا</strong><button className="text-button" onClick={()=>show('photos')}>تغيير الصورة <PenLine size={16}/></button></div><label>تاريخ الميلاد (اختياري)<input type="date" max={today} value={birth} onChange={e=>setBirth(e.target.value)}/></label><button className="primary" disabled={!!birth&&birth>today} onClick={()=>{setData(d=>({...d,children:d.children.map(c=>c.id===d.active?{...c,birth}:c)}));setNotice('تم حفظ بيانات بترا')}}>حفظ البيانات <Check size={19}/></button></section><section className="panel"><h2>النسخ الاحتياطي</h2><p className="subtle">بياناتك محفوظة في هذا المتصفح فقط. تنزيل نسخة احتياطية يحفظ السجلات الحالية، بما فيها الملفات السابقة.</p><button className="secondary" onClick={exportData}><Download size={19}/> تنزيل نسخة احتياطية</button></section><p className="warning">الموقع مخصص لبترا، لكنه ليس محميًا بتسجيل دخول، ولا يزامن البيانات بين الأجهزة. تجنّب تخزين معلومات طبية حساسة. سجّل الأدوية حسب وصف الطبيب فقط.</p></>}
 </main>
 <nav className="bottom-nav" aria-label="الأقسام">{nav.map(n=><button key={n.id} className={view===n.id?'active':''} onClick={()=>show(n.id)}><n.icon size={22} strokeWidth={view===n.id?2.5:1.8}/><span>{n.label}</span></button>)}</nav>
 {draft&&<div className="overlay" onClick={()=>setDraft(null)}><section className="sheet" role="dialog" aria-modal="true" aria-label={draft.mode==='entry'?'تسجيل نشاط':'إضافة موعد'} onClick={e=>e.stopPropagation()}><div className="sheet-handle"/><div className="section-heading"><h2>{draft.id?'تعديل':draft.mode==='entry'?'تسجيل':'إضافة موعد'} {draft.type}</h2><button className="icon-btn" aria-label="إغلاق" onClick={()=>setDraft(null)}><X size={23}/></button></div><form onSubmit={e=>{e.preventDefault();save()}} className="settings-form"><label>النوع<select value={draft.type} onChange={e=>setDraft({...draft,type:e.target.value})}>{types.map(t=><option key={t.name}>{t.name}</option>)}</select></label><label>{draft.mode==='entry'?'التفاصيل':'عنوان الموعد'}<textarea autoFocus rows={3} placeholder={draft.mode==='entry'?info(draft.type).placeholder:'اكتب عنوان الموعد'} value={draft.details} onChange={e=>setDraft({...draft,details:e.target.value})} required/></label>{draft.type==='دواء'&&<p className="warning">سجّل الدواء والجرعة الموصوفة من الطبيب فقط.</p>}<label>التاريخ والوقت<input type="datetime-local" value={draft.at} onChange={e=>setDraft({...draft,at:e.target.value})} required/></label><button className="primary wide" disabled={!draft.details.trim()||!draft.at}>حفظ <Check size={20}/></button></form></section></div>}
 </div>
}
