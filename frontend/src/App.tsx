import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Activity, ArrowRight, BarChart3, CalendarDays, Check, CheckCircle2, ChevronLeft, ChevronRight, Circle, Command, LayoutDashboard, ListTodo, LogOut, Moon, Plus, Search, ShieldCheck, Sparkles, Sun, Target, Timer, Trash2, X, Zap } from 'lucide-react';
import { api, clearToken, getToken, setToken, type Profile, type Task, type Priority } from './api';

type Page = 'overview'|'tasks'|'board'|'calendar'|'focus'|'analytics'|'security'|'settings';

const pages: {id:Page; label:string; icon:typeof LayoutDashboard}[] = [
  {id:'overview',label:'Overview',icon:LayoutDashboard},
  {id:'tasks',label:'My tasks',icon:ListTodo},
  {id:'board',label:'Board',icon:Activity},
  {id:'calendar',label:'Calendar',icon:CalendarDays},
  {id:'focus',label:'Focus mode',icon:Timer},
];

const extras: {id:Page;label:string;icon:typeof BarChart3}[]=[
  {id:'analytics',label:'Analytics',icon:BarChart3},
  {id:'security',label:'Security center',icon:ShieldCheck},
  {id:'settings',label:'Settings',icon:Zap}
];

const today = () => new Date().toISOString().slice(0,10);

const priorityLabel: Record<Priority,string> = {
  LOW:'Low',
  MEDIUM:'Medium',
  HIGH:'High',
  CRITICAL:'Critical'
};

export default function App() {
 const [token,setAuth]=useState<string|null>(getToken());
 const [profile,setProfile]=useState<Profile|null>(null);
 const [tasks,setTasks]=useState<Task[]>([]);

 const [page,setPage]=useState<Page>('overview');
 const [dark,setDark]=useState(localStorage.getItem('taskflow_theme')==='dark');

 const [query,setQuery]=useState('');
 const [filter,setFilter]=useState('ALL');
 const [sort,setSort]=useState('due');

 const [modal,setModal]=useState(false);
 const [editing,setEditing]=useState<Task|null>(null);
 const [title,setTitle]=useState('');
 const [description,setDescription]=useState('');
 const [priority,setPriority]=useState<Priority>('MEDIUM');
 const [category,setCategory]=useState('Personal');
 const [dueDate,setDueDate]=useState('');

 const [error,setError]=useState('');
 const [toast,setToast]=useState('');
 const [loading,setLoading]=useState(false);

 const [authView,setAuthView]=useState<'login'|'register'>('login');
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [firstName,setFirstName]=useState('');
 const [lastName,setLastName]=useState('');

 const [palette,setPalette]=useState(false);
 const [paletteQuery,setPaletteQuery]=useState('');

 const [month,setMonth]=useState(new Date());
 const [focusSeconds,setFocusSeconds]=useState(25*60);
 const [focusRunning,setFocusRunning]=useState(false);

 const notify=(message:string)=>{
   setToast(message);
   window.setTimeout(()=>setToast(''),2800);
 };

 const load=useCallback(async()=>{
   const [p,t]=await Promise.all([api.profile(),api.tasks()]);
   setProfile(p);
   setTasks(t);
 },[]);

 useEffect(()=>{
   if(!token)return;

   load().catch(e=>{
     setError(e instanceof Error?e.message:'Could not load workspace');
     clearToken();
     setAuth(null);
   });
 },[token,load]);

 useEffect(()=>{
   document.documentElement.dataset.theme=dark?'dark':'light';
   localStorage.setItem('taskflow_theme',dark?'dark':'light');
 },[dark]);

 useEffect(()=>{
   if(!focusRunning)return;

   const id=window.setInterval(()=>{
     setFocusSeconds(s=>{
       if(s<=1){
         setFocusRunning(false);
         notify('Focus session complete. Take a short break!');
         return 0;
       }
       return s-1;
     });
   },1000);

   return()=>window.clearInterval(id);
 },[focusRunning]);

 useEffect(()=>{
   const key=(e:KeyboardEvent)=>{
     if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
       e.preventDefault();
       setPalette(v=>!v);
       setPaletteQuery('');
     }

     if(e.key==='Escape'){
       setPalette(false);
       setModal(false);
     }
   };

   window.addEventListener('keydown',key);
   return()=>window.removeEventListener('keydown',key);
 },[]);

 const open=tasks.filter(t=>!t.completed).length;
 const done=tasks.length-open;
 const completion=tasks.length?Math.round(done/tasks.length*100):0;

 const overdue=tasks.filter(
   t=>!t.completed&&t.dueDate&&t.dueDate<today()
 ).length;

 const filtered=useMemo(
   ()=>tasks
     .filter(t=>
       (`${t.title} ${t.description} ${t.category}`)
         .toLowerCase()
         .includes(query.toLowerCase())
       &&
       (
         filter==='ALL'
         ||
         (filter==='OPEN'?!t.completed:
         filter==='DONE'?t.completed:
         t.priority===filter)
       )
     )
     .sort((a,b)=>
       sort==='priority'
       ? ['CRITICAL','HIGH','MEDIUM','LOW'].indexOf(a.priority)-['CRITICAL','HIGH','MEDIUM','LOW'].indexOf(b.priority)
       : sort==='title'
       ? a.title.localeCompare(b.title)
       : (a.dueDate||'9999').localeCompare(b.dueDate||'9999')
     ),
   [tasks,query,filter,sort]
 );

 function createTask(){
   setEditing(null);
   setTitle('');
   setDescription('');
   setPriority('MEDIUM');
   setCategory('Personal');
   setDueDate('');
   setError('');
   setModal(true);
 }

 function editTask(t:Task){
   setEditing(t);
   setTitle(t.title);
   setDescription(t.description||'');
   setPriority(t.priority||'MEDIUM');
   setCategory(t.category||'Personal');
   setDueDate(t.dueDate||'');
   setModal(true);
 }

 async function saveTask(e:FormEvent){
   e.preventDefault();
   setLoading(true);

   try{
     const payload={
       title:title.trim(),
       description,
       completed:editing?.completed||false,
       priority,
       category,
       dueDate:dueDate||null
     };

     if(editing)
       await api.updateTask({...editing,...payload});
     else
       await api.createTask(payload);

     await load();
     setModal(false);
     notify(editing?'Task updated':'Task created');
   }catch(e){
     setError(e instanceof Error?e.message:'Could not save task');
   }finally{
     setLoading(false);
   }
 }

 async function toggle(t:Task){
   try{
     await api.updateTask({...t,completed:!t.completed});
     await load();
     notify(t.completed?'Task reopened':'Nice work — task completed');
   }catch(e){
     setError(e instanceof Error?e.message:'Update failed');
   }
 }

 async function remove(t:Task){
   if(!confirm(`Delete “${t.title}”?`))return;

   try{
     await api.deleteTask(t.id);
     setTasks(old=>old.filter(x=>x.id!==t.id));
     notify('Task deleted');
   }catch(e){
     setError(e instanceof Error?e.message:'Delete failed');
   }
 }

 async function authenticate(e:FormEvent){
   e.preventDefault();
   setLoading(true);
   setError('');

   try{
     if(authView==='register')
       await api.register({firstName,lastName,email,password});

     const jwt=await api.login(email,password);

     setToken(jwt);
     setAuth(jwt);
   }catch(e){
     setError(e instanceof Error?e.message:'Authentication failed');
   }finally{
     setLoading(false);
   }
 }

 function logout(){
   clearToken();
   setAuth(null);
   setProfile(null);
   setTasks([]);
 }

 const navigate=(p:Page)=>{
   setPage(p);
   setPalette(false);
   setError('');
 };

 // =========================================
 // PREMIUM LOGIN / REGISTER
 // =========================================

 if(!token) return (
   <main className="auth-wrap">

     <section className="auth-brand">

       <div className="brand">
         <span className="brand-mark">
           <Sparkles/>
         </span>
         taskflow<span className="brand-dot">.</span>
       </div>

       <div className="auth-message">

         <span className="eyebrow">
           A CLEARER WAY TO WORK
         </span>

         <h1>
           Make room for<br/>
           <em>meaningful work.</em>
         </h1>

         <p>
           Bring your tasks together, find your focus,
           and make steady progress every day.
         </p>

         <div className="auth-proof">
           <span>
             <ShieldCheck size={16}/>
             Private by design
           </span>

           <span>
             <Sparkles size={16}/>
             Calm productivity
           </span>
         </div>

       </div>

       <div className="auth-image-caption">
         YOUR SPACE. YOUR FOCUS. YOUR PROGRESS.
       </div>

     </section>

     <section className="auth-panel">

       <form className="auth-form" onSubmit={authenticate}>

         <span className="eyebrow">
           YOUR PERSONAL WORKSPACE
         </span>

         <h2>
           {authView==='login'
             ? 'Welcome back'
             : 'Create your account'}
         </h2>

         <p className="muted">
           {authView==='login'
             ? 'Sign in to pick up where you left off.'
             : 'A fresh start for your best work.'}
         </p>

         {authView==='register' && (
           <div className="two-fields">

             <label>
               First name

               <input
                 required
                 maxLength={80}
                 autoComplete="given-name"
                 placeholder="First name"
                 value={firstName}
                 onChange={e=>setFirstName(e.target.value)}
               />
             </label>

             <label>
               Last name

               <input
                 required
                 maxLength={80}
                 autoComplete="family-name"
                 placeholder="Last name"
                 value={lastName}
                 onChange={e=>setLastName(e.target.value)}
               />
             </label>

           </div>
         )}

         <label>
           Email address

           <input
             type="email"
             required
             maxLength={254}
             autoComplete="email"
             placeholder="you@example.com"
             value={email}
             onChange={e=>setEmail(e.target.value)}
           />
         </label>

         <label>
           Password

           <input
             type="password"
             required
             minLength={12}
             maxLength={72}
             autoComplete={
               authView==='login'
                 ? 'current-password'
                 : 'new-password'
             }
             placeholder="Enter your password"
             value={password}
             onChange={e=>setPassword(e.target.value)}
           />
         </label>

         {authView==='login' && (
           <div className="auth-options">

             <label className="remember-option">
               <input
                 type="checkbox"
                 defaultChecked
               />
               <span>Remember me</span>
             </label>

             <button
               type="button"
               className="forgot-button"
             >
               Forgot password?
             </button>

           </div>
         )}

         {error && (
           <div className="error" role="alert">
             {error}
           </div>
         )}

         <button
           className="primary wide auth-submit"
           disabled={loading}
         >
           {loading
             ? 'Please wait…'
             : authView==='login'
               ? 'Sign in'
               : 'Create account'}

           <ArrowRight size={17}/>
         </button>

         {authView==='login' && (
           <>

             <div className="auth-divider">
               <span>OR CONTINUE WITH</span>
             </div>

             <div className="social-login">

               <button
                 type="button"
                 className="social-button"
               >
                 <span className="google-icon">G</span>
                 Google
               </button>

               <button
                 type="button"
                 className="social-button"
               >
                 <svg
                   viewBox="0 0 24 24"
                   aria-hidden="true"
                 >
                   <path
                     fill="currentColor"
                     d="M16.4 12.8c0-2 1.6-3 1.7-3.1-1-1.4-2.5-1.6-3-1.6-1.3-.1-2.5.8-3.2.8-.6 0-1.6-.8-2.7-.8-1.4 0-2.7.8-3.5 2-1.5 2.5-.4 6.2 1.1 8.2.7 1 1.5 2 2.6 2 1 0 1.4-.7 2.7-.7s1.7.7 2.7.7 1.8-1 2.5-2c.8-1.1 1.1-2.1 1.1-2.1s-2-.8-2-3.4ZM14.2 6.7c.6-.7 1-1.6.9-2.5-.8 0-1.8.5-2.4 1.2-.5.6-1 1.5-.9 2.4.9.1 1.8-.4 2.4-1.1Z"
                   />
                 </svg>

                 Apple
               </button>

             </div>

           </>
         )}

         <p className="switch-auth">

           {authView==='login'
             ? "Don't have an account?"
             : 'Already have an account?'}

           <button
             type="button"
             onClick={()=>{
               setAuthView(v=>v==='login'?'register':'login');
               setError('');
             }}
           >
             {authView==='login'
               ? 'Create account'
               : 'Sign in'}
           </button>

         </p>

       </form>

     </section>

   </main>
 );

 const navItem=(item:{id:Page;label:string;icon:typeof LayoutDashboard})=>{
   const Icon=item.icon;

   return (
     <button
       key={item.id}
       className={`nav-item ${page===item.id?'active':''}`}
       onClick={()=>navigate(item.id)}
     >
       <Icon size={18}/>
       {item.label}

       {item.id==='tasks'&&(
         <span className="nav-count">{open}</span>
       )}
     </button>
   );
 };

 const taskCard=(t:Task,compact=false)=>(
   <article
     className={`task-card ${t.completed?'is-done':''}`}
     key={t.id}
   >

     <button
       className="check-btn"
       onClick={()=>toggle(t)}
       aria-label="Toggle completion"
     >
       {t.completed?<CheckCircle2/>:<Circle/>}
     </button>

     <button
       className="task-copy"
       onClick={()=>editTask(t)}
     >
       <strong>{t.title}</strong>

       <span>
         {t.description||'No description added'}
       </span>

       <div className="task-meta">

         <span className={`priority ${t.priority?.toLowerCase()||'medium'}`}>
           {priorityLabel[t.priority||'MEDIUM']}
         </span>

         <span className="category-chip">
           {t.category||'Personal'}
         </span>

         {t.dueDate&&(
           <span className={t.dueDate<today()&&!t.completed?'late':''}>
             <CalendarDays size={13}/>
             {new Date(`${t.dueDate}T12:00:00`).toLocaleDateString(undefined,{
               month:'short',
               day:'numeric'
             })}
           </span>
         )}

       </div>
     </button>

     <span className={`status ${t.completed?'complete':'progress'}`}>
       {t.completed?'Done':'Open'}
     </span>

     {!compact&&(
       <button
         className="row-action"
         onClick={()=>remove(t)}
         aria-label="Delete task"
       >
         <Trash2 size={16}/>
       </button>
     )}

   </article>
 );

 const pageTitle:Record<Page,string>={
   overview:'Your overview',
   tasks:'My tasks',
   board:'Board view',
   calendar:'Calendar',
   focus:'Focus mode',
   analytics:'Your analytics',
   security:'Security center',
   settings:'Settings'
 };

 const calendarDays=()=>{
   const y=month.getFullYear();
   const m=month.getMonth();
   const first=new Date(y,m,1).getDay();
   const offset=(first+6)%7;
   const count=new Date(y,m+1,0).getDate();

   return [
     ...Array<number|null>(offset).fill(null),
     ...Array.from({length:count},(_,i)=>i+1)
   ];
 };

 const commandItems=[
   ...(paletteQuery.trim()
     ? [{
         label:`Search tasks for “${paletteQuery.trim()}”`,
         action:()=>{
           setQuery(paletteQuery.trim());
           navigate('tasks');
         }
       }]
     : []),

   {
     label:'Create a new task',
     action:()=>{
       setPalette(false);
       createTask();
     }
   },

   {label:'Go to Overview',action:()=>navigate('overview')},
   {label:'Open My tasks',action:()=>navigate('tasks')},
   {label:'Open Kanban board',action:()=>navigate('board')},
   {label:'Open Calendar',action:()=>navigate('calendar')},
   {label:'Start Focus mode',action:()=>navigate('focus')},
   {label:'View Analytics',action:()=>navigate('analytics')},
   {label:'Open Security Center',action:()=>navigate('security')}

 ].filter(x=>x.label.toLowerCase().includes(paletteQuery.toLowerCase()));

 return (
   <div className="app-shell">

     <aside className="sidebar">

       <div className="brand">
         <span className="brand-mark">
           <Sparkles size={20}/>
         </span>
         taskflow<span className="brand-dot">.</span>
       </div>

       <div className="workspace-label">
         WORKSPACE
       </div>

       {pages.map(navItem)}

       <div className="workspace-label extra-label">
         INSIGHTS & ACCOUNT
       </div>

       {extras.map(navItem)}

       <div className="sidebar-bottom">

         <div className="secure-card">
           <ShieldCheck size={18}/>
           <strong>Your space is private</strong>
           <span>Your tasks are only visible to you.</span>
         </div>

         <button className="profile-row" onClick={logout}>

           <span className="avatar">
             {profile?.firstName?.[0]||'U'}
           </span>

           <span className="profile-name">
             <strong>
               {profile?.firstName} {profile?.lastName}
             </strong>

             <small>{profile?.email}</small>
           </span>

           <LogOut size={17}/>

         </button>

       </div>

     </aside>

     <main className="main">

       <header className="topbar">

         <div className="breadcrumb">
           Workspace <span>/</span>
           <strong>{pageTitle[page]}</strong>
         </div>

         <div className="top-actions">

           <button
             className="command-hint"
             onClick={()=>setPalette(true)}
           >
             <Search size={15}/>
             Search
             <kbd>Ctrl K</kbd>
           </button>

           <button
             className="icon-btn"
             onClick={()=>setDark(v=>!v)}
             aria-label="Toggle theme"
           >
             {dark?<Sun size={18}/>:<Moon size={18}/>}
           </button>

           <span className="avatar small">
             {profile?.firstName?.[0]||'U'}
           </span>

         </div>

       </header>

       <div className="content">

         <section className="welcome-row">

           <div>
             <div className="eyebrow">
               {page==='overview'
                 ?'YOUR WORKSPACE AT A GLANCE'
                 :'YOUR PERSONAL WORKSPACE'}
             </div>

             <h1>
               {pageTitle[page]} <span>✳</span>
             </h1>

             <p className="muted">
               {page==='overview'
                 ?`Good to see you, ${profile?.firstName||'there'}. Here's what matters today.`
                 :'A little progress adds up. Keep your momentum.'}
             </p>
           </div>

           <button className="primary" onClick={createTask}>
             <Plus size={18}/>
             New task
           </button>

         </section>

         {error&&(
           <div className="error page-error" role="alert">
             {error}
             <button onClick={()=>setError('')}>
               <X size={15}/>
             </button>
           </div>
         )}

         {(page==='overview'||page==='analytics')&&(
           <section className="stats">

             <article className="stat-card">
               <span className="stat-icon sage"><ListTodo/></span>
               <span className="stat-label">Total tasks</span>
               <strong>{tasks.length}</strong>
               <small>Across your workspace</small>
             </article>

             <article className="stat-card">
               <span className="stat-icon amber"><Target/></span>
               <span className="stat-label">Open tasks</span>
               <strong>{open}</strong>
               <small>Ready for your focus</small>
             </article>

             <article className="stat-card">
               <span className="stat-icon mint"><CheckCircle2/></span>
               <span className="stat-label">Completed</span>
               <strong>{done}</strong>
               <small>Small wins add up</small>
             </article>

             <article className="stat-card">
               <span className="stat-icon dark"><Activity/></span>
               <span className="stat-label">Completion</span>
               <strong>{completion}%</strong>

               <div className="progress-track">
                 <span style={{width:`${completion}%`}}/>
               </div>
             </article>

           </section>
         )}

         {page==='overview'&&(
           <>

             <section className="hero-panel">

               <div>
                 <span className="eyebrow light">
                   A GOOD PLACE TO START
                 </span>

                 <h2>
                   Make today<br/>
                   <em>count.</em>
                 </h2>

                 <p>
                   {open
                     ?`${open} open ${open===1?'task':'tasks'} waiting for your attention.`
                     :'You have a clear runway. Add something worth doing.'}
                 </p>

                 <button
                   className="hero-button"
                   onClick={()=>navigate('tasks')}
                 >
                   Plan your day <ArrowRight size={16}/>
                 </button>
               </div>

               <div className="hero-orbit">
                 <div className="orbit-ring">
                   <div>
                     <strong>{completion}%</strong>
                     <span>complete</span>
                   </div>
                 </div>
                 <Sparkles className="orbit-spark"/>
               </div>

             </section>

             <div className="two-column">

               <section className="panel">

                 <div className="section-heading">
                   <div>
                     <span className="eyebrow">YOUR NEXT MOVES</span>
                     <h2>Priority list</h2>
                   </div>

                   <button
                     className="text-button"
                     onClick={()=>navigate('tasks')}
                   >
                     See all <ArrowRight size={15}/>
                   </button>
                 </div>

                 {tasks
                   .filter(t=>!t.completed)
                   .sort((a,b)=>
                     ['CRITICAL','HIGH','MEDIUM','LOW'].indexOf(a.priority)
                     -
                     ['CRITICAL','HIGH','MEDIUM','LOW'].indexOf(b.priority)
                   )
                   .slice(0,4)
                   .map(t=>taskCard(t,true))
                 }

                 {open===0&&(
                   <div className="empty">
                     <Sparkles/>
                     <h3>Nothing urgent</h3>
                     <p>Enjoy the breathing room or add a new task.</p>
                   </div>
                 )}

               </section>

               <section className="panel">

                 <div className="section-heading">
                   <div>
                     <span className="eyebrow">AT A GLANCE</span>
                     <h2>Workspace health</h2>
                   </div>
                   <ShieldCheck/>
                 </div>

                 <div className="health-row">
                   <span>Tasks completed</span>
                   <strong>{completion}%</strong>
                 </div>

                 <div className="progress-track tall">
                   <span style={{width:`${completion}%`}}/>
                 </div>

                 <div className="health-row">
                   <span>Overdue tasks</span>
                   <strong className={overdue?'text-danger':''}>
                     {overdue}
                   </strong>
                 </div>

                 <div className="health-row">
                   <span>High priority open</span>
                   <strong>
                     {tasks.filter(t=>!t.completed&&['HIGH','CRITICAL'].includes(t.priority)).length}
                   </strong>
                 </div>

                 <button
                   className="secondary full"
                   onClick={()=>navigate('analytics')}
                 >
                   Explore analytics <ArrowRight size={15}/>
                 </button>

               </section>

             </div>

           </>
         )}

         {page==='tasks'&&(
           <section className="panel">

             <div className="toolbar">

               <div className="search-box">
                 <Search size={16}/>
                 <input
                   placeholder="Search tasks, notes, categories…"
                   value={query}
                   onChange={e=>setQuery(e.target.value)}
                 />
               </div>

               <select
                 value={filter}
                 onChange={e=>setFilter(e.target.value)}
               >
                 <option value="ALL">All tasks</option>
                 <option value="OPEN">Open</option>
                 <option value="DONE">Completed</option>
                 <option value="CRITICAL">Critical</option>
                 <option value="HIGH">High priority</option>
                 <option value="MEDIUM">Medium</option>
                 <option value="LOW">Low</option>
               </select>

               <select
                 value={sort}
                 onChange={e=>setSort(e.target.value)}
               >
                 <option value="due">Sort: due date</option>
                 <option value="priority">Sort: priority</option>
                 <option value="title">Sort: title</option>
               </select>

             </div>

             {filtered.length
               ?filtered.map(t=>taskCard(t))
               :(
                 <div className="empty">
                   <Sparkles/>
                   <h3>No tasks found</h3>
                   <p>Try changing your filters or create a new task.</p>
                   <button className="secondary" onClick={createTask}>
                     <Plus size={16}/> Create task
                   </button>
                 </div>
               )
             }

           </section>
         )}

         {page==='board'&&(
           <section className="kanban">

             {[
               {label:'To do',items:tasks.filter(t=>!t.completed),key:'todo'},
               {label:'Completed',items:tasks.filter(t=>t.completed),key:'done'}
             ].map(col=>(
               <div
                 className="kanban-column"
                 key={col.key}
                 onDragOver={e=>e.preventDefault()}
                 onDrop={e=>{
                   e.preventDefault();

                   const id=Number(e.dataTransfer.getData('text/task-id'));
                   const dragged=tasks.find(x=>x.id===id);

                   if(dragged&&dragged.completed!==(col.key==='done'))
                     toggle(dragged);
                 }}
               >

                 <div className="kanban-head">
                   <h3>{col.label}</h3>
                   <span>{col.items.length}</span>
                 </div>

                 {col.items.map(t=>(
                   <div
                     className="kanban-card"
                     key={t.id}
                     draggable
                     onDragStart={e=>e.dataTransfer.setData('text/task-id',String(t.id))}
                   >

                     <div className="kanban-card-top">
                       <span className={`priority ${t.priority?.toLowerCase()}`}>
                         {priorityLabel[t.priority||'MEDIUM']}
                       </span>

                       <button
                         className="row-action"
                         onClick={()=>editTask(t)}
                       >
                         Edit
                       </button>
                     </div>

                     <strong>{t.title}</strong>

                     <p>{t.description||'No description'}</p>

                     <div className="kanban-foot">
                       <span>{t.category}</span>

                       <button
                         className="secondary small-button"
                         onClick={()=>toggle(t)}
                       >
                         {t.completed?'Reopen':'Complete'}
                       </button>
                     </div>

                   </div>
                 ))}

                 {!col.items.length&&(
                   <p className="muted">Nothing here yet.</p>
                 )}

               </div>
             ))}

           </section>
         )}

         {page==='calendar'&&(
           <section className="panel">

             <div className="calendar-head">

               <button
                 className="icon-btn"
                 onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()-1,1))}
               >
                 <ChevronLeft/>
               </button>

               <h2>
                 {month.toLocaleDateString(undefined,{
                   month:'long',
                   year:'numeric'
                 })}
               </h2>

               <button
                 className="icon-btn"
                 onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()+1,1))}
               >
                 <ChevronRight/>
               </button>

             </div>

             <div className="calendar-grid">

               {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>(
                 <strong key={d}>{d}</strong>
               ))}

               {calendarDays().map((d,i)=>{
                 const date=d
                   ?`${month.getFullYear()}-${String(month.getMonth()+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`
                   :'';

                 const items=tasks.filter(t=>t.dueDate===date);

                 return (
                   <div
                     className={`calendar-cell ${date===today()?'is-today':''}`}
                     key={i}
                   >
                     <span>{d||''}</span>

                     {items.map(t=>(
                       <button
                         key={t.id}
                         className={`calendar-task ${t.completed?'done':''}`}
                         onClick={()=>editTask(t)}
                       >
                         {t.title}
                       </button>
                     ))}

                   </div>
                 );
               })}

             </div>

             <p className="muted calendar-note">
               Select a task to edit it. Add a due date when creating or editing a task.
             </p>

           </section>
         )}

         {page==='focus'&&(
           <section className="focus-panel">

             <span className="eyebrow light">
               PROTECT YOUR ATTENTION
             </span>

             <h2>One thing at a time.</h2>

             <p>
               Choose a task, set your intention, and give it your full attention.
             </p>

             <select className="focus-select" id="focus-task">
               <option value="">Choose a task (optional)</option>

               {tasks.filter(t=>!t.completed).map(t=>(
                 <option key={t.id}>{t.title}</option>
               ))}
             </select>

             <div className="timer-face">
               <strong>
                 {String(Math.floor(focusSeconds/60)).padStart(2,'0')}:
                 {String(focusSeconds%60).padStart(2,'0')}
               </strong>
               <span>FOCUS SESSION</span>
             </div>

             <div className="timer-actions">

               <button
                 className="hero-button"
                 onClick={()=>setFocusRunning(v=>!v)}
               >
                 {focusRunning?'Pause':'Start focus'}
                 <Timer size={17}/>
               </button>

               <button
                 className="focus-reset"
                 onClick={()=>{
                   setFocusRunning(false);
                   setFocusSeconds(25*60);
                 }}
               >
                 Reset 25:00
               </button>

             </div>

             <p className="focus-tip">
               <Sparkles size={15}/>
               A short focused session is better than a perfect plan.
             </p>

           </section>
         )}

         {page==='analytics'&&(
           <section className="two-column">

             <div className="panel">

               <span className="eyebrow">YOUR TASK MIX</span>
               <h2>Progress snapshot</h2>

               <div className="analytics-number">
                 {completion}
                 <small>% complete</small>
               </div>

               <div className="progress-track tall">
                 <span style={{width:`${completion}%`}}/>
               </div>

               <div className="health-row">
                 <span>Completed</span>
                 <strong>{done}</strong>
               </div>

               <div className="health-row">
                 <span>Still open</span>
                 <strong>{open}</strong>
               </div>

               <div className="health-row">
                 <span>Overdue</span>
                 <strong className="text-danger">{overdue}</strong>
               </div>

             </div>

             <div className="panel">

               <span className="eyebrow">CATEGORY BREAKDOWN</span>
               <h2>Where work lives</h2>

               {[...new Set(tasks.map(t=>t.category||'Personal'))].map(c=>{
                 const n=tasks.filter(t=>(t.category||'Personal')===c).length;

                 return (
                   <div className="bar-row" key={c}>
                     <div>
                       <span>{c}</span>
                       <strong>{n}</strong>
                     </div>

                     <div className="progress-track">
                       <span style={{width:`${tasks.length?n/tasks.length*100:0}%`}}/>
                     </div>
                   </div>
                 );
               })}

               {!tasks.length&&(
                 <p className="muted">
                   Create tasks to start building your analytics.
                 </p>
               )}

             </div>

           </section>
         )}

         {page==='security'&&(
           <section className="panel security-panel">

             <div className="security-banner">
               <ShieldCheck size={30}/>

               <div>
                 <h2>Your account is protected</h2>
                 <p>Security information based on the current application setup.</p>
               </div>

               <span className="status complete">Session active</span>
             </div>

             <div className="security-item">
               <div>
                 <strong>Authentication</strong>
                 <span>Signed in using a JWT bearer token.</span>
               </div>
               <CheckCircle2/>
             </div>

             <div className="security-item">
               <div>
                 <strong>Session storage</strong>
                 <span>Your access token is stored in this browser tab's session storage and cleared when you sign out.</span>
               </div>
               <CheckCircle2/>
             </div>

             <div className="security-item">
               <div>
                 <strong>Account data isolation</strong>
                 <span>Task endpoints enforce ownership on the backend. Login history and MFA are not currently exposed by this application.</span>
               </div>
               <CheckCircle2/>
             </div>

             <div className="security-disclaimer">
               This page reports implemented application behavior; it does not represent a live security audit.
             </div>

           </section>
         )}

         {page==='settings'&&(
           <section className="panel settings-panel">

             <span className="eyebrow">PREFERENCES</span>
             <h2>Make Taskflow yours</h2>

             <div className="setting-row">
               <div>
                 <strong>Appearance</strong>
                 <span>Choose a light or dark workspace.</span>
               </div>

               <button
                 className="secondary"
                 onClick={()=>setDark(v=>!v)}
               >
                 {dark?<Sun size={16}/>:<Moon size={16}/>}
                 {dark?'Light mode':'Dark mode'}
               </button>
             </div>

             <div className="setting-row">
               <div>
                 <strong>Account</strong>
                 <span>
                   {profile?.firstName} {profile?.lastName} · {profile?.email}
                 </span>
               </div>

               <button className="secondary" onClick={logout}>
                 <LogOut size={16}/>
                 Sign out
               </button>
             </div>

             <div className="setting-row">
               <div>
                 <strong>Keyboard shortcut</strong>
                 <span>Open quick actions from anywhere in the app.</span>
               </div>

               <kbd>Ctrl + K</kbd>
             </div>

           </section>
         )}

         <footer className="footer">

           <span>
             <Activity size={14}/>
             Keep your pace, not someone else's.
           </span>

           <button
             className="footer-command"
             onClick={()=>setPalette(true)}
           >
             <Command size={14}/>
             Quick actions
             <kbd>Ctrl K</kbd>
           </button>

         </footer>

       </div>

     </main>

     {modal&&(
       <div
         className="modal-backdrop"
         onMouseDown={e=>{
           if(e.target===e.currentTarget)setModal(false);
         }}
       >

         <form className="modal" onSubmit={saveTask}>

           <div className="modal-head">
             <div>
               <span className="eyebrow">MAKE IT HAPPEN</span>
               <h2>{editing?'Edit task':'Create a task'}</h2>
             </div>

             <button
               type="button"
               className="icon-btn"
               onClick={()=>setModal(false)}
             >
               <X/>
             </button>
           </div>

           <label>
             Task title

             <input
               autoFocus
               required
               maxLength={150}
               placeholder="What needs to get done?"
               value={title}
               onChange={e=>setTitle(e.target.value)}
             />
           </label>

           <label>
             Description <span className="optional">Optional</span>

             <textarea
               rows={3}
               maxLength={2000}
               value={description}
               onChange={e=>setDescription(e.target.value)}
               placeholder="Add a few details…"
             />
           </label>

           <div className="form-grid">

             <label>
               Priority

               <select
                 value={priority}
                 onChange={e=>setPriority(e.target.value as Priority)}
               >
                 <option value="LOW">Low</option>
                 <option value="MEDIUM">Medium</option>
                 <option value="HIGH">High</option>
                 <option value="CRITICAL">Critical</option>
               </select>
             </label>

             <label>
               Category

               <select
                 value={category}
                 onChange={e=>setCategory(e.target.value)}
               >
                 {['Personal','Work','Study','Health','Finance','Other'].map(c=>(
                   <option key={c}>{c}</option>
                 ))}
               </select>
             </label>

           </div>

           <label>
             Due date

             <input
               type="date"
               min="2000-01-01"
               value={dueDate}
               onChange={e=>setDueDate(e.target.value)}
             />
           </label>

           <div className="modal-actions">

             <button
               type="button"
               className="secondary"
               onClick={()=>setModal(false)}
             >
               Cancel
             </button>

             <button className="primary" disabled={loading}>
               <Plus size={17}/>
               {loading
                 ?'Saving…'
                 :editing
                   ?'Save changes'
                   :'Create task'}
             </button>

           </div>

         </form>

       </div>
     )}

     {palette&&(
       <div
         className="palette-backdrop"
         onMouseDown={e=>{
           if(e.target===e.currentTarget)setPalette(false);
         }}
       >

         <div className="palette">

           <div className="palette-search">
             <Search/>

             <input
               autoFocus
               placeholder="What would you like to do?"
               value={paletteQuery}
               onChange={e=>setPaletteQuery(e.target.value)}
             />

             <kbd>ESC</kbd>
           </div>

           {commandItems.map((item,i)=>(
             <button key={i} onClick={item.action}>
               <Command size={15}/>
               {item.label}
               <ArrowRight size={15}/>
             </button>
           ))}

           {!commandItems.length&&(
             <p className="muted">No matching actions.</p>
           )}

           <div className="palette-foot">
             Navigate your workspace faster
             <kbd>Ctrl K</kbd>
           </div>

         </div>

       </div>
     )}

     {toast&&(
       <div className="toast">
         <Check size={16}/>
         {toast}
       </div>
     )}

   </div>
 );
}