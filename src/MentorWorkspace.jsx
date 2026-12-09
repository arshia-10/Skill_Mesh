import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, BookOpen, CalendarDays, Check, ChevronRight, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { currentUser, scoreFor, useStore } from './store/useStore';
import { service } from './services/api';

const isDemo = user => user?.email?.endsWith('@skillmesh.demo');
const errorMessage = error => error.response?.data?.error?.message || error.message || 'Something went wrong. Please try again.';
const localInputDate = date => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const defaultSessionStart = () => {
  const date = new Date(Date.now() + 24 * 60 * 60 * 1000);
  date.setMinutes(0, 0, 0);
  return localInputDate(date);
};
const dateLabel = value => new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

function Heading({ title, subtitle, action }) {
  return <div className="page-title"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action && <div className="row">{action}</div>}</div>;
}

function Panel({ children, className = '' }) {
  return <section className={`card ${className}`}>{children}</section>;
}

function ActionButton({ children, variant = 'primary', ...props }) {
  return <button className={`btn btn-${variant}`} {...props}>{children}</button>;
}

function Field({ label, children }) {
  return <div className="field"><label className="label">{label}{children}</label></div>;
}

function Input(props) {
  return <input className="input" {...props}/>;
}

function demoLeaderboard(store) {
  return store.users
    .filter(user => user.role === 'student')
    .map(user => ({ id: user.id, name: user.name, score: scoreFor(user).total, tier: scoreFor(user).tier, skills: (user.skills || []).map(skill => skill.name), activityMinutes: (store.activities || []).filter(activity => activity.userId === user.id).reduce((sum, activity) => sum + activity.duration, 0), quizAttempts: 0 }))
    .sort((left, right) => right.score - left.score || left.name.localeCompare(right.name));
}

export function MentorDashboard() {
  const store = useStore();
  const user = currentUser(store);
  const demo = isDemo(user);
  const [data, setData] = useState({ sessions: [], projects: [], leaderboard: [] });
  const [loading, setLoading] = useState(!demo);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (demo) {
      setData({
        sessions: store.mentorSessions.filter(session => session.mentorId === user.id),
        projects: store.mentorProjects.filter(project => project.mentorId === user.id),
        leaderboard: demoLeaderboard(store),
      });
      setLoading(false);
      setError('');
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([service.getMentorSessions(), service.getMentorProjects(), service.getMentorLeaderboard()])
      .then(([sessions, projects, leaderboard]) => {
        if (active) setData({ sessions: sessions.sessions, projects: projects.projects, leaderboard: leaderboard.leaderboard });
      })
      .catch(requestError => {
        if (active) setError(errorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [demo, retry, store.mentorProjects, store.mentorSessions, store.users, store.activities, user.id]);

  const upcomingSessions = data.sessions.filter(session => session.status === 'OPEN' && new Date(session.startsAt) > new Date());
  const activeProjects = data.projects.filter(project => project.status === 'OPEN');
  const pendingIdeas = data.projects.reduce((total, project) =>
    total + (project.submissions || []).filter(submission => submission.status === 'PENDING').length, 0);

  return (
    <div className="workspace-studio mentor-studio">
      <section className="studio-banner studio-banner-navy">
        <div className="studio-banner-copy">
          <span className="studio-eyebrow"><CalendarDays size={13}/> MENTOR COMMAND</span>
          <h1>Welcome, {user.name.split(' ')[0]}</h1>
          <p>Guide students from early technical exploration to shipped, verifiable engineering deliverables.</p>
        </div>
        <div className="studio-banner-actions">
          <Link className="btn studio-cta-light" to="/mentor/sessions"><Plus size={14}/> Create a session</Link>
          <Link className="btn btn-secondary" to="/mentor/leaderboard">View leaderboard</Link>
        </div>
      </section>

      {error && <div className="studio-alert-band"><p role="alert">Could not load mentor workspace: {error}</p><ActionButton variant="secondary" onClick={() => setRetry(value => value + 1)}>Retry</ActionButton></div>}
      {loading ? <div className="studio-loading-panel"><p>Loading your mentor workspace...</p></div> : <>
        <section className="studio-kpi-strip" aria-label="Mentor workspace summary">
          <div className="studio-kpi-cell">
            <span className="studio-kpi-label"><CalendarDays size={14}/> Upcoming sessions</span>
            <strong className="studio-kpi-value">{upcomingSessions.length}</strong>
            <span className="studio-kpi-detail">Sessions open for students</span>
          </div>
          <div className="studio-kpi-cell">
            <span className="studio-kpi-label"><BookOpen size={14}/> Open project briefs</span>
            <strong className="studio-kpi-value">{activeProjects.length}</strong>
            <span className="studio-kpi-detail">Accepting student ideas</span>
          </div>
          <div className="studio-kpi-cell">
            <span className="studio-kpi-label"><Check size={14}/> Ideas to review</span>
            <strong className="studio-kpi-value">{pendingIdeas}</strong>
            <span className="studio-kpi-detail">Waiting for your feedback</span>
          </div>
          <div className="studio-kpi-cell">
            <span className="studio-kpi-label"><BarChart3 size={14}/> Student leaderboard</span>
            <strong className="studio-kpi-value">{data.leaderboard.length}</strong>
            <span className="studio-kpi-detail">Ranked by Builder Score</span>
          </div>
        </section>

        <section className="discovery-detail-grid">
          <div className="studio-panel studio-panel-primary">
            <div className="studio-panel-head">
              <div><h2>Next sessions</h2><p>Keep reserved office hours ready for focused guidance.</p></div>
              <Link className="btn btn-secondary" to="/mentor/sessions">Manage <ChevronRight size={14}/></Link>
            </div>
            {upcomingSessions.length ? (
              <div className="studio-queue-list">
                {upcomingSessions.slice(0, 3).map(session => (
                  <div className="studio-queue-row" key={session.id}>
                    <div><strong>{session.title}</strong><p className="muted">{dateLabel(session.startsAt)} · {session.duration} min</p></div>
                    <span className="badge badge-blue">{session.bookedCount ?? session.bookings?.length ?? 0}/{session.capacity} booked</span>
                  </div>
                ))}
              </div>
            ) : <p className="muted studio-empty-copy">No upcoming sessions yet. Create one to start meeting students.</p>}
          </div>

          <div className="studio-panel studio-panel-tint">
            <div className="studio-panel-head">
              <div><h2>Project ideas</h2><p>Student proposals connected to your briefs.</p></div>
              <Link className="btn btn-secondary" to="/mentor/projects">Review ideas <ChevronRight size={14}/></Link>
            </div>
            {data.projects.length ? (
              <div className="studio-queue-list">
                {data.projects.slice(0, 3).map(project => (
                  <div className="studio-queue-row" key={project.id}>
                    <div><strong>{project.title}</strong><p className="muted">{project.submissions?.length ?? project.submissionCount ?? 0} submissions · {project.status.toLowerCase()}</p></div>
                    <span className="badge badge-amber">{project.submissions?.filter(submission => submission.status === 'PENDING').length || 0} pending</span>
                  </div>
                ))}
              </div>
            ) : <p className="muted studio-empty-copy">Publish a project brief so students can submit their ideas.</p>}
          </div>
        </section>

        <section className="studio-panel mentor-leaderboard-preview">
          <div className="studio-panel-head">
            <div><h2>Student leaders</h2><p>Transparent Builder Score benchmark across skills, activity, evidence, and quizzes.</p></div>
            <Link className="btn btn-secondary" to="/mentor/leaderboard">Full leaderboard <ChevronRight size={14}/></Link>
          </div>
          <div className="studio-queue-list">
            {data.leaderboard.slice(0, 5).map((student, index) => (
              <div className="studio-queue-row" key={student.id}>
                <div className="row">
                  <span className="badge badge-blue">#{index + 1}</span>
                  <div><strong>{student.name}</strong><p className="muted">{(student.skills || []).slice(0, 3).join(' · ') || 'Skills not added yet'}</p></div>
                </div>
                <span className="badge badge-green">{student.score} · {student.tier}</span>
              </div>
            ))}
          </div>
        </section>
      </>}
    </div>
  );
}

export function MentorSessions({ student = false }) {
  const store = useStore();
  const user = currentUser(store);
  const demo = isDemo(user);
  const [sessions, setSessions] = useState(() => demo ? store.mentorSessions : []);
  const [loading, setLoading] = useState(!demo);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [retry, setRetry] = useState(0);
  const [form, setForm] = useState({ title: '', description: '', startsAt: defaultSessionStart(), duration: 45, capacity: 6 });

  useEffect(() => {
    if (demo) {
      const all = store.mentorSessions.filter(session => student
        ? session.status === 'OPEN' && new Date(session.startsAt) > new Date()
        : session.mentorId === user.id);
      setSessions(student
        ? all.map(session => ({ ...session, bookedByMe: session.bookings.some(booking => booking.student?.id === user.id) }))
        : all);
      setLoading(false);
      setError('');
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    const request = student
      ? Promise.all([service.getOpenMentorSessions(), service.getBookedMentorSessions()])
        .then(([available, booked]) => {
          const bookedIds = new Set(booked.sessions.map(session => session.id));
          return available.sessions.map(session => ({ ...session, bookedByMe: session.bookedByMe || bookedIds.has(session.id) }));
        })
      : service.getMentorSessions().then(response => response.sessions);
    request.then(records => { if (active) setSessions(records); })
      .catch(requestError => { if (active) setError(errorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [demo, retry, student, store.mentorSessions, user.id]);

  const submit = async event => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        startsAt: new Date(form.startsAt).toISOString(),
        duration: Number(form.duration),
        capacity: Number(form.capacity),
      };
      if (demo) store.addMentorSession(payload);
      else await service.createMentorSession(payload);
      setForm({ title: '', description: '', startsAt: defaultSessionStart(), duration: 45, capacity: 6 });
      toast.success('Mentor session created.');
      if (!demo) setRetry(value => value + 1);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const updateSessionStatus = async (session, status) => {
    setSaving(true);
    setError('');
    try {
      if (demo) store.updateMentorSessionStatus(session.id, status);
      else {
        await service.updateMentorSession(session.id, status);
        setSessions(current => current.map(item => item.id === session.id ? { ...item, status } : item));
      }
      toast.success(status === 'CANCELLED' ? 'Session cancelled.' : 'Session marked complete.');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const book = async (session, cancel = false) => {
    setSaving(true);
    setError('');
    try {
      if (demo) {
        if (cancel) store.cancelSessionBooking(session.id);
        else store.bookMentorSession(session.id);
      } else if (cancel) await service.cancelMentorSessionBooking(session.id);
      else await service.bookMentorSession(session.id);
      if (demo) {
        const refreshed = store.mentorSessions.find(item => item.id === session.id);
        setSessions(current => current.map(item => item.id === session.id
          ? { ...refreshed, bookedByMe: refreshed.bookings.some(booking => booking.student?.id === user.id) }
          : item));
      } else {
        setSessions(current => current.map(item => item.id === session.id
          ? { ...item, bookedByMe: !cancel, bookedCount: Math.max(0, (item.bookedCount || 0) + (cancel ? -1 : 1)) }
          : item));
      }
      toast.success(cancel ? 'Your booking was cancelled.' : 'You are booked for this session.');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const visibleSessions = sessions.slice().sort((left, right) => new Date(left.startsAt) - new Date(right.startsAt));

  return (
    <div className="workspace-studio mentor-studio">
      <section className="studio-banner studio-banner-navy">
        <div className="studio-banner-copy">
          <span className="studio-eyebrow"><CalendarDays size={13}/> {student ? 'MENTORSHIP ACCESS' : 'OFFICE HOURS STUDIO'}</span>
          <h1>{student ? 'Mentor Sessions' : 'Mentorship Sessions'}</h1>
          <p>{student ? 'Reserve practical guidance windows and join live WebRTC rooms with shared session notes.' : 'Schedule office hours, technical clinics, and 1:1 reviews with instant video room links.'}</p>
        </div>
        <div className="studio-banner-pills">
          <span className="studio-banner-pill">{visibleSessions.length} session{visibleSessions.length === 1 ? '' : 's'}</span>
        </div>
      </section>

      {error && <div className="studio-alert-band"><p role="alert">{error}</p><ActionButton variant="secondary" onClick={() => setRetry(value => value + 1)}>Retry</ActionButton></div>}
      {loading && <div className="studio-loading-panel"><p>Loading sessions...</p></div>}

      {!student && (
        <section className="studio-panel studio-panel-navy-accent">
          <div className="studio-panel-head"><div><h2><CalendarDays size={17}/> Create a session</h2><p>Publish a scheduled slot ready for student bookings.</p></div></div>
          <form onSubmit={submit} className="studio-form-stack">
            <div className="grid grid-2">
              <Field label="Session title"><Input required minLength={3} maxLength={120} value={form.title} onChange={event => setForm(current => ({ ...current, title: event.target.value }))} placeholder="e.g. Portfolio feedback clinic"/></Field>
              <Field label="Start time"><Input required type="datetime-local" value={form.startsAt} min={localInputDate(new Date())} onChange={event => setForm(current => ({ ...current, startsAt: event.target.value }))}/></Field>
              <Field label="Description"><textarea className="textarea" required minLength={10} maxLength={2000} value={form.description} onChange={event => setForm(current => ({ ...current, description: event.target.value }))} placeholder="What should students prepare?"/></Field>
              <div className="grid grid-2">
                <Field label="Duration (minutes)"><Input type="number" min="15" max="180" required value={form.duration} onChange={event => setForm(current => ({ ...current, duration: event.target.value }))}/></Field>
                <Field label="Student capacity"><Input type="number" min="1" max="50" required value={form.capacity} onChange={event => setForm(current => ({ ...current, capacity: event.target.value }))}/></Field>
              </div>
            </div>
            <div><ActionButton disabled={saving}>{saving ? 'Creating...' : <><Plus size={14}/> Publish session</>}</ActionButton></div>
          </form>
        </section>
      )}

      {!loading && (
        <section className="discovery-grid">
          {visibleSessions.map(session => {
            const bookedCount = session.bookedCount ?? session.bookings?.length ?? 0;
            const isFull = bookedCount >= session.capacity;
            return (
              <article className="discovery-card" key={session.id}>
                <div className="discovery-card-top">
                  <span className={`badge ${session.status === 'OPEN' ? 'badge-green' : 'badge-amber'}`}>{session.status === 'OPEN' ? 'Open' : session.status}</span>
                  <span className="muted">{bookedCount}/{session.capacity} seats</span>
                </div>
                <h2>{session.title}</h2>
                <p className="discovery-card-desc">{session.description}</p>
                <p><strong>{dateLabel(session.startsAt)}</strong> · {session.duration} minutes</p>
                {student && session.mentor && <p className="muted">Mentor: {session.mentor.name}</p>}
                {!student && session.bookings?.length > 0 && (
                  <div className="studio-queue-row" style={{ margin: '10px 0' }}>
                    <div><strong>Booked students</strong><p className="muted">{session.bookings.map(booking => booking.student.name).join(', ')}</p></div>
                  </div>
                )}
                <div className="discovery-card-foot" style={{ flexWrap: 'wrap' }}>
                  {student && <ActionButton disabled={saving || (!session.bookedByMe && (isFull || session.status !== 'OPEN'))} variant={session.bookedByMe ? 'secondary' : 'primary'} onClick={() => book(session, session.bookedByMe)}>{session.bookedByMe ? 'Cancel booking' : isFull ? 'Session full' : 'Book session'}</ActionButton>}
                  {!student && session.status === 'OPEN' && new Date(session.startsAt) > new Date() && <ActionButton disabled={saving} variant="danger" onClick={() => updateSessionStatus(session, 'CANCELLED')}>Cancel session</ActionButton>}
                  {!student && session.status === 'OPEN' && new Date(session.startsAt) <= new Date() && <ActionButton disabled={saving} variant="secondary" onClick={() => updateSessionStatus(session, 'COMPLETED')}>Mark complete</ActionButton>}
                  {(student ? session.bookedByMe : session.status !== 'CANCELLED') && <Link className="btn btn-secondary meeting-open-link" to={student ? `/meet/sessions/${session.id}` : `/mentor/sessions/${session.id}/meeting`}>Open meeting workspace</Link>}
                </div>
              </article>
            );
          })}
          {!visibleSessions.length && <div className="studio-panel studio-onboarding-card">{student ? 'There are no open mentor sessions right now.' : 'No sessions yet. Create a session above to invite students.'}</div>}
        </section>
      )}
    </div>
  );
}

export function MentorProjects({ student = false }) {
  const store = useStore();
  const user = currentUser(store);
  const demo = isDemo(user);
  const [projects, setProjects] = useState(() => demo ? store.mentorProjects : []);
  const [loading, setLoading] = useState(!demo);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [form, setForm] = useState({ title: '', description: '', skills: '' });

  useEffect(() => {
    if (demo) {
      const records = store.mentorProjects.filter(project => student || project.mentorId === user.id);
      setProjects(student ? records.map(project => ({
        ...project,
        mySubmission: project.submissions.find(submission => submission.studentId === user.id) || null,
      })) : records);
      setLoading(false);
      setError('');
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    const request = student ? service.getOpenMentorProjects() : service.getMentorProjects();
    request.then(response => { if (active) setProjects(response.projects); })
      .catch(requestError => { if (active) setError(errorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [demo, retry, student, store.mentorProjects, user.id]);

  const createProject = async event => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = { title: form.title.trim(), description: form.description.trim(), skills: form.skills.split(',').map(skill => skill.trim()).filter(Boolean) };
      if (demo) store.addMentorProject(payload);
      else await service.createMentorProject(payload);
      setForm({ title: '', description: '', skills: '' });
      toast.success('Project brief published for student ideas.');
      if (!demo) setRetry(value => value + 1);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const toggleProject = async project => {
    setSaving(true);
    setError('');
    const status = project.status === 'OPEN' ? 'CLOSED' : 'OPEN';
    try {
      if (demo) store.updateMentorProjectStatus(project.id, status);
      else {
        await service.updateMentorProject(project.id, status);
        setProjects(current => current.map(item => item.id === project.id ? { ...item, status } : item));
      }
      toast.success(status === 'OPEN' ? 'Project ideas are open again.' : 'Project brief closed to new ideas.');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const submitIdea = async (event, project) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const payload = { title: values.get('title').toString().trim(), summary: values.get('summary').toString().trim(), projectUrl: values.get('projectUrl').toString().trim() };
    setSaving(true);
    setError('');
    try {
      let submission;
      if (demo) {
        if (project.mySubmission) store.resubmitMentorProjectIdea(project.mySubmission.id, payload);
        else store.submitMentorProjectIdea(project.id, payload);
        submission = store.mentorProjects.find(item => item.id === project.id).submissions.find(idea => idea.studentId === user.id);
      } else if (project.mySubmission) {
        ({ submission } = await service.resubmitProjectIdea(project.mySubmission.id, payload));
      } else {
        ({ submission } = await service.submitProjectIdea(project.id, payload));
      }
      setProjects(current => current.map(item => item.id === project.id ? { ...item, mySubmission: submission } : item));
      toast.success('Your project idea has been submitted.');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const reviewIdea = async (event, project, submission) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const payload = { status: values.get('status').toString(), mentorFeedback: values.get('mentorFeedback').toString().trim() };
    setSaving(true);
    setError('');
    try {
      if (demo) store.reviewMentorProjectIdea(submission.id, payload);
      else await service.reviewProjectIdea(submission.id, payload);
      setProjects(current => current.map(item => item.id === project.id ? {
        ...item,
        submissions: item.submissions.map(idea => idea.id === submission.id ? { ...idea, ...payload } : idea),
      } : item));
      toast.success('Your feedback was saved.');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="workspace-studio mentor-studio">
      <section className="studio-banner studio-banner-navy">
        <div className="studio-banner-copy">
          <span className="studio-eyebrow"><BookOpen size={13}/> {student ? 'IDEA INCUBATOR' : 'PROJECT BRIEFS & REVIEW'}</span>
          <h1>{student ? 'Project Ideas' : 'Projects & Student Ideas'}</h1>
          <p>{student ? 'Explore mentor-authored problem statements and submit concrete build proposals.' : 'Publish real-world engineering briefs and deliver actionable critiques on incoming proposals.'}</p>
        </div>
        <div className="studio-banner-pills">
          <span className="studio-banner-pill">{projects.length} brief{projects.length === 1 ? '' : 's'}</span>
        </div>
      </section>

      {error && <div className="studio-alert-band"><p role="alert">{error}</p><ActionButton variant="secondary" onClick={() => setRetry(value => value + 1)}>Retry</ActionButton></div>}
      {loading && <div className="studio-loading-panel"><p>Loading project opportunities...</p></div>}

      <div className={!student ? 'deadline-workbench' : ''}>
        {!student && (
          <section className="studio-panel studio-panel-navy-accent">
            <div className="studio-panel-head"><div><h2><BookOpen size={17}/> Publish a project brief</h2><p>Frame problem boundaries and target technical capabilities.</p></div></div>
            <form onSubmit={createProject} className="studio-form-stack">
              <Field label="Project title"><Input required minLength={3} maxLength={120} value={form.title} onChange={event => setForm(current => ({ ...current, title: event.target.value }))} placeholder="What should students build?"/></Field>
              <Field label="Problem, goals, and context"><textarea className="textarea" required minLength={20} maxLength={4000} value={form.description} onChange={event => setForm(current => ({ ...current, description: event.target.value }))} placeholder="Describe the need, constraints, and what a good outcome looks like."/></Field>
              <Field label="Useful skills (comma separated)"><Input value={form.skills} onChange={event => setForm(current => ({ ...current, skills: event.target.value }))} placeholder="Research, React, data visualization"/></Field>
              <div><ActionButton disabled={saving}>{saving ? 'Publishing...' : <><Plus size={14}/> Publish project</>}</ActionButton></div>
            </form>
          </section>
        )}

        {!loading && (
          <section className="portfolio-rows">
            {projects.map(project => (
              <article className="portfolio-row mentor-project-row" key={project.id}>
                <div className="portfolio-row-main">
                  <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
                    <span className={`badge ${project.status === 'OPEN' ? 'badge-green' : 'badge-amber'}`}>{project.status}</span>
                    {student ? <span className="muted">{project.mentor?.name || 'Mentor-led project'}</span> : <span className="muted">{project.submissions?.length ?? project.submissionCount ?? 0} ideas</span>}
                  </div>
                  <h2>{project.title}</h2>
                  <p className="discovery-card-desc">{project.description}</p>
                  {!!project.skills?.length && <div className="discovery-skills">{project.skills.map(skill => <span className="badge" key={skill}>{skill}</span>)}</div>}
                  {student && project.mySubmission && (
                    <div className="studio-queue-row" style={{ margin: '10px 0' }}>
                      <div><strong>Your idea · {project.mySubmission.status.replaceAll('_', ' ')}</strong>{project.mySubmission.mentorFeedback && <p className="muted">Mentor feedback: {project.mySubmission.mentorFeedback}</p>}</div>
                    </div>
                  )}
                  {student && (!project.mySubmission || project.mySubmission.status === 'NEEDS_REVISION') && project.status === 'OPEN' && (
                    <form onSubmit={event => submitIdea(event, project)} className="studio-form-stack" style={{ marginTop: 12 }}>
                      <Field label="Idea title"><Input name="title" required minLength={3} maxLength={120} defaultValue={project.mySubmission?.title || ''} placeholder="A short name for your idea"/></Field>
                      <Field label="How would you approach it?"><textarea className="textarea" name="summary" required minLength={20} maxLength={3000} defaultValue={project.mySubmission?.summary || ''} placeholder="Explain the problem, your idea, and how you would validate it."/></Field>
                      <Field label="Prototype or portfolio link (optional)"><Input name="projectUrl" type="url" maxLength={1000} defaultValue={project.mySubmission?.projectUrl || ''} placeholder="https://..."/></Field>
                      <ActionButton disabled={saving}>{saving ? 'Submitting...' : project.mySubmission ? 'Resubmit revised idea' : 'Submit your idea'}</ActionButton>
                    </form>
                  )}
                  {!student && (
                    <div className="row between" style={{ marginTop: 12 }}>
                      <span className="muted">{project.submissions?.filter(submission => submission.status === 'PENDING').length || 0} waiting for review</span>
                      <ActionButton variant="secondary" disabled={saving} onClick={() => toggleProject(project)}>{project.status === 'OPEN' ? 'Close submissions' : 'Reopen submissions'}</ActionButton>
                    </div>
                  )}
                  {!student && project.submissions?.map(submission => (
                    <div className="studio-queue-row studio-submission-box" key={submission.id}>
                      <div className="studio-form-stack" style={{ width: '100%' }}>
                        <div className="row between"><strong>{submission.title}</strong><span className="badge">{submission.status.replaceAll('_', ' ')}</span></div>
                        <p className="muted">By {submission.student?.name || submission.student?.id || 'Student'} · {dateLabel(submission.createdAt)}</p>
                        {submission.student?.profile?.skills?.length > 0 && <p className="muted">Skills: {submission.student.profile.skills.map(item => item.skill?.name || item.name).join(' · ')}</p>}
                        <p>{submission.summary}</p>
                        {submission.projectUrl && <a className="accent" href={submission.projectUrl} target="_blank" rel="noreferrer">View prototype</a>}
                        <form onSubmit={event => reviewIdea(event, project, submission)} className="studio-form-stack">
                          <div className="grid grid-2">
                            <Field label="Decision"><select className="select" name="status" defaultValue={submission.status === 'PENDING' ? 'ACCEPTED' : submission.status}><option value="ACCEPTED">Accept</option><option value="NEEDS_REVISION">Request revision</option><option value="DECLINED">Decline</option></select></Field>
                            <Field label="Feedback"><Input name="mentorFeedback" maxLength={2000} defaultValue={submission.mentorFeedback || ''} placeholder="A useful next step for the student"/></Field>
                          </div>
                          <ActionButton disabled={saving}><Check size={14}/> Save review</ActionButton>
                        </form>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            ))}
            {!projects.length && <div className="studio-panel studio-onboarding-card">{student ? 'No open project briefs yet. Check back soon.' : 'No project briefs yet. Publish one on the left and invite students to share ideas.'}</div>}
          </section>
        )}
      </div>
    </div>
  );
}

export function MentorLeaderboard() {
  const store = useStore();
  const user = currentUser(store);
  const demo = isDemo(user);
  const [students, setStudents] = useState(() => demo ? demoLeaderboard(store) : []);
  const [loading, setLoading] = useState(!demo);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('score');

  useEffect(() => {
    if (demo) {
      setStudents(demoLeaderboard(store));
      setLoading(false);
      setError('');
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    service.getMentorLeaderboard()
      .then(response => { if (active) setStudents(response.leaderboard); })
      .catch(requestError => { if (active) setError(errorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [demo, retry, store.users, store.activities, user.id]);

  const visibleStudents = useMemo(() => students
    .filter(student => `${student.name} ${(student.skills || []).join(' ')}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
    .slice()
    .sort((left, right) => sortBy === 'activity'
      ? right.activityMinutes - left.activityMinutes || right.score - left.score
      : right.score - left.score || left.name.localeCompare(right.name)), [search, sortBy, students]);

  return (
    <div className="workspace-studio mentor-studio">
      <section className="studio-banner studio-banner-navy">
        <div className="studio-banner-copy">
          <span className="studio-eyebrow"><BarChart3 size={13}/> BUILDER BENCHMARK</span>
          <h1>Student Leaderboard</h1>
          <p>Compare recent momentum using SkillMesh Builder Score across verified skills, evidence, consistency, GitHub activity, and quizzes.</p>
        </div>
        <div className="discovery-search-bar">
          <div className="discovery-search-field">
            <Search size={14}/>
            <Input id="student-search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by name or skill" aria-label="Search students or skills"/>
          </div>
          <select className="select studio-select-dark" id="student-sort" aria-label="Rank by" value={sortBy} onChange={event => setSortBy(event.target.value)}>
            <option value="score">Rank: Builder Score</option>
            <option value="activity">Rank: Learning activity</option>
          </select>
        </div>
      </section>

      {error && <div className="studio-alert-band"><p role="alert">Could not load student performance: {error}</p><ActionButton variant="secondary" onClick={() => setRetry(value => value + 1)}>Retry</ActionButton></div>}
      {loading && <div className="studio-loading-panel"><p>Loading student performance...</p></div>}

      {!loading && !error && visibleStudents.length > 0 && (
        <>
          <section className="leaderboard-podium">
            {visibleStudents.slice(0, 3).map((student, index) => (
              <article className={`podium-card podium-rank-${index + 1}`} key={student.id}>
                <div className="row between">
                  <span className="badge badge-blue">Rank #{index + 1}</span>
                  <span className="badge badge-green">{student.tier}</span>
                </div>
                <h3>{student.name}</h3>
                <div className="podium-score">{student.score}</div>
                <p className="muted">{Math.round((student.activityMinutes || 0) / 60 * 10) / 10}h recent learning</p>
                <div className="discovery-skills">{(student.skills || []).slice(0, 4).map(skill => <span className="badge" key={skill}>{skill}</span>)}</div>
              </article>
            ))}
          </section>

          <section className="studio-panel">
            <div className="studio-panel-head"><div><h2>Full cohort rankings</h2><p>Sorted dynamically by {sortBy === 'activity' ? 'recent learning minutes' : 'Builder Score'}.</p></div></div>
            <div className="studio-queue-list">
              {visibleStudents.map((student, index) => (
                <div className="studio-queue-row mentor-leaderboard-row" key={student.id}>
                  <div className="row">
                    <span className="badge badge-blue">#{index + 1}</span>
                    <div className="avatar">{student.name.split(' ').map(part => part[0]).slice(0, 2).join('')}</div>
                    <div>
                      <strong>{student.name}</strong>
                      <p className="muted">{(student.skills || []).join(' · ') || 'Add skills to show areas of strength'}</p>
                    </div>
                  </div>
                  <div className="row">
                    <span className="muted">{Math.round((student.activityMinutes || 0) / 60 * 10) / 10}h recent learning</span>
                    <span className="badge badge-green">{student.score} · {student.tier}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {!loading && !error && !visibleStudents.length && <div className="studio-panel studio-onboarding-card">No students match that search.</div>}
    </div>
  );
}

export function StudentMentorSessions() {
  return <MentorSessions student/>;
}

export function StudentProjectIdeas() {
  return <MentorProjects student/>;
}
