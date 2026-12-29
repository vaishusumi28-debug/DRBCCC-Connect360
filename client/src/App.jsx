import React, { useEffect, useMemo, useState } from "react";

const api = async (path, options = {}, token = "") => {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`/api${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed");
  return data;
};

function App() {
  const [departments, setDepartments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedShift, setSelectedShift] = useState("All");
  const [selectedDepartment, setSelectedDepartment] = useState("All");
  const [visitorCount, setVisitorCount] = useState(0);
  const [page, setPage] = useState("home");
  const [token, setToken] = useState(localStorage.getItem("connect360_token") || "");
  const [admin, setAdmin] = useState(null);
  const [login, setLogin] = useState({ email: "admin@connect360.local", password: "" });
  const [form, setForm] = useState(emptyForm());
  const [editingId, setEditingId] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  function emptyForm() {
    return { title: "", description: "", department: "Computer Science with Data Science", category: "Workshop", date: "", status: "upcoming", whatsappUrl: "", registrationUrl: "" };
  }

  async function loadPublic() {
    const [d, a, e, v] = await Promise.all([
      api("/departments"), api("/activities"), api("/common-events"), api("/visitors")
    ]);
    setDepartments(d.departments || []);
    setActivities(a.activities || []);
    setEvents(e.events || []);
    setVisitorCount(v.visitorCount || 0);
  }

  useEffect(() => {
    loadPublic().catch(err => setNotice(err.message));
    api("/visitors", { method: "POST" }).then(v => setVisitorCount(v.visitorCount)).catch(() => {});
  }, []);

  useEffect(() => {
    if (token) api("/admin/me", {}, token).then(r => setAdmin(r.admin)).catch(() => {
      localStorage.removeItem("connect360_token"); setToken(""); setAdmin(null);
    });
  }, [token]);

  const visibleDepartments = useMemo(() => departments.filter(d => selectedShift === "All" || d.shift === selectedShift), [departments, selectedShift]);
  const visibleActivities = useMemo(() => activities.filter(a =>
    (selectedDepartment === "All" || a.department === selectedDepartment) &&
    (selectedShift === "All" || a.shift === selectedShift)
  ), [activities, selectedDepartment, selectedShift]);

  const go = id => { setPage(id); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const chooseDepartment = name => { setSelectedDepartment(name); setPage("activities"); };
  const logout = () => { localStorage.removeItem("connect360_token"); setToken(""); setAdmin(null); setNotice("Logged out."); };

  async function submitLogin(e) {
    e.preventDefault(); setBusy(true); setNotice("");
    try {
      const result = await api("/admin/login", { method: "POST", body: JSON.stringify(login) });
      localStorage.setItem("connect360_token", result.token); setToken(result.token); setAdmin(result.admin); setPage("admin");
    } catch (err) { setNotice(err.message); }
    finally { setBusy(false); }
  }

  async function saveActivity(e) {
    e.preventDefault(); setBusy(true); setNotice("");
    try {
      const path = editingId ? `/admin/activities/${editingId}` : "/admin/activities";
      await api(path, { method: editingId ? "PUT" : "POST", body: JSON.stringify(form) }, token);
      setForm(emptyForm()); setEditingId(""); await loadPublic(); setNotice("Activity saved successfully.");
    } catch (err) { setNotice(err.message); }
    finally { setBusy(false); }
  }

  function editActivity(item) {
    setForm({ title: item.title, description: item.description || "", department: item.department, category: item.category || "Other", date: item.date || "", status: item.status || "upcoming", whatsappUrl: item.whatsappUrl || "", registrationUrl: item.registrationUrl || "" });
    setEditingId(item.id); window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteActivity(id) {
    if (!window.confirm("Delete this activity?")) return;
    try { await api(`/admin/activities/${id}`, { method: "DELETE" }, token); await loadPublic(); setNotice("Activity deleted."); }
    catch (err) { setNotice(err.message); }
  }

  const deptMeta = name => departments.find(d => d.name === name);

  return <div>
    <header className="topbar">
      <a className="brand" href="#" onClick={e => { e.preventDefault(); go("home"); }}>
        <span className="brand-mark">C360</span><span><b>DRBCCC</b><small>CONNECT360</small></span>
      </a>
      <nav>
        {["HOME","SHIFTS","DEPARTMENTS","ACTIVITIES","COMMON EVENTS","HOW TO JOIN","CONTACT"].map((item,i) =>
          <button key={item} className="navlink" onClick={() => go(["home","shifts","departments","activities","events","join","contact"][i])}>{item}</button>
        )}
        <button className="admin-nav" onClick={() => go("admin")}>ADMIN</button>
      </nav>
    </header>

    <main>
      {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice("")}>×</button></div>}

      {page === "home" && <section className="hero">
        <div className="hero-content">
          <p className="eyebrow">DHARMAMURTHI RAO BAHADUR CALAVALA CUNNAN CHETTY'S HINDU COLLEGE</p>
          <h1>Discover. Participate.<br/><span>Connect.</span></h1>
          <p className="hero-copy">Your college, your departments, your activities — all in one place. Explore opportunities, join events and stay connected with campus life.</p>
          <div className="hero-actions"><button className="primary" onClick={() => go("departments")}>Explore Departments</button><button className="secondary" onClick={() => go("activities")}>View Activities</button></div>
          <div className="hero-stats"><div><b>24</b><small>Departments</small></div><div><b>2</b><small>Shifts</small></div><div><b>{visitorCount}</b><small>Visitors</small></div></div>
        </div>
        <div className="hero-art"><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="art-card"><span>✦</span><b>CONNECT</b><small>Campus life starts here</small></div><div className="float f1">📚</div><div className="float f2">💡</div><div className="float f3">🎓</div></div>
      </section>}

      {page === "shifts" && <section className="section"><SectionHeading eyebrow="ACADEMIC SESSIONS" title="Explore by Shift" text="Choose your shift to discover the departments and activities."/><div className="shift-grid">{["Shift 1","Shift 2"].map((s,i)=><button className="shift-card" key={s} onClick={() => {setSelectedShift(s);setSelectedDepartment("All");go("departments");}}><span>{i===0?"☀️":"🌙"}</span><h2>{s}</h2><p>{departments.filter(d=>d.shift===s).length} Departments</p><b>Explore shift →</b></button>)}</div></section>}

      {page === "departments" && <section className="section"><SectionHeading eyebrow="FIND YOUR COMMUNITY" title="All Departments" text="Select a department to view its activities and opportunities."/><div className="filters"><button className={selectedShift==="All"?"chip active":"chip"} onClick={()=>setSelectedShift("All")}>All Shifts</button>{["Shift 1","Shift 2"].map(s=><button className={selectedShift===s?"chip active":"chip"} onClick={()=>setSelectedShift(s)} key={s}>{s}</button>)}</div><div className="dept-grid">{visibleDepartments.map(d=><button className="dept-card" key={d.name} onClick={()=>chooseDepartment(d.name)}><span>{d.icon}</span><div><b>{d.name}</b><small>{d.shift}</small></div><strong>→</strong></button>)}</div></section>}

      {page === "activities" && <section className="section"><SectionHeading eyebrow="CAMPUS HAPPENINGS" title="Activities & Events" text="Browse department-wise workshops, competitions, seminars and more."/><div className="filters"><select value={selectedShift} onChange={e=>setSelectedShift(e.target.value)}><option>All</option><option>Shift 1</option><option>Shift 2</option></select><select value={selectedDepartment} onChange={e=>setSelectedDepartment(e.target.value)}><option>All</option>{departments.map(d=><option key={d.name}>{d.name}</option>)}</select></div>{visibleActivities.length===0?<div className="empty"><span>✦</span><h3>No activities published yet</h3><p>New activities will appear here when the administrator adds them.</p></div>:<div className="activity-grid">{visibleActivities.map(a=><ActivityCard key={a.id} item={a}/>)}</div>}</section>}

      {page === "events" && <section className="section"><SectionHeading eyebrow="TOGETHER AS ONE COLLEGE" title="Common College Events" text="College-wide celebrations and announcements."/><div className="event-grid">{events.map(e=><div className="event-card" key={e.id}><span>✦</span><h3>{e.title}</h3><p>{e.description}</p></div>)}</div></section>}

      {page === "join" && <section className="section narrow"><SectionHeading eyebrow="GET INVOLVED" title="How to Join" text="Take part in your college community in a few simple steps."/><ol className="steps"><li><b>Explore your shift</b><p>Choose Shift 1 or Shift 2 to find your department.</p></li><li><b>Choose an activity</b><p>Read the activity details, date and registration information.</p></li><li><b>Register or contact the organiser</b><p>Use the registration link or WhatsApp group link when provided.</p></li><li><b>Participate and connect</b><p>Attend the event and stay connected with your college community.</p></li></ol></section>}

      {page === "contact" && <section className="section narrow"><SectionHeading eyebrow="WE ARE HERE TO HELP" title="Contact" text="For activity updates, contact the respective department or college office."/><div className="contact-card"><b>DRBCCC Hindu College</b><p>Connect360 — College Activities Portal</p><p>Please refer to official college communication channels for verified contact details.</p></div></section>}

      {page === "admin" && <section className="section admin-section"><SectionHeading eyebrow="PORTAL MANAGEMENT" title="Administrator" text="One shared administrator account manages activities for every department."/>
        {!token || !admin ? <form className="login-card" onSubmit={submitLogin}><h2>Admin Login</h2><label>Email<input type="email" required value={login.email} onChange={e=>setLogin({...login,email:e.target.value})}/></label><label>Password<input type="password" required value={login.password} onChange={e=>setLogin({...login,password:e.target.value})}/></label><button className="primary full" disabled={busy}>{busy?"Please wait…":"Login"}</button></form> :
        <div className="dashboard">
          <div className="dash-head"><div><b>Welcome, {admin.name}</b><small>Manage activities across all departments</small></div><button className="secondary" onClick={logout}>Logout</button></div>
          <form className="activity-form" onSubmit={saveActivity}><h2>{editingId?"Edit Activity":"Add New Activity"}</h2><div className="form-grid">
            <label>Activity title<input required maxLength="120" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
            <label>Department<select value={form.department} onChange={e=>setForm({...form,department:e.target.value})}>{departments.map(d=><option key={d.name} value={d.name}>{d.shift} — {d.name}</option>)}</select></label>
            <label>Category<input value={form.category} onChange={e=>setForm({...form,category:e.target.value})}/></label>
            <label>Date<input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></label>
            <label>Status<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="upcoming">Upcoming</option><option value="completed">Completed</option></select></label>
            <label>WhatsApp group link (optional)<input type="url" placeholder="https://chat.whatsapp.com/..." value={form.whatsappUrl} onChange={e=>setForm({...form,whatsappUrl:e.target.value})}/></label>
            <label>Registration link (optional)<input type="url" placeholder="https://..." value={form.registrationUrl} onChange={e=>setForm({...form,registrationUrl:e.target.value})}/></label>
          </div><label>Description<textarea rows="4" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><div className="form-actions"><button className="primary" disabled={busy}>{busy?"Saving…":editingId?"Update Activity":"Publish Activity"}</button>{editingId&&<button type="button" className="secondary" onClick={()=>{setEditingId("");setForm(emptyForm());}}>Cancel Edit</button>}</div></form>
          <h2 className="manage-title">Published Activities ({activities.length})</h2><div className="manage-list">{activities.map(a=><div className="manage-row" key={a.id}><div><b>{a.title}</b><small>{a.shift} · {a.department} · {a.date || "Date not set"}</small></div><div className="manage-actions"><button onClick={()=>editActivity(a)}>Edit</button><button className="danger" onClick={()=>deleteActivity(a.id)}>Delete</button></div></div>)}</div>
        </div>}
      </section>}
    </main>

    <footer><div><b>DRBCCC CONNECT360</b><p>Discover · Participate · Connect</p></div><small>© 2026 DRBCCC Connect360. All rights reserved.</small><small>Visitor count: {visitorCount}</small></footer>
  </div>;
}

function SectionHeading({eyebrow,title,text}) {
  return <div className="section-heading"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{text}</p></div>;
}
function ActivityCard({item}) {
  return <article className="activity-card"><div className="activity-top"><span>{item.category || "Activity"}</span><small>{item.status || "upcoming"}</small></div><h3>{item.title}</h3><p>{item.description}</p><div className="activity-meta"><span>🏛️ {item.department}</span>{item.date&&<span>📅 {item.date}</span>}</div><div className="activity-links">{item.registrationUrl&&<a href={item.registrationUrl} target="_blank" rel="noreferrer">Register ↗</a>}{item.whatsappUrl&&<a className="whatsapp" href={item.whatsappUrl} target="_blank" rel="noreferrer">Join WhatsApp ↗</a>}</div></article>;
}

export default App;
