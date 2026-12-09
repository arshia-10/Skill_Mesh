import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Routes, Route, Link, NavLink, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Activity, ArrowRight, BarChart3, Bell, BookOpen, Briefcase, CalendarCheck2, CalendarDays, Check, CheckCircle2, ChevronRight, ClipboardList, Clock, Code2, Compass, Download, ExternalLink, Eye, EyeOff, FileText, Flag, FolderKanban, Github, GraduationCap, Layers, LayoutDashboard, LogOut, Menu, MessageSquare, Moon, Network, PanelLeftClose, PanelLeftOpen, Paperclip, Plus, Search, Send, Settings as SettingsIcon, ShieldCheck, SlidersHorizontal, Sun, Terminal, Timer, User, UserCheck, UserPlus, Users, Video, X } from 'lucide-react';
import { ChallengeArenaScene, DeadlineChronosScene, PlannerTrajectoryScene, ProjectArchitectureScene, TeamForgeTopologyScene, useScrollReveal } from './components/WorkspaceScenes';
import { Bar, BarChart, CartesianGrid, ComposedChart, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { useStore, currentUser, scoreFor } from './store/useStore';
import { analyzeFeedback } from './lib/feedbackThemes';
import { createGoalPracticeQuiz, generateGoalPracticePlan, goalProgressBaseline, goalProgressFromTasks, gradeGoalPracticeQuiz } from './lib/goalPlanning';
import { planTasks } from './lib/planner';
import { builderScore } from './lib/builderScore';
import { authUnauthorizedEvent, getApiErrorMessage, service } from "./services/api";
import { MentorDashboard, MentorLeaderboard, MentorProjects, MentorSessions, StudentMentorSessions, StudentProjectIdeas } from './MentorWorkspace';
import ProjectMentor from './ProjectMentor';
import MeetingRoom from './MeetingRoom';
import CodingPractice from './CodingPractice';
import { MentorResumeStudents, StudentResumeWorkspace } from './ResumeWorkspace';

const Icon = ({ name, size = 16 }) => { const C = { LayoutDashboard, User, Flag, Activity, CalendarCheck2, CalendarDays, Compass, Users, ClipboardList, Briefcase, Bell, SettingsIcon, GraduationCap, BookOpen, Network, BarChart3, Code2, ShieldCheck, Search, Menu, Moon, Sun, LogOut, Github, ExternalLink, Plus, ArrowRight, Check, CheckCircle2, ChevronRight, FileText, Clock, FolderKanban, Layers, MessageSquare, Send, SlidersHorizontal, Terminal, Timer, UserCheck, UserPlus, Video }[name] || ArrowRight; return <C size={size} strokeWidth={1.75} />; };
const isDemoEmail = email => typeof email === 'string' && email.endsWith('@skillmesh.demo');
const roleHome = role => (role === 'mentor' ? '/mentor' : role === 'organizer' ? '/organizer' : '/dashboard');
const initials = n => n?.split(' ').map(x => x[0]).join('').slice(0, 2);
function Button({ children, variant = 'primary', className = '', ...p }) { return <button className={`btn btn-${variant} ${className}`.trim()} {...p}>{children}</button>; }
function Card({ children, className = '', ...props }) { return <div className={`card ${className}`} {...props}>{children}</div>; }
function PageHeader({ title, subtitle, action }) { return <div className="page-title"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action && <div className="row">{action}</div>}</div>; }
function Badge({ children, tone = '' }) { return <span className={`badge ${tone ? `badge-${tone}` : ''}`}>{children}</span>; }
function ScoreBadge({ user }) { const s = scoreFor(user); return <Badge tone={s.tier === 'Pro' ? 'purple' : s.tier === 'Contributor' ? 'green' : 'amber'}>{s.total} · {s.tier}</Badge>; }
function StatCard({ label, value, detail, icon }) { return <Card><div className="row between"><span className="stat-label">{label}</span><span className="accent"><Icon name={icon} /></span></div><div className="stat-value">{value}</div><div className="muted">{detail}</div></Card>; }
function Field({ label, children }) { return <div className="field"><label className="label">{label}</label>{children}</div>; }
const FieldInput = p => <input className="input" {...p} />;

const studentNavSections = [
  {
    label: 'Workspace',
    items: [
      ['Dashboard', '/dashboard', 'LayoutDashboard'],
      ['Profile', '/profile', 'User'],
      ['Resumes & match', '/resumes', 'FileText'],
      ['AI Project Mentor', '/project-mentor', 'Compass'],
    ],
  },
  {
    label: 'Execution',
    items: [
      ['Goals', '/goals', 'Flag'],
      ['Activity log', '/activities', 'Activity'],
      ['Deadlines', '/deadlines', 'CalendarDays'],
      ['Action plan', '/planner', 'CalendarCheck2'],
      ['Coding practice', '/coding-practice', 'Code2'],
    ],
  },
  {
    label: 'Collaboration',
    items: [
      ['Challenges', '/challenges', 'Compass'],
      ['Invitations', '/invitations', 'UserPlus'],
      ['Hackathons & teams', '/hackathons', 'Layers'],
      ['Projects', '/projects', 'FolderKanban'],
      ['Mentor sessions', '/mentor-sessions', 'Video'],
      ['Project ideas', '/project-ideas', 'BookOpen'],
      ['Startup lab', '/startups/s1', 'Briefcase'],
    ],
  },
  {
    label: 'Account',
    items: [
      ['Notifications', '/notifications', 'Bell'],
      ['Settings', '/settings', 'SettingsIcon'],
    ],
  },
];

const organizerNavSections = [
  {
    label: 'Command',
    items: [
      ['Overview', '/organizer', 'LayoutDashboard'],
      ['Challenges', '/organizer/challenges', 'Compass'],
      ['Create challenge', '/organizer/challenges/new', 'Plus'],
    ],
  },
  {
    label: 'Teams & matching',
    items: [
      ['Participants', '/organizer/participants', 'Users'],
      ['Team review', '/organizer/teams', 'ClipboardList'],
      ['Adaptive TeamForge', '/organizer/teamforge', 'Network'],
      ['Approved teams', '/organizer/approved', 'ShieldCheck'],
    ],
  },
  {
    label: 'Account',
    items: [
      ['Notifications', '/notifications', 'Bell'],
      ['Settings', '/settings', 'SettingsIcon'],
    ],
  },
];

const mentorNavSections = [
  {
    label: 'Mentorship',
    items: [
      ['Overview', '/mentor', 'LayoutDashboard'],
      ['Student resumes', '/mentor/resumes', 'FileText'],
      ['Sessions', '/mentor/sessions', 'Video'],
      ['Project briefs', '/mentor/projects', 'BookOpen'],
    ],
  },
  {
    label: 'Cohort',
    items: [
      ['Leaderboard', '/mentor/leaderboard', 'BarChart3'],
      ['Projects & startups', '/projects', 'FolderKanban'],
    ],
  },
  {
    label: 'Account',
    items: [
      ['Notifications', '/notifications', 'Bell'],
      ['Settings', '/settings', 'SettingsIcon'],
    ],
  },
];

const studentNav = studentNavSections.flatMap(section => section.items);
const organizerNav = organizerNavSections.flatMap(section => section.items);
const mentorNav = mentorNavSections.flatMap(section => section.items);
const invitationsUpdatedEvent = 'skillmesh:invitations-updated';

function publishPendingInvitationCount(invitations) {
  const pendingCount = invitations.filter(invitation => invitation.status === 'PENDING').length;
  window.dispatchEvent(new CustomEvent(invitationsUpdatedEvent, { detail: { pendingCount } }));
}

function isOrganizerNavActive(destination, pathname) {
  if (destination === '/organizer') return pathname === destination;
  if (destination === '/organizer/challenges') return pathname === destination;
  if (destination === '/organizer/challenges/new') {
    return pathname === destination || /^\/organizer\/challenges\/[^/]+\/edit$/.test(pathname);
  }
  if (destination === '/organizer/participants') {
    return pathname === destination || /^\/organizer\/challenges\/[^/]+\/participants$/.test(pathname);
  }
  if (destination === '/organizer/teams') {
    return pathname === destination || /^\/organizer\/challenges\/[^/]+\/teams$/.test(pathname);
  }
  if (destination === '/organizer/teamforge') {
    return pathname === destination || /^\/organizer\/challenges\/[^/]+\/teamforge$/.test(pathname);
  }
  if (destination === '/organizer/approved') {
    return pathname === destination || /^\/organizer\/challenges\/[^/]+\/approved$/.test(pathname);
  }
  return pathname === destination;
}

function Shell({ children }) {
  const s = useStore(), user = currentUser(s), location = useLocation(), navigate = useNavigate();
  const navSections = user?.role === 'organizer' ? organizerNavSections : user?.role === 'mentor' ? mentorNavSections : studentNavSections;
  const nav = user?.role === 'organizer' ? organizerNav : user?.role === 'mentor' ? mentorNav : studentNav;
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try { return window.localStorage.getItem('skillmesh:sidebar-collapsed') === '1'; } catch { return false; }
  });
  const [remotePendingInvitationCount, setRemotePendingInvitationCount] = useState(null);
  const isDemoStudent = user?.role === 'student' && isDemoEmail(user.email);
  const pageTitle = location.pathname === '/'
    ? 'Home'
    : location.pathname.split('/').filter(Boolean).map(part =>
      part.replace(/(^|-)\w/g, character => character.toUpperCase()).replace(/-/g, ' ')
    ).join(' / ');
  const toggleSidebarCollapse = () => {
    setSidebarCollapsed(prev => {
      const next = !prev;
      try { window.localStorage.setItem('skillmesh:sidebar-collapsed', next ? '1' : '0'); } catch {}
      return next;
    });
  };
  const performLogout = async () => {
    if (user && !isDemoEmail(user.email)) {
      try { await service.logout(); } catch {}
    }
    s.logout();
    navigate('/login', { replace: true });
  };
  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    if (!query) return [];
    const pages = nav
      .filter(([, path], index, entries) => entries.findIndex(([, candidate]) => candidate === path) === index)
      .map(([title, path]) => ({ title, detail: 'Page', path, key: `page-${path}` }));
    const records = [];
    if (user?.role === 'student') {
      records.push(
        ...s.goals.filter(goal => goal.userId === user.id)
          .map(goal => ({ title: goal.title, detail: 'Goal', path: '/goals', key: `goal-${goal.id}` })),
        ...s.deadlines.filter(deadline => deadline.userId === user.id)
          .map(deadline => ({ title: deadline.title, detail: 'Deadline', path: '/deadlines', key: `deadline-${deadline.id}` })),
        ...s.challenges.map(challenge => ({
          title: challenge.title,
          detail: challenge.description,
          path: `/challenges/${challenge.id}`,
          key: `challenge-${challenge.id}`,
        })),
        ...s.projects.filter(project => project.members?.includes(user.id))
          .map(project => ({ title: project.name, detail: 'Project', path: `/projects/${project.id}`, key: `project-${project.id}` })),
        ...user.skills.map(skill => ({ title: skill.name, detail: 'Profile skill', path: '/profile', key: `skill-${skill.name}` })),
      );
    } else if (user?.role === 'mentor') {
      records.push(...s.projects.map(project => ({
        title: project.name,
        detail: 'Project',
        path: `/projects/${project.id}`,
        key: `project-${project.id}`,
      })));
    }
    return [...records, ...pages]
      .filter(result => `${result.title} ${result.detail}`.toLocaleLowerCase().includes(query))
      .slice(0, 8);
  }, [nav, searchQuery, s.challenges, s.deadlines, s.goals, s.projects, user]);
  const unreadNotificationCount = s.notifications.filter(notification =>
    notification.userId === user?.id && !notification.read
  ).length;
  const pendingInvitationCount = isDemoStudent
    ? s.invitations.filter(invitation => invitation.receiverId === user.id && invitation.status === 'Pending').length
    : remotePendingInvitationCount || 0;
  const showNotificationBadge = s.preferences?.showNotificationBadge !== false;
  const pathRoot = location.pathname.split('/').filter(Boolean)[0] || 'home';
  const workspaceName = ({ students: 'profile', profile: 'profile', coding: 'coding', challenges: 'discovery', organizer: 'organizer', mentor: 'mentor', startups: 'venture', projects: 'project', 'project-mentor': 'project', resumes: 'career', dashboard: 'dashboard', goals: 'planning', deadlines: 'planning', planner: 'planning', activities: 'performance', invitations: 'collaboration', hackathons: 'collaboration', 'mentor-sessions': 'collaboration', 'project-ideas': 'collaboration' })[pathRoot] || pathRoot;
  useEffect(() => {
    if (user?.role !== 'student' || isDemoStudent) {
      setRemotePendingInvitationCount(null);
      return undefined;
    }

    let active = true;
    let requestVersion = 0;
    const refreshPendingInvitations = async () => {
      const version = ++requestVersion;
      try {
        const response = await service.getInvitations();
        if (active && version === requestVersion) {
          setRemotePendingInvitationCount(
            response.received.filter(invitation => invitation.status === 'PENDING').length
          );
        }
      } catch (requestError) {
        if (active && version === requestVersion) {
          console.error(
            'Pending invitation count refresh failed:',
            requestError.response?.data?.error?.message || requestError.message
          );
        }
      }
    };

    refreshPendingInvitations();
    const timer = window.setInterval(refreshPendingInvitations, 30_000);
    const handleInvitationUpdate = event => {
      if (Number.isInteger(event.detail?.pendingCount)) {
        requestVersion += 1;
        setRemotePendingInvitationCount(event.detail.pendingCount);
      } else {
        refreshPendingInvitations();
      }
    };
    window.addEventListener('focus', refreshPendingInvitations);
    window.addEventListener(invitationsUpdatedEvent, handleInvitationUpdate);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshPendingInvitations);
      window.removeEventListener(invitationsUpdatedEvent, handleInvitationUpdate);
    };
  }, [user?.id, user?.role, isDemoStudent]);
  useEffect(() => { document.documentElement.classList.toggle('dark', s.theme === 'dark'); }, [s.theme]);
  useEffect(() => { setMobileNavOpen(false); }, [location.pathname]);
  if (!user) return <Navigate to="/login" replace />;
  return (
    <div className="app">
      <div className={`shell ${mobileNavOpen ? 'shell-nav-open' : ''} ${sidebarCollapsed ? 'shell-collapsed' : ''}`}>
        {mobileNavOpen && <button type="button" className="shell-backdrop" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
        <aside className="sidebar" aria-label="Primary navigation">
          <div className="sidebar-head">
            <Link className="brand" to={roleHome(user.role)}>
              <span className="brand-mark">S</span>
              <span className="brand-wordmark">
                <strong>SkillMesh</strong>
                <small>{user.role}</small>
              </span>
            </Link>
            <button type="button" className="sidebar-collapse-btn" aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={toggleSidebarCollapse}>
              {sidebarCollapsed ? <PanelLeftOpen size={16}/> : <PanelLeftClose size={16}/>}
            </button>
            <button type="button" className="sidebar-close" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)}><X size={16} /></button>
          </div>
          <nav className="sidebar-nav">
            {navSections.map(section => (
              <div className="nav-group" key={section.label}>
                <div className="nav-label">{section.label}</div>
                {section.items.map(([label, to, icon]) => (
                  <NavLink
                    key={`${section.label}-${to}`}
                    end
                    title={sidebarCollapsed ? label : undefined}
                    className={({ isActive }) => `nav-link ${(user.role === 'organizer' ? isOrganizerNavActive(to, location.pathname) : isActive) ? 'active' : ''}`}
                    to={to}
                  >
                    <Icon name={icon} size={16}/>
                    <span className="nav-text">{label}</span>
                    {label === 'Invitations' && pendingInvitationCount > 0 && <span className="nav-count">{pendingInvitationCount}</span>}
                    {label === 'Notifications' && showNotificationBadge && unreadNotificationCount > 0 && <span className="nav-count">{unreadNotificationCount}</span>}
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>
          <div className="sidebar-foot">
            <div className="sidebar-user">
              <div className="avatar sidebar-avatar">{initials(user.name)}</div>
              <div className="sidebar-user-meta">
                <strong>{user.name}</strong>
                <span>{user.email}</span>
              </div>
            </div>
            <button type="button" className="nav-link sidebar-logout" title={sidebarCollapsed ? 'Log out' : undefined} onClick={performLogout}>
              <Icon name="LogOut" size={16}/>
              <span className="nav-text">Log out</span>
            </button>
          </div>
        </aside>
        <main className={`main main-${workspaceName}`}>
          <header className="topbar">
            <div className="row topbar-left">
              <button type="button" className="topbar-menu-btn" aria-label="Toggle navigation" onClick={() => setMobileNavOpen(open => !open)}><Menu size={18}/></button>
              <span className="topbar-breadcrumb">{pageTitle}</span>
            </div>
            <div className="row topbar-right">
              <div className="topbar-search-wrap">
                <div className="topbar-search">
                  <Search size={14}/>
                  <input aria-label="Search" placeholder="Jump to page or item" value={searchQuery} onChange={event => setSearchQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Escape') setSearchQuery(''); if (event.key === 'Enter' && searchResults[0]) { navigate(searchResults[0].path); setSearchQuery(''); } }} />
                  {searchQuery && <button type="button" className="topbar-search-clear" aria-label="Clear search" onClick={() => setSearchQuery('')}><X size={12}/></button>}
                </div>
                {searchQuery.trim() && (
                  <div role="listbox" aria-label="Search results" className="topbar-search-results">
                    {searchResults.length ? searchResults.map(result => (
                      <button type="button" role="option" aria-selected="false" key={result.key} className="topbar-search-item" onClick={() => { navigate(result.path); setSearchQuery(''); }}>
                        <span className="topbar-search-item-title">{result.title}</span>
                        <span className="muted topbar-search-item-detail">{result.detail}</span>
                      </button>
                    )) : <p className="muted topbar-search-empty">No matching pages or saved items.</p>}
                  </div>
                )}
              </div>
              <button className="btn btn-secondary topbar-theme-btn" aria-label="Toggle theme" onClick={s.toggleTheme}>{s.theme === 'light' ? <Moon size={15}/> : <Sun size={15}/>}</button>
              <Link to="/notifications" className="nav-link topbar-notif" aria-label={`Notifications${showNotificationBadge && unreadNotificationCount ? `, ${unreadNotificationCount} unread` : ''}`}>
                <Bell size={17}/>
                {showNotificationBadge && unreadNotificationCount > 0 && <span className="topbar-notif-dot">{unreadNotificationCount}</span>}
              </Link>
              <div className="row topbar-user">
                <div className="avatar">{initials(user.name)}</div>
                <span className="topbar-user-name">{user.name.split(' ')[0]}</span>
              </div>
            </div>
          </header>
          <div className={`content content-${workspaceName}`}>{children}</div>
        </main>
      </div>
    </div>
  );
}

function Landing() {
  const [activeStory, setActiveStory] = useState(0);
  useEffect(() => {
    const nodes = [...document.querySelectorAll('.landing-reveal')];
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { nodes.forEach(node => node.classList.add('is-visible')); return; }
    const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('is-visible'); revealObserver.unobserve(entry.target); } }), { threshold: .1 });
    const storyObserver = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) setActiveStory(Number(entry.target.dataset.story)); }), { rootMargin: '-35% 0px -42% 0px' });
    nodes.forEach(node => revealObserver.observe(node));
    document.querySelectorAll('[data-story]').forEach(node => storyObserver.observe(node));
    return () => { revealObserver.disconnect(); storyObserver.disconnect(); };
  }, []);
  return <main className="landing-page">
    <header className="landing-nav"><Link className="brand" to="/"><span className="brand-mark">S</span><span>SkillMesh</span></Link><span className="landing-nav-note">THE STUDENT BUILDING PLATFORM</span><nav><a href="#platform">Platform</a><a href="#how-it-works">How it works</a><Link to="/login">Sign in</Link><Link className="landing-nav-cta" to="/register">Create account <ArrowRight size={14}/></Link></nav></header>
    <section className="landing-hero">
      <div className="landing-hero-copy"><div className="landing-kicker"><span/> A connected path from intent to impact</div><h1>Make your work <em>add up.</em></h1><p>SkillMesh connects the skills you practice, the people you meet, and the projects you bring to life.</p><div className="landing-actions"><Link className="btn btn-light" to="/register">Start building <ArrowRight size={15}/></Link><Link className="landing-text-link" to="/login">Enter your workspace <ChevronRight size={14}/></Link></div><div className="landing-proof"><span className="proof-mark"><Check size={13}/></span><span>Every recommendation connects to real work and evidence.</span></div></div>
      <div className="landing-visual"><EcosystemScene activeStory={activeStory} hero/><div className="landing-visual-caption"><span>01 / 03</span><span className="caption-rule"/><span>THE SKILLMESH ECOSYSTEM</span></div></div>
      <div className="landing-hero-foot"><span>LEARNING</span><span className="foot-line"/><span>COLLABORATION</span><span className="foot-line"/><span>REAL-WORLD WORK</span></div>
    </section>
    <section className="landing-story" id="platform"><div className="landing-story-copy"><div className="story-intro landing-reveal"><span className="section-kicker">A SYSTEM FOR YOUR MOMENTUM</span><h2>One connected view of what you can do next.</h2><p>Progress rarely happens in a straight line. SkillMesh makes the connections between learning, collaboration, and shipping visible.</p></div>
      <article className="story-chapter landing-reveal" data-story="0"><span className="story-number">01 <i>—</i> PRACTICE</span><h3>Turn intention into a rhythm.</h3><p>Shape goals into weekly actions, keep deadlines in view, and see effort become a durable record of growth.</p><Link to="/register">Plan your next steps <ArrowRight size={13}/></Link></article>
      <article className="story-chapter landing-reveal" data-story="1"><span className="story-number">02 <i>—</i> PEOPLE</span><h3>Find the right people for the work.</h3><p>Join challenges and form teams around complementary strengths, shared availability, and clear roles.</p><Link to="/register">Build with others <ArrowRight size={13}/></Link></article>
      <article className="story-chapter landing-reveal" data-story="2"><span className="story-number">03 <i>—</i> EVIDENCE</span><h3>Carry projects through to proof.</h3><p>Bring ideas into projects, learn from mentors, and make your decisions and outcomes visible.</p><Link to="/register">Make work matter <ArrowRight size={13}/></Link></article></div>
      <div className="landing-story-stage"><div className="story-stage-frame"><EcosystemScene activeStory={activeStory}/><div className="stage-legend"><span><i className="legend-dot legend-active"/> Current focus</span><span><i className="legend-dot"/> Connected work</span></div></div><div className="stage-index">SKILLMESH / FIELD NOTES / 2026</div></div></section>
    <section className="landing-proof-section landing-reveal" id="how-it-works"><div className="proof-section-head"><span className="section-kicker">A PRACTICAL LOOP</span><h2>Build a record that moves with you.</h2></div><div className="proof-sequence"><div><span>01</span><b>Choose a direction</b><p>Set goals that give your attention a place to go.</p></div><div><span>02</span><b>Make and collaborate</b><p>Practice, join challenges, and ship work together.</p></div><div><span>03</span><b>Show what changed</b><p>Carry evidence forward into the next opportunity.</p></div></div><Link className="proof-cta" to="/register">Build your path <ArrowRight size={14}/></Link></section>
    <footer className="landing-footer"><Link className="brand" to="/"><span className="brand-mark">S</span><span>SkillMesh</span></Link><span>Make progress visible. Keep the next step human.</span><Link to="/login">Sign in <ArrowRight size={13}/></Link></footer>
  </main>;
}

function EcosystemScene({ activeStory = 0, hero = false }) {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = sceneRef.current;
    const context = canvas?.getContext('2d', { alpha: true });
    if (!canvas || !host || !context) return undefined;
    const nodes = [
      { name:'SkillMesh', detail:'YOUR BUILDING SYSTEM', x:0, y:0, z:0, core:true },
      { name:'Practice', detail:'GOALS · CODING', x:-206, y:-105, z:-66, stage:0 },
      { name:'Learning', detail:'ACTIVITY · PLANNER', x:-55, y:-202, z:92, stage:0 },
      { name:'Challenges', detail:'IDEAS · OPPORTUNITY', x:174, y:-148, z:-70, stage:1 },
      { name:'Teams', detail:'PEOPLE · SKILLS', x:220, y:38, z:72, stage:1 },
      { name:'Projects', detail:'BUILD · SHIP', x:87, y:172, z:-114, stage:2 },
      { name:'Evidence', detail:'PROFILE · RESUME', x:-108, y:162, z:86, stage:2 },
      { name:'Mentors', detail:'FEEDBACK · GUIDANCE', x:-226, y:23, z:128, stage:2 },
    ];
    const edges = [[0,1],[0,2],[0,3],[0,4],[0,5],[0,6],[0,7],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,1],[1,6],[2,7],[3,5]];
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = { x:0, y:0, tx:0, ty:0 };
    let width=0, height=0, dpr=1, frame=0, scrollY=0;
    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = rect.width; height = rect.height; dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      canvas.width = Math.max(1, Math.round(width*dpr)); canvas.height = Math.max(1, Math.round(height*dpr));
      context.setTransform(dpr,0,0,dpr,0,0); draw();
    };
    const project = node => {
      const angleY = pointer.y * .2 + (reduced.matches ? 0 : Math.sin(scrollY * .00022) * .045);
      const angleX = -pointer.x * .12 + (reduced.matches ? 0 : Math.sin(scrollY * .00017) * .025);
      const cy=Math.cos(angleY), sy=Math.sin(angleY), cx=Math.cos(angleX), sx=Math.sin(angleX);
      const rx=node.x*cy-node.z*sy, rz=node.x*sy+node.z*cy;
      const ry=node.y*cx-rz*sx, depth=node.y*sx+rz*cx;
      const perspective=620/(620+depth);
      const scale=Math.min(width,height)*.39/260;
      return { x:width*.5+rx*scale*perspective, y:height*.49+ry*scale*perspective, z:depth, perspective, scale };
    };
    function draw() {
      if (!width || !height) return;
      context.clearRect(0,0,width,height);
      const points=nodes.map(project);
      const cx=width*.5, cy=height*.49;
      // Faint latitude lines give the topology a legible spatial frame.
      context.save(); context.translate(cx,cy); context.rotate(-.12+pointer.y*.05); context.scale(1,.34);
      [115,175,235].forEach((radius,index)=>{context.beginPath();context.arc(0,0,radius*Math.min(width,height)/530,0,Math.PI*2);context.strokeStyle=`rgba(151,180,205,${.16-index*.035})`;context.lineWidth=1;context.stroke();}); context.restore();
      edges.forEach(([from,to],index)=>{
        const a=points[from], b=points[to], stage=nodes[to].stage ?? nodes[from].stage ?? 0;
        const emphasized=stage===activeStory || from===0;
        context.beginPath(); context.moveTo(a.x,a.y); context.lineTo(b.x,b.y);
        context.strokeStyle=hero?(emphasized?'rgba(148,184,212,.56)':'rgba(117,148,175,.22)'):(emphasized?'rgba(49,93,134,.5)':'rgba(70,103,133,.22)');
        context.lineWidth=emphasized?1.15:.7; context.setLineDash(index>6?[3,5]:[]); context.stroke(); context.setLineDash([]);
      });
      nodes.map((node,index)=>({node,index,point:points[index]})).sort((a,b)=>a.point.z-b.point.z).forEach(({node,index,point})=>{
        const focus=node.core || node.stage===activeStory;
        const radius=(node.core?27:node.stage===activeStory?17:13)*point.perspective;
        context.beginPath(); context.arc(point.x,point.y,radius+5,0,Math.PI*2); context.strokeStyle=focus?'rgba(141,183,215,.32)':'rgba(142,164,185,.12)'; context.lineWidth=1; context.stroke();
        context.beginPath(); context.arc(point.x,point.y,radius,0,Math.PI*2); context.fillStyle=node.core?'#e7f0f7':focus?'#416a8c':'#233f5c'; context.fill();
        context.strokeStyle=node.core?'#fff':focus?'#bad0e1':'#69829a'; context.lineWidth=1; context.stroke();
        if(node.core){
          context.textAlign='center'; context.textBaseline='middle'; context.font='600 10px Inter,system-ui,sans-serif'; context.fillStyle='#10294b'; context.fillText('S',point.x,point.y);
        } else {
          context.beginPath(); context.arc(point.x,point.y,2.2*point.perspective,0,Math.PI*2); context.fillStyle='#eaf1f6'; context.fill();
        }
        if(!node.core){
          const labelY=point.y+radius+12;
          context.font='600 9px Inter,system-ui,sans-serif'; context.fillStyle=hero?(focus?'#f3f7fa':'#c1cfda'):(focus?'#183b5b':'#627c94'); context.fillText(node.name.toUpperCase(),point.x,labelY);
          context.font='500 6px Inter,system-ui,sans-serif'; context.fillStyle=hero?'rgba(190,207,221,.72)':'rgba(75,105,133,.82)'; context.fillText(node.detail,point.x,labelY+12);
        }
      });
      context.beginPath(); context.arc(cx,cy,2,0,Math.PI*2); context.fillStyle='rgba(255,255,255,.85)'; context.fill();
    }
    const animate = () => {
      pointer.x += (pointer.tx-pointer.x)*.08; pointer.y += (pointer.ty-pointer.y)*.08;
      draw();
      if(!reduced.matches && (Math.abs(pointer.tx-pointer.x)>.001 || Math.abs(pointer.ty-pointer.y)>.001)) frame=requestAnimationFrame(animate);
      else frame=0;
    };
    const move = event => {
      if(reduced.matches) return;
      const rect=host.getBoundingClientRect(); pointer.tx=((event.clientX-rect.left)/rect.width-.5)*2; pointer.ty=((event.clientY-rect.top)/rect.height-.5)*2;
      if(!frame) frame=requestAnimationFrame(animate);
    };
    const leave = () => { pointer.tx=0; pointer.ty=0; if(!frame) frame=requestAnimationFrame(animate); };
    const scroll = () => { scrollY=window.scrollY; draw(); };
    const observer = new ResizeObserver(resize); observer.observe(host);
    host.addEventListener('pointermove',move); host.addEventListener('pointerleave',leave); window.addEventListener('scroll',scroll,{passive:true});
    resize();
    return () => { observer.disconnect(); host.removeEventListener('pointermove',move); host.removeEventListener('pointerleave',leave); window.removeEventListener('scroll',scroll); if(frame) cancelAnimationFrame(frame); };
  }, [activeStory]);
  return <div className={`ecosystem-scene ${hero?'ecosystem-scene-hero':''}`} ref={sceneRef} aria-label="Interactive map connecting learning, teams, projects, evidence and mentors" role="img"><canvas ref={canvasRef}/><div className="scene-axis scene-axis-one"/><div className="scene-axis scene-axis-two"/>{hero&&<div className="scene-coordinate">SM / 01 <span>CONNECTED BY EVIDENCE</span></div>}</div>;
}

function Auth({ register = false }) {
  const s = useStore();
  const activeUser = currentUser(s);
  const setAuthenticatedUser = useStore(state => state.setAuthenticatedUser);
  const nav = useNavigate();
  const googleButtonRef = useRef(null);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
  const hasRealGoogleClient = Boolean(googleClientId && !googleClientId.includes('your-google-oauth-web-client-id'));
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', role: 'student' });
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [previewRole, setPreviewRole] = useState('student');

  useEffect(() => {
    if (!hasRealGoogleClient) return undefined;
    let active = true;
    const renderGoogleButton = () => {
      if (!active || !window.google?.accounts?.id || !googleButtonRef.current) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async response => {
          if (!response.credential) {
            setAuthError('Google did not return a sign-in credential. Please try again.');
            return;
          }
          setGoogleLoading(true);
          setAuthError('');
          try {
            const result = await service.googleLogin(response.credential);
            if (!result?.user?.id) {
              throw new Error('Authentication server did not return a user profile.');
            }
            setAuthenticatedUser(result.user);
            toast.success(result.message || 'Signed in with Google.');
            nav(roleHome(result.user.role), { replace: true });
          } catch (error) {
            setAuthError(getApiErrorMessage(error, 'Google sign-in failed. Please try again.'));
          } finally {
            setGoogleLoading(false);
          }
        },
      });
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        shape: 'rectangular',
        text: register ? 'signup_with' : 'signin_with',
        width: Math.max(280, Math.floor(googleButtonRef.current.getBoundingClientRect().width)),
        logo_alignment: 'left',
      });
    };
    const existingScript = document.querySelector('script[data-skillmesh-google]');
    if (window.google?.accounts?.id) {
      renderGoogleButton();
    } else if (existingScript) {
      existingScript.addEventListener('load', renderGoogleButton);
    } else {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.dataset.skillmeshGoogle = 'true';
      script.addEventListener('load', renderGoogleButton);
      script.addEventListener('error', () => setAuthError('Google sign-in could not load. Check your connection or use email instead.'));
      document.head.appendChild(script);
    }
    return () => {
      active = false;
      existingScript?.removeEventListener('load', renderGoogleButton);
    };
  }, [googleClientId, hasRealGoogleClient, nav, register, setAuthenticatedUser]);

  if (activeUser?.id) {
    return <Navigate replace to={roleHome(activeUser.role)} />;
  }

  const finishSignIn = (response) => {
    if (!response?.user?.id) {
      throw new Error('Unexpected authentication response from the server.');
    }
    setAuthenticatedUser(response.user);
    toast.success(response.message || 'Welcome back.');
    nav(roleHome(response.user.role), { replace: true });
  };

  const submit = async event => {
    event.preventDefault();
    setAuthError('');
    const trimmedEmail = form.email.trim().toLowerCase();
    const trimmedName = form.name.trim();
    if (!trimmedEmail || !form.password) {
      setAuthError('Enter your email address and password.');
      return;
    }
    if (register && !trimmedName) {
      setAuthError('Enter your full name to create an account.');
      return;
    }
    if (register && form.password !== form.confirmPassword) {
      setAuthError('Your passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const response = register
        ? await service.register({ name: trimmedName, email: trimmedEmail, password: form.password, role: form.role })
        : await service.login({ email: trimmedEmail, password: form.password });
      finishSignIn(response);
    } catch (error) {
      setAuthError(getApiErrorMessage(error, 'Unable to sign in right now. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const roleNotes = {
    student: ['Goals & deadlines workbench', 'Verified skills, ATS resumes & Java compiler', 'TeamForge matching & live hackathon chat'],
    organizer: ['Challenge authoring & readiness pools', 'Constraint-checked TeamForge topology solver', 'Participant roster & explicit squad approval'],
    mentor: ['1:1 WebRTC rooms with shared session notes', 'Cohort Builder Score leaderboard', 'Student resume & project idea critique queue'],
  };

  return (
    <div className="login-wrap auth-wrap">
      <div className="auth-layout">
        <section className="auth-story">
          <div className="auth-story-inner">
            <div className="auth-story-top">
              <Link className="brand auth-brand" to="/"><span className="brand-mark">S</span><span>SkillMesh</span></Link>
              <span className="auth-stage-badge">{register ? 'ONBOARDING' : 'WORKSPACE GATEWAY'}</span>
            </div>
            <div className="auth-story-copy">
              <span className="auth-eyebrow">LEARN · BUILD · VERIFY · SHIP</span>
              <h1>{register ? 'Build a learning habit that turns into shipped proof.' : 'Your next build, team, and benchmark starts here.'}</h1>
              <p>Unified goals, verified ATS resumes, live TeamForge squads, and coding sprints in one disciplined engineering environment.</p>
              <div className="auth-role-switcher" role="tablist" aria-label="Workspace roles">
                {[['student', 'Student'], ['organizer', 'Organizer'], ['mentor', 'Mentor']].map(([key, label]) => (
                  <button key={key} type="button" role="tab" aria-selected={previewRole === key} className={previewRole === key ? 'active' : ''} onClick={() => setPreviewRole(key)}>{label}</button>
                ))}
              </div>
              <div className="auth-story-points">
                {roleNotes[previewRole].map(note => (
                  <span key={note}><Check size={15}/> {note}</span>
                ))}
              </div>
            </div>
            <div className="auth-story-telemetry">
              <div className="auth-telemetry-item"><strong>Session security</strong><span>HttpOnly JWT · Cookie Sync</span></div>
              <div className="auth-telemetry-item"><strong>Platform stack</strong><span>PostgreSQL · WebRTC · Java 25</span></div>
            </div>
          </div>
        </section>
        <div className="auth-form-stage">
          <div className="login-card auth-card">
            <Link className="brand auth-mobile-brand" to="/"><span className="brand-mark">S</span><span>SkillMesh</span></Link>
            <span className="auth-eyebrow auth-eyebrow-dark">{register ? 'CREATE ACCOUNT' : 'WELCOME BACK'}</span>
            <h2 className="auth-heading">{register ? 'Create your SkillMesh account' : 'Sign in to SkillMesh'}</h2>
            <p className="auth-description">{register ? 'Set up your profile and enter your role workspace.' : 'Pick up right where your active track left off.'}</p>
            {hasRealGoogleClient && <div className="auth-google-button" ref={googleButtonRef} aria-label={register ? 'Sign up with Google' : 'Sign in with Google'}/>}
            {googleLoading && <p className="muted" role="status">Signing in with Google...</p>}
            {hasRealGoogleClient && <div className="auth-divider"><span>or continue with email</span></div>}
            <form onSubmit={submit} className="auth-form">
              {register && <Field label="Full name"><FieldInput className="input auth-input" aria-label="Full name" required autoComplete="name" maxLength={120} value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} placeholder="Your name"/></Field>}
              <Field label="Email address"><FieldInput className="input auth-input" aria-label="Email address" required type="email" autoComplete="email" value={form.email} onChange={event => setForm(current => ({ ...current, email: event.target.value }))} placeholder="you@example.com"/></Field>
              <Field label="Password"><div className="auth-password-wrap"><FieldInput className="input auth-input" aria-label="Password" required minLength={6} autoComplete={register ? 'new-password' : 'current-password'} type={showPassword ? 'text' : 'password'} value={form.password} onChange={event => setForm(current => ({ ...current, password: event.target.value }))} placeholder={register ? 'At least 6 characters' : 'Enter your password'}/><button className="auth-password-toggle" type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></Field>
              {register && <>
                <Field label="Confirm password"><div className="auth-password-wrap"><FieldInput className="input auth-input" aria-label="Confirm password" required minLength={6} autoComplete="new-password" type={showConfirmPassword ? 'text' : 'password'} value={form.confirmPassword} onChange={event => setForm(current => ({ ...current, confirmPassword: event.target.value }))} placeholder="Enter your password again"/><button className="auth-password-toggle" type="button" aria-label={showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'} onClick={() => setShowConfirmPassword(value => !value)}>{showConfirmPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></Field>
                <Field label="I am joining as"><select className="select auth-input" aria-label="I am joining as" value={form.role} onChange={event => setForm(current => ({ ...current, role: event.target.value }))}><option value="student">Student</option><option value="organizer">Organizer</option><option value="mentor">Mentor</option></select></Field>
              </>}
              {authError && <p className="auth-error" role="alert">{authError}</p>}
              <Button type="submit" disabled={loading || googleLoading} className="auth-submit">{loading ? 'Please wait...' : register ? 'Create account' : 'Sign in'}</Button>
            </form>
            {!register && <div className="auth-demo"><span className="auth-divider"><span>Instant sandbox access</span></span><p>Explore a populated workspace before signing up.</p><div className="auth-demo-grid"><Button type="button" variant="secondary" onClick={() => { s.login('aisha'); nav('/dashboard'); }}>Student demo</Button><Button type="button" variant="secondary" onClick={() => { s.login('organizer'); nav('/organizer'); }}>Organizer</Button><Button type="button" variant="secondary" onClick={() => { s.login('mentor'); nav('/mentor'); }}>Mentor</Button></div></div>}
            <p className="auth-switch">{register ? 'Already have an account?' : 'New to SkillMesh?'} <Link className="accent" to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link></p>
            <p className="auth-security"><ShieldCheck size={14}/> Protected with JWT session verification</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function GoogleMark() {
  return <svg aria-hidden="true" viewBox="0 0 48 48" width="19" height="19"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" transform="translate(0 4)"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.73 7.18l7.65 5.94c4.46-4.12 7.12-10.2 7.12-17.59Z" transform="translate(0 0)"/><path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.9 23.9 0 0 0 0 21.56l7.98-6.19Z" transform="translate(0 4)"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.86l-7.65-5.94c-2.13 1.43-4.87 2.27-8.25 2.27-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" transform="translate(0 -4)"/></svg>;
}
function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function parseLocalDate(value) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  }
  return new Date(value);
}

function Dashboard() {
  const s = useStore();
  const u = currentUser(s);
  const [showProgressForm, setShowProgressForm] = useState(false);
  const [activityType, setActivityType] = useState('practice');
  const [activityMinutes, setActivityMinutes] = useState(30);
  const [activityNotes, setActivityNotes] = useState('');
  const [activityError, setActivityError] = useState('');
  const [savingActivity, setSavingActivity] = useState(false);
  const [reloadRemoteData, setReloadRemoteData] = useState(0);
  const [remoteData, setRemoteData] = useState({
    tasks: [],
    joinedChallenges: [],
    pendingInvitations: 0,
    planLoaded: false,
    challengesLoaded: false,
    invitationsLoaded: false,
    planError: '',
    challengesError: '',
    invitationsError: '',
    planLoading: true,
    challengesLoading: true,
    invitationsLoading: true,
  });

  useEffect(() => {
    if (u.role !== 'student' || u.email?.endsWith('@skillmesh.demo')) {
      setRemoteData(data => ({
        ...data,
        tasks: [],
        joinedChallenges: [],
        pendingInvitations: 0,
        planLoaded: false,
        challengesLoaded: false,
        invitationsLoaded: false,
        planError: '',
        challengesError: '',
        invitationsError: '',
        planLoading: false,
        challengesLoading: false,
        invitationsLoading: false,
      }));
      return undefined;
    }

    let active = true;
    setRemoteData(data => ({
      ...data,
      planError: '',
      challengesError: '',
      invitationsError: '',
      planLoading: true,
      challengesLoading: true,
      invitationsLoading: true,
    }));

    Promise.allSettled([
      service.getPracticePlan(),
      service.getPublishedChallenges(),
      service.getInvitations(),
    ]).then(([planResult, challengesResult, invitationsResult]) => {
      if (!active) return;
      setRemoteData(data => ({
        ...data,
        tasks: planResult.status === 'fulfilled' ? planResult.value.tasks : [],
        planLoaded: planResult.status === 'fulfilled',
        planError: planResult.status === 'rejected'
          ? planResult.reason.response?.data?.error?.message || 'Could not load your practice plan.'
          : '',
        planLoading: false,
        joinedChallenges: challengesResult.status === 'fulfilled'
          ? challengesResult.value.challenges.filter(challenge => challenge.joined)
          : [],
        challengesLoaded: challengesResult.status === 'fulfilled',
        challengesError: challengesResult.status === 'rejected'
          ? challengesResult.reason.response?.data?.error?.message || 'Could not load your hackathons.'
          : '',
        challengesLoading: false,
        pendingInvitations: invitationsResult.status === 'fulfilled'
          ? invitationsResult.value.received.filter(invitation => invitation.status === 'PENDING').length
          : 0,
        invitationsLoaded: invitationsResult.status === 'fulfilled',
        invitationsError: invitationsResult.status === 'rejected'
          ? invitationsResult.reason.response?.data?.error?.message || 'Could not load your invitations.'
          : '',
        invitationsLoading: false,
      }));
    });

    return () => {
      active = false;
    };
  }, [u.id, u.role, reloadRemoteData]);

  const goals = s.goals.filter(goal => goal.userId === u.id);
  const activeGoals = goals.filter(goal =>
    !['completed', 'complete', 'done'].includes(String(goal.status || '').toLowerCase())
    && Number(goal.progress || 0) < 100
  );
  const activities = s.activities
    .filter(activity => activity.userId === u.id)
    .sort((left, right) => parseLocalDate(right.date).getTime() - parseLocalDate(left.date).getTime());
  const recentActivityCutoff = new Date();
  recentActivityCutoff.setHours(0, 0, 0, 0);
  recentActivityCutoff.setDate(recentActivityCutoff.getDate() - 29);
  const recentActivityDays = new Set(activities
    .filter(activity => activity.type !== 'Platform login')
    .filter(activity => parseLocalDate(activity.date) >= recentActivityCutoff)
    .map(activity => localDateKey(parseLocalDate(activity.date)))).size;
  const score = scoreFor({ ...u, recentActivityDays });
  const skills = u.skills || [];
  const evidenceCount = skills.filter(skill => skill.evidence).length
    + (Number(u.profileEvidenceCount) || (Array.isArray(u.evidence) ? u.evidence.length : 0));
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = localDateKey(today);
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const nextWeekStart = new Date(weekStart);
  nextWeekStart.setDate(weekStart.getDate() + 7);
  const previousWeekStart = new Date(weekStart);
  previousWeekStart.setDate(weekStart.getDate() - 7);
  const thisWeekActivities = activities.filter(activity => {
    const date = parseLocalDate(activity.date);
    return date >= weekStart && date < nextWeekStart;
  });
  const previousWeekActivities = activities.filter(activity => {
    const date = parseLocalDate(activity.date);
    return date >= previousWeekStart && date < weekStart;
  });
  const weeklyMinutes = thisWeekActivities.reduce((sum, activity) => sum + (Number(activity.duration) || 0), 0);
  const previousWeeklyMinutes = previousWeekActivities.reduce((sum, activity) => sum + (Number(activity.duration) || 0), 0);
  const weeklyHours = weeklyMinutes / 60;
  const weeklyChange = previousWeeklyMinutes
    ? `${weeklyMinutes >= previousWeeklyMinutes ? '+' : ''}${Math.round((weeklyMinutes - previousWeeklyMinutes) / previousWeeklyMinutes * 100)}% vs last week`
    : weeklyMinutes ? 'No activity last week' : 'No activity logged this week';
  const deadlinesThisWeek = s.deadlines.filter(deadline => {
    if (deadline.userId !== u.id || deadline.status === 'Completed') return false;
    const date = parseLocalDate(deadline.date);
    return date >= today && date < nextWeekStart;
  });
  const highPriorityDeadlines = deadlinesThisWeek.filter(deadline =>
    String(deadline.importance || deadline.priority || '').toLowerCase() === 'high'
  ).length;
  const activityChart = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    const key = localDateKey(date);
    const minutes = thisWeekActivities
      .filter(activity => localDateKey(parseLocalDate(activity.date)) === key)
      .reduce((sum, activity) => sum + (Number(activity.duration) || 0), 0);
    return { d: date.toLocaleDateString(undefined, { weekday: 'short' }), h: Math.round(minutes / 6) / 10 };
  });
  const todaysTasks = remoteData.tasks.filter(task =>
    task.scheduledFor && localDateKey(new Date(task.scheduledFor)) === todayKey
  );
  const localPriorities = planTasks([
    ...activeGoals.map(goal => {
      const dueDate = goal.targetDate ? parseLocalDate(goal.targetDate) : null;
      const daysUntilDue = dueDate ? Math.ceil((dueDate - today) / 86400000) : 7;
      return {
        id: `goal-${goal.id}`,
        title: goal.title,
        objective: `Continue this goal${dueDate ? ` · due ${dueDate.toLocaleDateString()}` : ''}.`,
        reason: 'Prioritized from your active goals.',
        duration: 45,
        importance: String(goal.priority).toLowerCase() === 'high' ? 90 : 65,
        urgency: Math.max(20, 100 - Math.max(0, daysUntilDue) * 8),
        effort: 40,
      };
    }),
    ...deadlinesThisWeek.map(deadline => {
      const dueDate = parseLocalDate(deadline.date);
      const daysUntilDue = Math.ceil((dueDate - today) / 86400000);
      return {
        id: `deadline-${deadline.id}`,
        title: deadline.title,
        objective: `${deadline.importance || 'Normal'} priority deadline · due ${dueDate.toLocaleDateString()}.`,
        reason: 'Prioritized from your upcoming deadlines.',
        duration: Math.min(90, Math.max(30, Number(deadline.effort) * 15 || 45)),
        importance: String(deadline.importance || '').toLowerCase() === 'high' ? 90 : 65,
        urgency: Math.max(20, 100 - Math.max(0, daysUntilDue) * 8),
        effort: Number(deadline.effort) || 40,
      };
    }),
  ], 3);
  const displayedPlanTasks = remoteData.planLoaded
    ? todaysTasks
    : localPriorities.map(task => ({ ...task, skillName: 'Local priority', status: 'Local' }));
  const joinedChallenges = u.role === 'student' && remoteData.challengesLoaded
    ? remoteData.joinedChallenges
    : s.challenges.filter(challenge => challenge.participants.includes(u.id));
  const pendingInvitations = u.role === 'student' && remoteData.invitationsLoaded
    ? remoteData.pendingInvitations
    : s.invitations.filter(invitation => invitation.receiverId === u.id && invitation.status === 'Pending').length;
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const formatHours = hours => `${Number(hours.toFixed(1))}h`;

  const logProgress = async event => {
    event.preventDefault();
    const minutes = Number(activityMinutes);
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 1440) {
      setActivityError('Enter a duration between 1 and 1440 minutes.');
      return;
    }

    setSavingActivity(true);
    setActivityError('');
    try {
      s.addActivity({
        type: activityType,
        duration: minutes,
        date: todayKey,
        notes: activityNotes.trim() || `${activityType} session`,
      });
      setActivityNotes('');
      setShowProgressForm(false);
      toast.success('Progress logged and dashboard updated.');
    } catch (error) {
      setActivityError(error.message || 'Could not log progress. Try again.');
    } finally {
      setSavingActivity(false);
    }
  };

  const profileCompletion = score.components.find(component => component.key === 'profileQuality');
  return <div className="dashboard-studio">
    <header className="dashboard-intro">
      <div className="dashboard-intro-copy">
        <span className="dashboard-kicker">STUDENT WORKSPACE / TODAY</span>
        <h1>{greeting}, {u.name.split(' ')[0]}</h1>
        <p>Your next step, current momentum, and work in progress — together.</p>
        <div className="dashboard-intro-actions">
          <Button onClick={() => { setActivityError(''); setShowProgressForm(open => !open); }}><Plus size={16}/> Log progress</Button>
          <Link className="dashboard-profile-link" to="/profile">Open your profile <ArrowRight size={15}/></Link>
        </div>
      </div>
      <div className="dashboard-identity-signal">
        <div className="dashboard-score-head"><span>BUILDER SCORE</span><ScoreBadge user={{ ...u, recentActivityDays }}/></div>
        <strong>{score.total}<small>/100</small></strong>
        <p>Profile completeness <b>{profileCompletion?.value ?? 0}%</b></p>
        <div className="dashboard-completion-track"><i style={{width:`${profileCompletion?.value ?? 0}%`}}/></div>
        <Link to="/profile">Improve your profile <ArrowRight size={14}/></Link>
      </div>
    </header>

    {showProgressForm && <section className="dashboard-log-panel" aria-labelledby="dashboard-log-title">
      <div className="dashboard-log-head"><div><span className="dashboard-kicker">MAKE PROGRESS VISIBLE</span><h2 id="dashboard-log-title">Log a learning session</h2></div><Button type="button" variant="secondary" onClick={() => setShowProgressForm(false)}>Close</Button></div>
      <form onSubmit={logProgress}>
        <div className="dashboard-log-fields">
          <Field label="Activity type"><select className="select" value={activityType} onChange={event => setActivityType(event.target.value)}><option value="practice">Practice</option><option value="coding">Coding</option><option value="course">Course</option><option value="project">Project</option></select></Field>
          <Field label="Duration (minutes)"><FieldInput type="number" min="1" max="1440" value={activityMinutes} onChange={event => setActivityMinutes(event.target.value)}/></Field>
          <Field label="What did you work on?"><FieldInput value={activityNotes} onChange={event => setActivityNotes(event.target.value)} placeholder="Add a short note"/></Field>
        </div>
        {activityError && <p role="alert" className="dashboard-inline-error">{activityError}</p>}
        <Button disabled={savingActivity}>{savingActivity ? 'Saving...' : 'Save progress'}</Button>
      </form>
    </section>}

    <section className="dashboard-momentum" aria-label="Current progress">
      <div className="dashboard-momentum-title"><span className="dashboard-kicker">IN MOTION</span><h2>This week</h2><p>{weeklyChange}</p></div>
      <div className="dashboard-metric"><span>Active goals</span><strong>{activeGoals.length}</strong><small>{goals.length - activeGoals.length} completed</small></div>
      <div className="dashboard-metric"><span>Due this week</span><strong>{deadlinesThisWeek.length}</strong><small>{highPriorityDeadlines} high priority</small></div>
      <div className="dashboard-metric"><span>Study time</span><strong>{formatHours(weeklyHours)}</strong><small>Logged this week</small></div>
      <div className="dashboard-metric"><span>Skills</span><strong>{skills.length}</strong><small>{evidenceCount} with evidence</small></div>
    </section>

    <section className="dashboard-workbench">
      <div className="dashboard-workbench-main">
        <section className="dashboard-panel dashboard-practice-panel">
          <div className="dashboard-section-head"><div><span className="dashboard-kicker">YOUR PLAN</span><h2>Today’s practice</h2></div><Link to="/planner">Open planner <ArrowRight size={14}/></Link></div>
          {remoteData.planLoading && <p className="dashboard-empty">Loading your scheduled practice...</p>}
          {!remoteData.planLoading && remoteData.planError && <div className="dashboard-empty"><p role="alert">Could not load the saved practice plan: {remoteData.planError} Showing local priorities from your goals and deadlines.</p><Button type="button" variant="secondary" onClick={() => setReloadRemoteData(value => value + 1)}>Retry</Button></div>}
          {!remoteData.planLoading && !remoteData.planLoaded && displayedPlanTasks.map(task=><div className="dashboard-plan-row" key={task.id}><div><b>{task.title}</b><p>{task.objective}</p><small>{task.reason}</small></div><span>{task.duration}m <i>Local</i></span></div>)}
          {!remoteData.planLoading && remoteData.planLoaded && displayedPlanTasks.map(task=><div className="dashboard-plan-row" key={task.id}><div><b>{task.title}</b><p>{task.skillName} · {task.objective}</p><small>{new Date(task.scheduledFor).toLocaleTimeString([], { hour:'numeric', minute:'2-digit' })}{task.status ? ` · ${task.status.toLowerCase()}` : ''}</small></div><span>{task.duration}m</span></div>)}
          {!remoteData.planLoading && !displayedPlanTasks.length && <div className="dashboard-empty"><p>No practice sessions or local priorities for today.</p><Link to="/goals">Set a goal <ArrowRight size={14}/></Link></div>}
        </section>
        <section className="dashboard-panel dashboard-activity-panel">
          <div className="dashboard-section-head"><div><span className="dashboard-kicker">LEARNING RHYTHM</span><h2>Weekly activity</h2></div><span className="dashboard-activity-total">{formatHours(weeklyHours)} <small>logged</small></span></div>
          <div className="dashboard-chart"><ResponsiveContainer><BarChart data={activityChart} margin={{top:8,right:8,left:-18,bottom:0}}><CartesianGrid vertical={false} stroke="#dbe4ed"/><XAxis dataKey="d" tick={{fontSize:12,fill:'#657b90'}} axisLine={false} tickLine={false}/><YAxis tick={{fontSize:11,fill:'#73879a'}} unit="h" axisLine={false} tickLine={false}/><Tooltip formatter={value=>[`${value}h`,'Study time']}/><Bar dataKey="h" name="Hours" fill="#347ed4" radius={[2,2,0,0]} maxBarSize={34}/></BarChart></ResponsiveContainer></div>
          <div className="dashboard-recent-activity">{activities.slice(0,3).map(activity=><div className="dashboard-activity-row" key={activity.id}><span className="dashboard-activity-marker"/><div><b>{activity.type}</b><p>{activity.notes}</p></div><time>{activity.duration}m · {parseLocalDate(activity.date).toLocaleDateString()}</time></div>)}{!activities.length&&<p className="dashboard-empty">Log a learning session to start tracking your weekly activity.</p>}</div>
          <Link className="dashboard-text-link" to="/activities">View activity log <ArrowRight size={14}/></Link>
        </section>
      </div>
      <aside className="dashboard-workbench-side">
        <section className="dashboard-skill-panel">
          <div className="dashboard-section-head"><div><span className="dashboard-kicker">CAPABILITY MAP</span><h2>Your skills</h2></div><Link to="/profile" aria-label="Manage skills"><ArrowRight size={17}/></Link></div>
          {skills.length ? <><ProfileSkillConstellation skills={skills} name={u.name}/><div className="dashboard-skill-list">{skills.slice(0,4).map(skill=><div key={skill.id || skill.name}><b>{skill.name}</b><span>{skill.level || skill.proficiency}</span></div>)}</div></> : <div className="dashboard-empty"><p>Add skills to your profile to build a capability map.</p><Link to="/profile">Add skills <ArrowRight size={14}/></Link></div>}
        </section>
        <nav className="dashboard-feature-nav" aria-label="Explore SkillMesh">
          <span className="dashboard-kicker">KEEP BUILDING</span>
          <Link to="/coding-practice"><Code2 size={17}/><span>Coding practice</span><ArrowRight size={14}/></Link>
          <Link to="/challenges"><Compass size={17}/><span>Challenges</span><ArrowRight size={14}/></Link>
          <Link to="/invitations"><Users size={17}/><span>Teams & invitations</span>{pendingInvitations>0&&<b>{pendingInvitations}</b>}<ArrowRight size={14}/></Link>
          <Link to="/resumes"><FileText size={17}/><span>Resume workspace</span><ArrowRight size={14}/></Link>
          <Link to="/notifications"><Bell size={17}/><span>Notifications</span><ArrowRight size={14}/></Link>
        </nav>
      </aside>
    </section>

    <section className="dashboard-growth-row">
      <div className="dashboard-panel dashboard-score-panel">
        <div className="dashboard-section-head"><div><span className="dashboard-kicker">BUILDER SIGNAL</span><h2>Progress with context</h2></div><Link to="/profile">See full profile <ArrowRight size={14}/></Link></div>
        <p>A transparent signal built from learning, evidence, skills, and consistency.</p>
        <div className="dashboard-score-layout"><div className="dashboard-radar"><ResponsiveContainer><RadarChart data={score.components.map(component=>({name:component.label.split(' ')[0],value:component.value}))}><PolarGrid stroke="#d6e0e9"/><PolarAngleAxis dataKey="name" tick={{fontSize:11,fill:'#5f7489'}}/><PolarRadiusAxis domain={[0,100]} tick={false}/><Radar dataKey="value" stroke="#347ed4" fill="#347ed4" fillOpacity=".24"/></RadarChart></ResponsiveContainer></div><div className="dashboard-score-components">{score.components.map(component=><div key={component.key}><div><span>{component.label}</span><b>{component.notLinked?'Not linked':`${component.value}/100`}</b></div><div className="dashboard-score-track"><i style={{width:`${component.value}%`}}/></div></div>)}</div></div>
        <p className="dashboard-score-tip">{score.tips[0] || 'Keep shipping evidence and reflecting weekly.'}</p>
      </div>
      <section className="dashboard-panel dashboard-challenge-panel">
        <div className="dashboard-section-head"><div><span className="dashboard-kicker">COLLABORATION</span><h2>Challenges & teams</h2></div><Link to="/challenges">Browse <ArrowRight size={14}/></Link></div>
        {remoteData.challengesLoading&&<p className="dashboard-empty">Loading joined challenges...</p>}
        {!remoteData.challengesLoading&&remoteData.challengesError&&<div className="dashboard-empty"><p role="alert">Could not load live challenges: {remoteData.challengesError} Showing saved challenges.</p><Button type="button" variant="secondary" onClick={()=>setReloadRemoteData(value=>value+1)}>Retry</Button></div>}
        {!remoteData.challengesLoading&&joinedChallenges.map(challenge=><div className="dashboard-challenge-row" key={challenge.id}><div><b>{challenge.title}</b><p>{challenge.requiredSkills.map(skill=>typeof skill==='string'?skill:skill.name).join(' · ')}</p></div><time>Due {parseLocalDate(challenge.deadline).toLocaleDateString()}</time></div>)}
        {!remoteData.challengesLoading&&!joinedChallenges.length&&<p className="dashboard-empty">You have not joined a challenge yet. Browse current opportunities to find one.</p>}
        <div className="dashboard-invitation-line"><span><Users size={16}/>{pendingInvitations} pending invitation{pendingInvitations===1?'':'s'}</span><Link to="/invitations">Review <ArrowRight size={14}/></Link></div>
        {!remoteData.invitationsLoading&&remoteData.invitationsError&&<p role="alert" className="dashboard-inline-error">{remoteData.invitationsError}</p>}
      </section>
    </section>

    <section className="dashboard-mentor-cta"><div><span className="dashboard-kicker">STUDENT PROJECT MENTOR</span><h2>Turn a project idea into something you can ship</h2><p>Get skill-matched recommendations, roadmap support, task tracking, and repository feedback.</p></div><Link className="btn btn-primary" to="/project-mentor">Open Project Mentor <ArrowRight size={15}/></Link></section>
  </div>;
}

function LegacyProfile({ viewId }) {
  const s = useStore(), u = s.users.find(x => x.id === viewId) || currentUser(s), own = u.id === s.currentUserId, score = scoreFor(u);
  const [edit, setEdit] = useState({ education: u.education || '', careerGoal: u.careerGoal || '', interests: u.interests || [], preferredRoles: u.preferredRoles || [u.preferredRole].filter(Boolean) });
  const [interest, setInterest] = useState(''), [skillName, setSkillName] = useState(''), [skillLevel, setSkillLevel] = useState('Intermediate'), [skillEvidence, setSkillEvidence] = useState(''), [confirmRemove, setConfirmRemove] = useState(null), [link, setLink] = useState(u.github?.username || ''), [linkError, setLinkError] = useState(''), [refreshing, setRefreshing] = useState(false);
  const roles = ['Frontend','Backend','Product','Design','ML Engineer','DevOps','Mobile'];
  const dictionary = ['React','Node.js','TypeScript','Python','UI/UX','Testing','Databases','APIs','Machine Learning','Data Analysis','Cloud','DevOps','Product','Research','React Native'];
  const save = () => { s.updateProfile(edit); toast.success('Profile saved and Builder Score recomputed'); };
  const addInterest = () => { const value = interest.trim(); if (value && !edit.interests.includes(value)) setEdit({ ...edit, interests: [...edit.interests, value] }); setInterest(''); };
  const addSkill = () => { if (!skillName.trim()) return; s.upsertSkill({ name: skillName.trim(), level: skillLevel, evidence: skillEvidence.trim() }); setSkillName(''); setSkillEvidence(''); toast.success('Skill saved and Builder Score recomputed'); };
  
  
const syncGitHub = async (username) => {
  setRefreshing(true);

  try {
    // Fetch profile and repositories from your backend.
   
const [profileResponse, repoResponse, commitsResponse] =
  await Promise.all([
    service.getGitHubProfile(username),
    service.getGitHubRepositories(username),
    service.getGitHubCommits(username),
  ]);


    // Your backend r eturns { profile: {...} }.
    const profile = profileResponse?.profile;

    // Your backend returns { username, count, repositories: [...] }.
    const repositories = Array.isArray(repoResponse?.repositories)
      ? repoResponse.repositories
      : [];

    if (!profile || !Array.isArray(repoResponse?.repositories)) {
      throw new Error("Unexpected GitHub API response format.");
    }

    // Backend repository objects use "stars", not "stargazers_count".
    const stars = repositories.reduce(
      (total, repo) => total + (Number(repo.stars) || 0),
      0
    );

    // Collect unique programming languages.
    const topLanguages = [
      ...new Set(
        repositories
          .map((repo) => repo.language)
          .filter(Boolean)
      ),
    ];

    // Your backend uses "username", not "login".
    const githubUsername = profile.username || username;

    // Save the actual profile and repository statistics.
    s.saveLinks({
      github: {
        username: githubUsername,
        repos: Number(profile.publicRepositories) || Number(repoResponse.count) || repositories.length,
        commits: Number(commitsResponse?.commits) || 0,
        stars,
        languages: topLanguages.length,
        topLanguages,
        activity: [],
        lastSynced: new Date().toLocaleString(),
        source: "GitHub API",
        verified: true,
        avatarUrl: profile.avatarUrl || "",
        bio: profile.bio || "",
        followers: Number(profile.followers) || 0,
        following: Number(profile.following) || 0,
        publicProfileUrl:
          profile.profileUrl ||
          `https://github.com/${githubUsername}`,
      },
    });

    setLink(githubUsername);
    setLinkError("");

    toast.success("GitHub profile and repository statistics synced!");
  } catch (error) {
    console.error("GitHub sync error:", error);

    toast.error(
      error.response?.data?.message ||
      error.message ||
      "Unable to fetch GitHub data. Check your username and backend."
    );
  } finally {
    setRefreshing(false);
  }
};


  const saveGitHub = async () => {
    const value = link.trim();
    let username = value;

    // Accept a username or a GitHub profile URL.
    if (/^https?:\/\//i.test(value)) {
      try {
        const url = new URL(value);
        const hostname = url.hostname.toLowerCase();
        const parts = url.pathname.split("/").filter(Boolean);

        if (
          !["github.com", "www.github.com"].includes(hostname) ||
          parts.length !== 1
        ) {
          setLinkError(
            "Enter a GitHub username or a profile URL like https://github.com/octocat."
          );
          return;
        }

        username = parts[0];
      } catch {
        setLinkError("Enter a valid GitHub username or profile URL.");
        return;
      }
    }

    if (
      username.length > 39 ||
      !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(username) ||
      username.includes("--")
    ) {
      setLinkError("Enter a valid GitHub username.");
      return;
    }

    await syncGitHub(username);
  };

  const refresh = async () => {
    if (!u.github?.username) {
      toast.error("Link your GitHub account first.");
      return;
    }

    await syncGitHub(u.github.username);
  };
 return <div className="profile-workspace profile-legacy"><header className="profile-cover legacy-profile-cover"><div className="profile-cover-mark">{(u.name||'S').trim().split(/\s+/).map(part=>part[0]).join('').slice(0,2).toUpperCase()}</div><div className="profile-cover-copy"><span className="profile-cover-eyebrow">{own?'STUDENT PROFILE / PORTFOLIO':'SKILLMESH / STUDENT PROFILE'}</span><h1>{u.name}</h1><p>{u.careerGoal || 'A growing profile of skills, experience, and work in progress.'}</p><div className="profile-cover-meta"><span>{u.education || 'Education not added'}</span><i/><span>{(u.interests||[]).length} interests</span></div></div><div className="profile-cover-score"><span>BUILDER SCORE</span><strong>{score.total}<small>/100</small></strong><Badge>{score.tier}</Badge></div>{own&&<Button className="profile-cover-save" onClick={save}><Check size={14}/> Save changes</Button>}</header><nav className="profile-section-nav legacy-profile-nav" aria-label="Profile sections"><a href="#legacy-about">About</a><a href="#legacy-skills">Skills</a><a href="#legacy-score">Builder Score</a><a href="#legacy-github">GitHub</a><a href="#legacy-evidence">Evidence</a><a href="#legacy-availability">Availability</a></nav><div className="grid grid-2 legacy-profile-grid"><Card id="legacy-about"><h2>About</h2>{own ? <><div className="grid grid-2"><Field label="Education"><FieldInput value={edit.education} onChange={e=>setEdit({...edit,education:e.target.value})}/></Field><Field label="Career goal"><FieldInput value={edit.careerGoal} onChange={e=>setEdit({...edit,careerGoal:e.target.value})}/></Field></div><Field label="Interests"><div className="row"><FieldInput value={interest} onChange={e=>setInterest(e.target.value)} onKeyDown={e=>e.key==='Enter'&&(e.preventDefault(),addInterest())} placeholder="Add an interest"/><Button variant="secondary" onClick={addInterest}><Plus size={14}/></Button></div><div className="row" style={{flexWrap:'wrap',marginTop:7}}>{edit.interests.map(x=><button className="badge badge-purple" key={x} onClick={()=>setEdit({...edit,interests:edit.interests.filter(i=>i!==x)})}>{x} <X size={11}/></button>)}</div></Field><Field label="Preferred roles"><div className="row" style={{flexWrap:'wrap'}}>{roles.map(role=><label className="badge" key={role}><input type="checkbox" checked={edit.preferredRoles.includes(role)} onChange={e=>setEdit({...edit,preferredRoles:e.target.checked?[...edit.preferredRoles,role]:edit.preferredRoles.filter(x=>x!==role)})}/>{role}</label>)}</div></Field></> : <p>{u.education} · {u.careerGoal}</p>}<h2 id="legacy-skills" style={{marginTop:18}}>Skills manager</h2>{own&&<><div className="grid grid-2"><Field label="Search dictionary or enter free text"><FieldInput list="skill-dictionary" value={skillName} onChange={e=>setSkillName(e.target.value)} placeholder="e.g. React"/><datalist id="skill-dictionary">{dictionary.map(x=><option key={x} value={x}/>)}</datalist></Field><Field label="Proficiency"><select className="select" value={skillLevel} onChange={e=>setSkillLevel(e.target.value)}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></Field></div><div className="row"><FieldInput value={skillEvidence} onChange={e=>setSkillEvidence(e.target.value)} placeholder="Optional evidence URL"/><Button onClick={addSkill}><Plus size={14}/> Add skill</Button></div></>}{(u.skills||[]).map(x=><div className="list-item row between" key={x.name}><div><b style={{fontSize:13}}>{x.name}</b><p>{x.level}{x.evidence?` · ${x.evidence}`:''}</p></div><div className="row">{x.evidence&&<Badge tone="green"><ShieldCheck size={12}/> Verified</Badge>}{own&&<Button variant="danger" onClick={()=>setConfirmRemove(x.name)}>Remove</Button>}</div></div>)}{confirmRemove&&<div className="row" style={{marginTop:10}}><span style={{fontSize:12}}>Remove {confirmRemove}?</span><Button variant="danger" onClick={()=>{s.removeSkill(confirmRemove);setConfirmRemove(null);toast.success('Skill removed; score updated')}}>Confirm</Button><Button variant="secondary" onClick={()=>setConfirmRemove(null)}>Cancel</Button></div>}</Card><Card id="legacy-score"><div className="row between"><div><h2>Builder Score</h2><p>A transparent signal, not a judgment of worth; never the only factor.</p></div><ScoreBadge user={u}/></div><div className="list" style={{marginTop:14}}>{score.components.map(c=><div key={c.key}><div className="row between"><span className="muted">{c.label} · {Math.round(c.weight*100)}%</span><span className="muted">{c.notLinked?'Not linked':`${c.value}/100`}</span></div><div className="progress"><span style={{width:`${c.value}%`}}/></div></div>)}</div><details style={{marginTop:14}}><summary className="muted">How Builder Score works (v4)</summary><p>Quiz performance 25%, GitHub activity 15%, skill strength 25%, evidence 15%, consistency 10%, profile completeness 10%. Completed quizzes are averaged over 90 days; no attempts start at a neutral 50. Each component is scored 0-100, weighted, summed, and rounded.</p><p>Tiers: Starter 0-39, Builder 40-64, Contributor 65-84, Pro 85-100.</p></details><h3 style={{marginTop:16}}>How to improve</h3>{score.tips.slice(0,3).map(t=><p key={t}>{t}</p>)}</Card></div><div className="grid grid-2" style={{marginTop:14}}><Card id="legacy-github"><div className="row between"><div className="row"><div className="avatar"><Github size={16}/></div><div><h2 style={{margin:0}}>GitHub</h2>{u.github&&<a className="accent" href={`https://github.com/${u.github.username}`} target="_blank" rel="noreferrer">@{u.github.username} <ExternalLink size={11}/></a>}</div></div><Badge tone={u.github?'green':'amber'}>{u.github?(u.github.verified?'Verified':'Unverified'):'Not linked'}</Badge></div>{u.github?<><div className="grid grid-3" style={{margin:'16px 0'}}><div><span className="muted">Repos</span><div className="stat-value">{u.github.repos}</div></div><div><span className="muted">Stars</span><div className="stat-value">{u.github.stars}</div></div><div><span className="muted">Commits</span><div className="stat-value">{u.github.commits}</div></div></div><div style={{height:70}}><ResponsiveContainer><LineChart data={(u.github.activity||[]).map((value,i)=>({i,value}))}><Line type="monotone" dataKey="value" stroke="#6d4aff" strokeWidth={3} dot={false}/><Tooltip/></LineChart></ResponsiveContainer></div><div className="row" style={{flexWrap:'wrap'}}>{(u.github.topLanguages||[]).map(x=><Badge tone="purple" key={x}>{x}</Badge>)}</div><div className="row between" style={{marginTop:16}}><span className="muted">Last synced: {u.github.lastSynced||'Not yet'}</span><div className="row"><Button variant="secondary" onClick={refresh} disabled={refreshing}>{refreshing?'Refreshing...':'Refresh'}</Button><Button variant="secondary" onClick={()=>setLink(u.github.username)}>Edit</Button><Button variant="danger" onClick={()=>{s.saveLinks({github:null});toast.success('GitHub unlinked')}}>Unlink</Button></div></div></>:<><p>Link GitHub to enrich your score with real activity.</p><Field label="Username or profile URL"><FieldInput value={link} onChange={e=>{setLink(e.target.value);setLinkError('')}} placeholder="github.com/username"/></Field>{linkError&&<p style={{color:'#b91c1c'}}>{linkError}</p>}<Button onClick={saveGitHub}>Link GitHub</Button></>}</Card><Card id="legacy-evidence"><h2>Profile evidence</h2><p>Project evidence, activity consistency, and profile completeness contribute to the score. Keep your profile current and attach evidence links to skills.</p><div className="row" style={{flexWrap:'wrap',marginTop:12}}>{(u.interests||[]).map(x=><Badge tone="purple" key={x}>{x}</Badge>)}</div></Card></div><Card id="legacy-availability" style={{marginTop:14}}><h2>Weekly availability</h2><div className="grid grid-4">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=><div className="row" key={d}><span style={{width:28,fontSize:11}}>{d}</span>{['AM','PM','Eve'].map(t=><Badge key={t} tone={d==='Tue'||t==='Eve'?'purple':''}>{t}</Badge>)}</div>)}</div></Card></div>;
}
function Profile({ viewId }) {
  const store = useStore();
  const user = store.users.find(item => item.id === viewId) || currentUser(store);
  if (viewId && viewId !== store.currentUserId) return <><LegacyProfile viewId={viewId}/><PublicProjectShowcase userId={viewId}/></>;
  if (!user) return <LegacyProfile viewId={viewId}/>;
  return <><OwnProfile key={`${user.id}-${user.github?.username || 'unlinked'}`} user={user}/><PublishedProjectShowcase/></>;
}

function PublishedProjectShowcase() {
  const user = currentUser(useStore());
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    service.getProjectMentorWorkspace()
      .then(({ projects: items }) => { if (active) setProjects(items.filter(project => project.ownerId === user.id && project.showcasedAt)); })
      .catch(requestError => { if (active) setError(requestError.response?.data?.error?.message || 'Could not load published projects.'); });
    return () => { active = false; };
  }, []);
  return <Card id="profile-projects" className="profile-showcase" style={{ marginTop: 14 }}>
    <div className="row between"><h2>Project showcase</h2><Link className="accent muted" to="/project-mentor">Manage projects</Link></div>
    {error ? <p role="alert">{error}</p> : projects.length ? projects.map(project => <div className="list-item" key={project.id}>
      <div className="row between"><b>{project.name}</b>{Number.isInteger(project.qualityScore) && <Badge tone="purple">Quality evidence · {project.qualityScore}/100</Badge>}</div>
      <p>{project.description}</p>
      <a className="accent" href={project.showcaseUrl || project.githubUrl} target="_blank" rel="noreferrer">View project <ExternalLink size={12}/></a>
    </div>) : <p className="muted">Completed projects you publish will appear here.</p>}
  </Card>;
}

function PublicProjectShowcase({ userId }) {
  const [data, setData] = useState(null);
  useEffect(() => {
    let active = true;
    service.getPublicProjectShowcase(userId).then(response => { if (active) setData(response); })
      .catch(() => { if (active) setData({ projects: [] }); });
    return () => { active = false; };
  }, [userId]);
  if (!data?.projects?.length) return null;
  return <Card className="profile-showcase" style={{ marginTop: 14 }}>
    <h2>{data.user.name}'s project showcase</h2>
    {data.projects.map(project => <div className="list-item" key={project.id}>
      <div className="row between"><b>{project.name}</b>{Number.isInteger(project.qualityScore) && <Badge tone="purple">Quality evidence · {project.qualityScore}/100</Badge>}</div>
      <p>{project.description}</p>
      <a className="accent" href={project.showcaseUrl || project.githubUrl} target="_blank" rel="noreferrer">View project <ExternalLink size={12}/></a>
    </div>)}
  </Card>;
}

function ProfileSkillConstellation({ skills = [], name = '' }) {
  const hostRef = useRef(null);
  const canvasRef = useRef(null);
  useEffect(() => {
    const host = hostRef.current, canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: true });
    if (!host || !canvas || !ctx || !skills.length) return undefined;
    const points = skills.slice(0, 10).map((skill, index, list) => {
      const level = String(skill.level || skill.proficiency || 'Beginner').toLowerCase();
      const strength = level === 'advanced' ? 1 : level === 'intermediate' ? .7 : .4;
      const angle = (index / Math.max(list.length, 1)) * Math.PI * 2 - Math.PI / 2;
      const radius = 104 + strength * 27;
      return { skill, x: Math.cos(angle) * radius, y: Math.sin(angle) * radius, z: (index % 3 - 1) * 34, strength };
    });
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const motion = { x: 0, y: 0, tx: 0, ty: 0 };
    let width = 0, height = 0, dpr = 1, frame = 0, scroll = 0;
    const project = point => {
      const ry = motion.y * .17 + (reduced.matches ? 0 : Math.sin(scroll * .00018) * .025);
      const rx = -motion.x * .1;
      const x = point.x * Math.cos(ry) - point.z * Math.sin(ry);
      const z = point.x * Math.sin(ry) + point.z * Math.cos(ry);
      const y = point.y * Math.cos(rx) - z * Math.sin(rx);
      const depth = point.y * Math.sin(rx) + z * Math.cos(rx);
      const perspective = 520 / (520 + depth);
      const scale = Math.min(width, height) / 360;
      return { x: width / 2 + x * scale * perspective, y: height / 2 + y * scale * perspective, perspective, depth };
    };
    const draw = () => {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      const center = { x: width / 2, y: height / 2 };
      ctx.save(); ctx.translate(center.x, center.y); ctx.rotate(motion.y * .035); ctx.scale(1, .38);
      [69, 111, 153].forEach((radius, index) => { ctx.beginPath(); ctx.arc(0, 0, radius * Math.min(width, height) / 360, 0, Math.PI * 2); ctx.strokeStyle = `rgba(140,174,201,${.32 - index * .07})`; ctx.lineWidth = 1; ctx.stroke(); });
      ctx.restore();
      const projected = points.map(project);
      projected.forEach((point, index) => {
        const skill = points[index].skill;
        ctx.beginPath(); ctx.moveTo(center.x, center.y); ctx.lineTo(point.x, point.y);
        ctx.strokeStyle = skill.evidence ? 'rgba(70,112,148,.62)' : 'rgba(98,128,155,.28)';
        ctx.setLineDash(skill.evidence ? [] : [3, 5]); ctx.lineWidth = skill.evidence ? 1.2 : .8; ctx.stroke(); ctx.setLineDash([]);
      });
      projected.map((point, index) => ({ point, skill: points[index].skill, strength: points[index].strength })).sort((a, b) => a.point.depth - b.point.depth).forEach(({ point, skill, strength }) => {
        const radius = (4 + strength * 4.5) * point.perspective;
        ctx.beginPath(); ctx.arc(point.x, point.y, radius + (skill.evidence ? 4 : 2), 0, Math.PI * 2);
        ctx.strokeStyle = skill.evidence ? 'rgba(73,119,158,.62)' : 'rgba(121,150,174,.28)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.beginPath(); ctx.arc(point.x, point.y, radius, 0, Math.PI * 2); ctx.fillStyle = strength > .8 ? '#244c70' : strength > .5 ? '#557d9f' : '#9eb4c7'; ctx.fill();
        ctx.textAlign = 'center'; ctx.font = '600 9px Inter,system-ui,sans-serif'; ctx.fillStyle = '#193a59'; ctx.fillText(skill.name, point.x, point.y + radius + 13);
      });
      ctx.beginPath(); ctx.arc(center.x, center.y, 25, 0, Math.PI * 2); ctx.fillStyle = '#10294b'; ctx.fill();
      ctx.beginPath(); ctx.arc(center.x, center.y, 30, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(49,93,134,.38)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '600 9px Inter,system-ui,sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText((name.trim().split(/\s+/).map(part => part[0]).join('').slice(0, 2) || 'SM').toUpperCase(), center.x, center.y);
    };
    const resize = () => {
      const rect = host.getBoundingClientRect(); width = rect.width; height = rect.height; dpr = Math.min(devicePixelRatio || 1, 1.6);
      canvas.width = Math.max(1, Math.round(width * dpr)); canvas.height = Math.max(1, Math.round(height * dpr)); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
    };
    const animate = () => {
      motion.x += (motion.tx - motion.x) * .08; motion.y += (motion.ty - motion.y) * .08; draw();
      if (!reduced.matches && (Math.abs(motion.tx - motion.x) > .001 || Math.abs(motion.ty - motion.y) > .001)) frame = requestAnimationFrame(animate); else frame = 0;
    };
    const move = event => {
      if (reduced.matches) return;
      const rect = host.getBoundingClientRect(); motion.tx = ((event.clientX - rect.left) / rect.width - .5) * 2; motion.ty = ((event.clientY - rect.top) / rect.height - .5) * 2;
      if (!frame) frame = requestAnimationFrame(animate);
    };
    const leave = () => { motion.tx = 0; motion.ty = 0; if (!frame) frame = requestAnimationFrame(animate); };
    const onScroll = () => { scroll = window.scrollY; draw(); };
    const observer = new ResizeObserver(resize); observer.observe(host); host.addEventListener('pointermove', move); host.addEventListener('pointerleave', leave); window.addEventListener('scroll', onScroll, { passive: true }); resize();
    return () => { observer.disconnect(); host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave); window.removeEventListener('scroll', onScroll); if (frame) cancelAnimationFrame(frame); };
  }, [skills, name]);
  return <div className="profile-skill-constellation" ref={hostRef} role="img" aria-label={`Three-dimensional map of ${skills.length} saved skills, with evidence-linked skills outlined`}><canvas ref={canvasRef}/><span>SKILLS / SIGNALS / EVIDENCE</span></div>;
}

function OwnProfile({ user }) {
  const updateStoreProfile = useStore(state => state.updateProfile);
  const [profile, setProfile] = useState(null), [edit, setEdit] = useState(null);
  const [loading, setLoading] = useState(true), [saving, setSaving] = useState(false), [error, setError] = useState('');
  const [interest, setInterest] = useState(''), [skillName, setSkillName] = useState(''), [skillLevel, setSkillLevel] = useState('Intermediate'), [skillEvidence, setSkillEvidence] = useState('');
  const [evidenceTitle, setEvidenceTitle] = useState(''), [evidenceUrl, setEvidenceUrl] = useState(''), [activityMinutes, setActivityMinutes] = useState(30), [githubUsername, setGithubUsername] = useState(user.github?.username || ''), [githubError, setGithubError] = useState(''), [githubLoading, setGithubLoading] = useState(false), [githubUnlinking, setGithubUnlinking] = useState(false);
  const roles = ['Frontend','Backend','Product','Design','ML Engineer','DevOps','Mobile'];
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const slots = [{ id:'AM', label:'Morning' },{ id:'PM', label:'Afternoon' },{ id:'EVENING', label:'Evening' }];
  const refreshProfile = async () => {
    const response = await service.getProfile();
    const next = response.profile;
    setProfile(next);
    setEdit({ education: next.education, careerGoal: next.careerGoal, interests: next.interests, preferredRoles: next.preferredRoles });
    setGithubUsername(next.github?.username || '');
    updateStoreProfile({ ...response.user, ...next, profileEvidenceCount: next.evidence.length });
  };
  useEffect(() => {
    let active = true;
    service.getProfile().then(response => {
      if (!active) return;
      setProfile(response.profile);
      setEdit({ education: response.profile.education, careerGoal: response.profile.careerGoal, interests: response.profile.interests, preferredRoles: response.profile.preferredRoles });
      setGithubUsername(response.profile.github?.username || '');
      updateStoreProfile({ ...response.user, ...response.profile, profileEvidenceCount: response.profile.evidence.length });
    }).catch(requestError => {
      if (active) setError(requestError.response?.data?.error?.message || 'Could not load your profile.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user.id]);
  const saveAbout = async () => {
    setSaving(true); setError('');
    try { await service.updateProfileAbout(edit); await refreshProfile(); toast.success('About section saved.'); }
    catch (requestError) { setError(requestError.response?.data?.error?.message || 'Could not save your profile.'); }
    finally { setSaving(false); }
  };
  const toggleAvailability = async (dayOfWeek, slot) => {
    const key = `${dayOfWeek}:${slot}`;
    const current = profile.availability;
    const slotsNext = current.some(item => `${item.dayOfWeek}:${item.slot}` === key)
      ? current.filter(item => `${item.dayOfWeek}:${item.slot}` !== key)
      : [...current, { dayOfWeek, slot }];
    setProfile({ ...profile, availability: slotsNext });
    try {
      const response = await service.saveProfileAvailability(slotsNext);
      setProfile(response.profile);
      updateStoreProfile({ ...response.user, ...response.profile, profileEvidenceCount: response.profile.evidence.length });
    } catch (requestError) {
      setProfile({ ...profile, availability: current });
      toast.error(requestError.response?.data?.error?.message || 'Could not save availability.');
    }
  };
  const addSkill = async () => {
    if (!skillName.trim()) return;
    try {
      const response = await service.saveProfileSkill({ name: skillName.trim(), level: skillLevel, evidence: skillEvidence.trim() });
      setProfile(response.profile); updateStoreProfile({ ...response.user, ...response.profile, profileEvidenceCount: response.profile.evidence.length });
      setSkillName(''); setSkillEvidence(''); toast.success('Skill saved and Builder Score updated.');
    } catch (requestError) { toast.error(requestError.response?.data?.error?.message || 'Could not save skill.'); }
  };
  const removeSkill = async (skill) => {
    try {
      const response = await service.deleteProfileSkill(skill.id);
      setProfile(response.profile); updateStoreProfile({ ...response.user, ...response.profile, profileEvidenceCount: response.profile.evidence.length });
      toast.success('Skill removed and Builder Score updated.');
    } catch (requestError) { toast.error(requestError.response?.data?.error?.message || 'Could not remove skill.'); }
  };
  const addEvidence = async (event) => {
    event.preventDefault();
    try {
      const response = await service.addProfileEvidence({ title: evidenceTitle, url: evidenceUrl, kind: 'PROJECT' });
      setProfile(response.profile); updateStoreProfile({ ...response.user, ...response.profile, profileEvidenceCount: response.profile.evidence.length });
      setEvidenceTitle(''); setEvidenceUrl(''); toast.success('Evidence saved and Builder Score updated.');
    } catch (requestError) { toast.error(requestError.response?.data?.error?.message || 'Could not save evidence.'); }
  };
  const removeEvidence = async (evidenceId) => {
    try {
      const response = await service.deleteProfileEvidence(evidenceId);
      setProfile(response.profile); updateStoreProfile({ ...response.user, ...response.profile, profileEvidenceCount: response.profile.evidence.length });
      toast.success('Evidence removed.');
    } catch (requestError) { toast.error(requestError.response?.data?.error?.message || 'Could not remove evidence.'); }
  };
  const logActivity = async () => {
    try {
      const response = await service.logProfileActivity({ category: 'Learning session', minutes: Number(activityMinutes) });
      setProfile(response.profile); updateStoreProfile({ ...response.user, ...response.profile, profileEvidenceCount: response.profile.evidence.length });
      toast.success('Learning activity logged and Builder Score updated.');
    } catch (requestError) { toast.error(requestError.response?.data?.error?.message || 'Could not log activity.'); }
  };
  const syncGitHub = async (username) => {
    setGithubLoading(true); setGithubError('');
    try {
      const [profileResponse, repoResponse, commitsResponse] = await Promise.all([
        service.getGitHubProfile(username), service.getGitHubRepositories(username), service.getGitHubCommits(username),
      ]);
      const githubProfile = profileResponse.profile;
      const repositories = repoResponse.repositories;
      const commitCount = commitsResponse?.commits;
      if (!Number.isSafeInteger(commitCount) || commitCount < 0) {
        throw new Error('GitHub returned an invalid commit count. Please try again later.');
      }
      const topLanguages = [...new Set(repositories.map(repo => repo.language).filter(Boolean))];
      const github = {
        username: githubProfile.username || username,
        repos: Number(githubProfile.publicRepositories) || Number(repoResponse.count) || repositories.length,
        commits: commitCount,
        stars: repositories.reduce((total, repo) => total + (Number(repo.stars) || 0), 0),
        languages: topLanguages.length,
        topLanguages,
        activity: [],
        lastSynced: new Date().toLocaleString(),
        source: 'GitHub API',
        verified: true,
        avatarUrl: githubProfile.avatarUrl || '',
        bio: githubProfile.bio || '',
        followers: Number(githubProfile.followers) || 0,
        following: Number(githubProfile.following) || 0,
        publicProfileUrl: githubProfile.profileUrl || `https://github.com/${username}`,
      };
      const response = await service.saveGitHubStats(github);
      setProfile(response.profile); updateStoreProfile({ ...response.user, ...response.profile, profileEvidenceCount: response.profile.evidence.length });
      setGithubUsername(github.username); toast.success('GitHub profile and repository stats synced.');
    } catch (requestError) {
      setGithubError(requestError.response?.data?.message || requestError.response?.data?.error?.message || requestError.message || 'Could not sync GitHub profile.');
    } finally { setGithubLoading(false); }
  };
  const unlinkGitHub = async () => {
    setGithubUnlinking(true); setGithubError('');
    try {
      const response = await service.saveGitHubStats(null);
      setProfile(response.profile);
      setGithubUsername('');
      updateStoreProfile({ ...response.user, ...response.profile, profileEvidenceCount: response.profile.evidence.length });
      toast.success('GitHub account unlinked.');
    } catch (requestError) {
      setGithubError(requestError.response?.data?.error?.message || 'Could not unlink GitHub. Please try again.');
    } finally { setGithubUnlinking(false); }
  };
  const score = profile ? builderScore({
    ...profile,
    profileEvidenceCount: profile.evidence.length,
    availabilitySlots: profile.availability.length,
    recentActivityDays: profile.stats.recentActivityDays,
  }) : null;
  const activityByDate = new Map();
  (profile?.activity || []).filter(activity => activity.category !== 'Platform login').forEach(activity => {
    const dateKey = new Date(activity.loggedAt).toISOString().slice(0, 10);
    activityByDate.set(dateKey, (activityByDate.get(dateKey) || 0) + (Number(activity.minutes) || 0));
  });
  const activityCells = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(); date.setUTCHours(0, 0, 0, 0); date.setUTCDate(date.getUTCDate() - 29 + index);
    const key = date.toISOString().slice(0, 10);
    return { key, minutes: activityByDate.get(key) || 0 };
  });
  useEffect(() => {
    const sections = [...document.querySelectorAll('.profile-modern .profile-reveal')];
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { sections.forEach(section => section.classList.add('is-visible')); return undefined; }
    const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); } }), { threshold: .12, rootMargin: '0px 0px -5% 0px' });
    sections.forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, [loading, profile]);
  if (loading) return <Card><p>Loading your saved profile...</p></Card>;
  if (error && !profile) return <Card><p>{error}</p><Button variant="secondary" onClick={refreshProfile}>Retry</Button></Card>;
  return <div className="profile-workspace profile-modern"><header className="profile-cover profile-reveal is-visible"><div className="profile-cover-mark">{user.name.trim().split(/\s+/).map(part=>part[0]).join('').slice(0,2).toUpperCase()}</div><div className="profile-cover-copy"><span className="profile-cover-eyebrow">STUDENT PROFILE / PORTFOLIO</span><h1>{user.name}</h1><p>{profile.careerGoal || 'Add a career direction to give your next steps context.'}</p><div className="profile-cover-meta"><span>{profile.education || 'Education not added'}</span><i/> <span>{profile.interests.length} interests</span></div></div><div className="profile-cover-score"><span>BUILDER SCORE</span><strong>{score.total}<small>/100</small></strong><Badge>{score.tier}</Badge></div></header><nav className="profile-section-nav" aria-label="Profile sections"><a href="#profile-overview">Overview</a><a href="#profile-skills">Skills</a><a href="#profile-activity">Activity</a><a href="#profile-details">Profile details</a><a href="#profile-evidence">Evidence & GitHub</a><a href="#profile-availability">Availability</a><a href="#profile-projects">Projects</a></nav>{error&&<Card className="profile-error"><p role="alert">{error}</p></Card>}<section className="profile-overview-strip profile-reveal" id="profile-overview"><div><span>SKILLS</span><b>{profile.skills.length}</b></div><div><span>PROJECT EVIDENCE</span><b>{profile.evidence.length}</b></div><div><span>ACTIVE DAYS · 30D</span><b>{profile.stats.recentActivityDays}<small>/30</small></b></div><div><span>AVAILABILITY SLOTS</span><b>{profile.availability.length}</b></div></section><section className="profile-competency-band profile-reveal" id="profile-skills"><div className="profile-section-heading"><div><span>CAPABILITY MAP</span><h2>Skills in practice</h2></div><p>Saved proficiency and linked evidence, in one view.</p></div>{profile.skills.length ? <div className="profile-skill-layout"><ProfileSkillConstellation skills={profile.skills} name={user.name}/><div className="profile-skill-ledger">{profile.skills.map(skill=><div className="profile-skill-ledger-row" key={skill.id || skill.name}><div><b>{skill.name}</b><span>{skill.level || skill.proficiency}</span></div><span className={skill.evidence ? 'skill-evidence-linked' : 'skill-evidence-unlinked'}>{skill.evidence ? 'Evidence linked' : 'No evidence link'}</span></div>)}<a href="#profile-details">Manage skills <ArrowRight size={13}/></a></div></div> : <div className="profile-skill-empty"><span>01</span><p>Your skill map will take shape as you add skills and evidence.</p><a href="#profile-details">Add your first skill <ArrowRight size={13}/></a></div>}</section><section className="profile-activity-band profile-reveal" id="profile-activity"><div className="profile-activity-heading"><div><span>RECENT LEARNING</span><h2>Activity</h2></div><p>{profile.stats.recentActivityDays} active days <i>·</i> {profile.stats.recentActivityMinutes} logged minutes in the last 30 days</p></div><div className="profile-activity-cells" role="img" aria-label="Daily learning minutes over the last 30 days">{activityCells.map(cell=><span key={cell.key} className={`activity-cell ${cell.minutes ? cell.minutes >= 60 ? 'activity-high' : cell.minutes >= 30 ? 'activity-medium' : 'activity-low' : ''}`} title={`${cell.key}: ${cell.minutes} minutes`}/>)}</div><div className="profile-activity-scale"><span>30 days ago</span><span>Less <i className="activity-cell"/><i className="activity-cell activity-low"/><i className="activity-cell activity-medium"/><i className="activity-cell activity-high"/> More</span><span>Today</span></div></section><section className="profile-editorial-section profile-reveal" id="profile-details"><div className="profile-section-heading"><div><span>PROFILE EDITOR</span><h2>Details & capability</h2></div><p>These details support your profile and team matching.</p></div><div className="grid grid-2 profile-main-grid"><Card className="profile-about-panel"><h2>About</h2><div className="grid grid-2"><Field label="Education"><FieldInput value={edit?.education||''} onChange={event=>setEdit({...edit,education:event.target.value})} placeholder="Degree or education"/></Field><Field label="Career goal"><FieldInput value={edit?.careerGoal||''} onChange={event=>setEdit({...edit,careerGoal:event.target.value})} placeholder="What do you want to build?"/></Field></div><Field label="Interests"><div className="row"><FieldInput value={interest} onChange={event=>setInterest(event.target.value)} onKeyDown={event=>event.key==='Enter'&&(event.preventDefault(),edit.interests.includes(interest.trim())?setInterest(''):setEdit({...edit,interests:[...edit.interests,interest.trim()]}))} placeholder="Add an interest"/><Button type="button" variant="secondary" onClick={()=>{const value=interest.trim();if(value&&!edit.interests.includes(value))setEdit({...edit,interests:[...edit.interests,value]});setInterest('')}}><Plus size={14}/></Button></div><div className="row" style={{flexWrap:'wrap',marginTop:7}}>{edit?.interests.map(value=><button type="button" className="badge badge-purple" key={value} onClick={()=>setEdit({...edit,interests:edit.interests.filter(item=>item!==value)})}>{value} <X size={11}/></button>)}</div></Field><Field label="Preferred roles"><div className="row" style={{flexWrap:'wrap'}}>{roles.map(role=><label className="badge" key={role}><input type="checkbox" checked={edit?.preferredRoles.includes(role)||false} onChange={event=>setEdit({...edit,preferredRoles:event.target.checked?[...edit.preferredRoles,role]:edit.preferredRoles.filter(item=>item!==role)})}/>{role}</label>)}</div></Field><div style={{marginTop:12}}><Button type="button" onClick={saveAbout} disabled={saving || !edit}>{saving?'Saving...':<><Check size={14}/> Save about</>}</Button></div><h2 style={{marginTop:18}}>Skills manager</h2><div className="grid grid-2"><Field label="Skill"><FieldInput value={skillName} onChange={event=>setSkillName(event.target.value)} placeholder="e.g. React"/></Field><Field label="Proficiency"><select className="select" value={skillLevel} onChange={event=>setSkillLevel(event.target.value)}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></Field></div><Field label="Evidence URL (optional)"><FieldInput value={skillEvidence} onChange={event=>setSkillEvidence(event.target.value)} placeholder="https://..."/></Field><Button onClick={addSkill}><Plus size={14}/> Save skill</Button>{profile.skills.map(skill=><div className="list-item row between" key={skill.id}><div><b>{skill.name}</b><p>{skill.level}{skill.evidence?` · ${skill.evidence}`:''}</p></div><Button variant="danger" onClick={()=>removeSkill(skill)}>Remove</Button></div>)}</Card><Card className="profile-score-panel"><div className="row between"><div><h2>Builder Score</h2><p>Evidence-based profile signal, not a judgment of ability.</p></div><Badge tone={score.total>=85?'purple':score.total>=65?'green':'amber'}>{score.total} · {score.tier}</Badge></div><div className="list" style={{marginTop:14}}>{score.components.map(component=><div key={component.key}><div className="row between"><span className="muted">{component.label} · {Math.round(component.weight*100)}%</span><span className="muted">{component.noAttempts ? `No quiz attempts (neutral ${component.value}/100)` : `${component.value}/100`}</span></div><div className="progress"><span style={{width:`${component.value}%`}}/></div></div>)}</div><details style={{marginTop:14}} open><summary className="muted">How this score is calculated (v4)</summary><p><b>Builder Score</b> = 25% quiz performance + 15% GitHub activity + 25% skill strength + 15% evidence + 10% consistency + 10% profile completeness. The 90-day average of completed quiz scores is used; with no quiz attempts, that component starts at a neutral 50. Each component is scored 0-100, weighted, summed, and rounded.</p><p>GitHub activity uses a capped logarithmic scale: repos + stars/12 + 2* public commits in the last 30 days, normalized to 40 repos, 500 stars, and 120 commits. Unlinked GitHub receives a neutral 50.</p><p>Skill strength averages Beginner 40, Intermediate 70, Advanced 100. Evidence is 20 points per saved evidence URL, capped at 5 links. Consistency is active logged days in the last 30 days divided by 12, capped at 100. Profile completeness gives equal credit for education, career goal, interests, preferred roles, at least one skill, and at least one availability slot.</p><p>Tiers: Starter 0-39, Builder 40-64, Contributor 65-84, Pro 85-100.</p></details><h3 style={{marginTop:16}}>Activity for consistency</h3><p>{profile.stats.recentActivityDays} active days and {profile.stats.recentActivityMinutes} logged minutes in the last 30 days.</p><div className="row"><select className="select" style={{maxWidth:150}} value={activityMinutes} onChange={event=>setActivityMinutes(event.target.value)}><option value={15}>15 minutes</option><option value={30}>30 minutes</option><option value={60}>1 hour</option><option value={120}>2 hours</option></select><Button variant="secondary" onClick={logActivity}>Log learning session</Button></div></Card></div></section><section className="profile-editorial-section profile-evidence-section profile-reveal" id="profile-evidence"><div className="profile-section-heading"><div><span>PROOF OF WORK</span><h2>Evidence & GitHub</h2></div><p>Connect finished work and public activity to the skills above.</p></div><div className="grid grid-2 profile-evidence-grid" style={{marginTop:14}}><Card><div className="row between"><div className="row"><div className="avatar"><Github size={16}/></div><div><h2 style={{margin:0}}>GitHub</h2>{profile.github&&<a className="accent" href={profile.github.publicProfileUrl} target="_blank" rel="noreferrer">@{profile.github.username} <ExternalLink size={11}/></a>}</div></div><Badge tone={profile.github?'green':'amber'}>{profile.github?'Synced':'Not linked'}</Badge></div>{profile.github?<><div className="grid grid-3" style={{margin:'16px 0'}}><div><span className="muted">Repos</span><div className="stat-value">{profile.github.repos}</div></div><div><span className="muted">Stars</span><div className="stat-value">{profile.github.stars}</div></div><div><span className="muted">Public commits (30d)</span><div className="stat-value">{Number.isSafeInteger(profile.github.commits)?profile.github.commits.toLocaleString():'Unavailable'}</div></div></div><div className="row" style={{flexWrap:'wrap'}}>{profile.github.topLanguages.map(language=><Badge tone="purple" key={language}>{language}</Badge>)}</div><div className="row between project-github-actions" style={{marginTop:16}}><span className="muted">Last synced: {profile.github.lastSynced}</span><div className="row"><Button variant="secondary" onClick={()=>syncGitHub(profile.github.username)} disabled={githubLoading||githubUnlinking}>{githubLoading?'Refreshing...':'Refresh GitHub'}</Button><Button type="button" variant="danger" onClick={unlinkGitHub} disabled={githubLoading||githubUnlinking}>{githubUnlinking?'Unlinking...':'Unlink'}</Button></div></div>{githubError&&<p role="alert" style={{color:'#b91c1c',marginTop:8}}>{githubError}</p>}</>:<><p>Link GitHub to add live public repository, star, language, and recent-commit statistics.</p><Field label="GitHub username or profile URL"><FieldInput value={githubUsername} onChange={event=>{setGithubUsername(event.target.value);setGithubError('')}} placeholder="github.com/username"/></Field>{githubError&&<p role="alert" style={{color:'#b91c1c'}}>{githubError}</p>}<Button onClick={()=>syncGitHub(githubUsername.trim())} disabled={githubLoading||!githubUsername.trim()}>{githubLoading?'Syncing...':'Connect GitHub'}</Button></>}</Card><Card><h2>Profile evidence</h2><p>Add project, portfolio, certificate, or other links. Evidence is persisted and contributes to your score.</p><form onSubmit={addEvidence}><Field label="Title"><FieldInput value={evidenceTitle} onChange={event=>setEvidenceTitle(event.target.value)} placeholder="Project, certificate, portfolio..."/></Field><Field label="URL"><FieldInput type="url" value={evidenceUrl} onChange={event=>setEvidenceUrl(event.target.value)} placeholder="https://..."/></Field><Button disabled={!evidenceTitle.trim()||!evidenceUrl.trim()}><Plus size={14}/> Add evidence</Button></form>{profile.evidence.length===0?<p className="muted" style={{marginTop:12}}>No evidence links yet.</p>:profile.evidence.map(item=><div className="list-item row between" key={item.id}><div><a href={item.url} target="_blank" rel="noreferrer" className="accent">{item.title} <ExternalLink size={12}/></a><p>{item.kind} · {new Date(item.createdAt).toLocaleDateString()}</p></div><Button variant="danger" onClick={()=>removeEvidence(item.id)} aria-label={`Remove ${item.title}`}>Remove</Button></div>)}</Card></div></section><Card id="profile-availability" className="profile-availability profile-reveal" style={{marginTop:14}}><div className="row between"><div><h2>Weekly availability</h2><p>Select the times you’re generally available. Changes save automatically.</p></div><Badge tone="purple">{profile.availability.length} slots · about {profile.availability.length*2}h/week</Badge></div><div className="availability-grid"><div className="availability-row availability-heading"><span>Day</span>{slots.map(slot=><span key={slot.id}>{slot.label}</span>)}</div>{days.map((day,index)=><div className="availability-row" key={day}><b>{day}</b>{slots.map(slot=>{const selected=profile.availability.some(item=>item.dayOfWeek===index&&item.slot===slot.id);return <label className={`availability-toggle ${selected?'selected':''}`} key={slot.id}><input type="checkbox" checked={selected} onChange={()=>toggleAvailability(index,slot.id)} aria-label={`${day} ${slot.label}`}/><span>{selected?'Available':'—'}</span></label>})}</div>)}</div><p className="muted">Weekly schedule is used for team matching. It is not treated as proof of work or as a score by itself.</p></Card></div>;
}

function Goals() {
  const store = useStore();
  const user = currentUser(store);
  const [newGoal, setNewGoal] = useState({ title: '', targetDate: '', priority: 'Medium' });
  const [newGoalError, setNewGoalError] = useState('');
  const [taskDrafts, setTaskDrafts] = useState({});
  const [progressDrafts, setProgressDrafts] = useState({});
  const [expandedGoals, setExpandedGoals] = useState({});
  const [activeGoalQuiz, setActiveGoalQuiz] = useState(null);
  const [goalQuizAnswers, setGoalQuizAnswers] = useState([]);
  const goals = store.goals.filter(goal => goal.userId === user.id);
  const today = new Date();
  const todayKey = localDateKey(today);

  const createGoal = event => {
    event.preventDefault();
    const title = newGoal.title.trim();
    if (!title) {
      setNewGoalError('Add a title for your goal.');
      return;
    }
    if (newGoal.targetDate && parseLocalDate(newGoal.targetDate) < new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
      setNewGoalError('The target date cannot be in the past.');
      return;
    }
    store.addGoal({
      title,
      targetDate: newGoal.targetDate,
      priority: newGoal.priority,
      status: 'In progress',
      progress: 0,
      progressBaseline: 0,
      progressHistory: [{ progress: 0, note: 'Goal created', date: new Date().toISOString() }],
      tasks: [],
    });
    setNewGoal({ title: '', targetDate: '', priority: 'Medium' });
    setNewGoalError('');
    toast.success('Goal created.');
  };

  const updateGoalProgress = (goal, nextProgress, note) => {
    const progress = Math.max(0, Math.min(100, Math.round(Number(nextProgress))));
    const previousProgress = Number(goal.progress) || 0;
    if (progress === previousProgress) return;
    const progressHistory = [...(goal.progressHistory || []), {
      progress,
      note,
      date: new Date().toISOString(),
    }];
    const tasks = goal.tasks || [];
    const baseline = goalProgressBaseline(progress, tasks);
    store.updateGoal(goal.id, {
      progress,
      progressBaseline: baseline,
      status: progress >= 100 ? 'Completed' : 'In progress',
      progressHistory,
    });
  };

  const generatePractice = goal => {
    if (goal.tasks?.length && !window.confirm('Replace this goal’s current tasks and practice plan? Progress entries will be preserved, but task checklist progress will restart.')) {
      return;
    }
    const tasks = generateGoalPracticePlan(goal);
    const savedTasks = tasks.map((task, index) => ({ ...task, id: `${goal.id}-task-${Date.now()}-${index}` }));
    const baseline = Number(goal.progress) || 0;
    store.updateGoal(goal.id, {
      tasks: savedTasks,
      progressBaseline: baseline,
      progress: baseline,
      status: baseline >= 100 ? 'Completed' : 'In progress',
      progressHistory: [...(goal.progressHistory || []), {
        progress: baseline,
        note: 'Generated a goal-based practice plan',
        date: new Date().toISOString(),
      }],
    });
    setExpandedGoals(current => ({ ...current, [goal.id]: true }));
    setActiveGoalQuiz({ goalId: goal.id, taskId: savedTasks[0].id });
    setGoalQuizAnswers(Array(savedTasks[0].quiz.length).fill(''));
    toast.success('Goal practice plan and interactive quizzes created.');
  };

  const startGoalQuiz = (goal, task) => {
    const quiz = task.quiz || createGoalPracticeQuiz(goal.title, task.title, task.kind);
    if (!task.quiz) {
      store.updateGoal(goal.id, {
        tasks: (goal.tasks || []).map(item => item.id === task.id ? { ...item, quiz } : item),
      });
    }
    setActiveGoalQuiz({ goalId: goal.id, taskId: task.id });
    setGoalQuizAnswers(Array(quiz.length).fill(''));
  };

  const submitGoalQuiz = (event, goal, task) => {
    event.preventDefault();
    const quiz = task.quiz || createGoalPracticeQuiz(goal.title, task.title, task.kind);
    if (goalQuizAnswers.length !== quiz.length || goalQuizAnswers.some(answer => answer === '')) {
      toast.error(`Answer all ${quiz.length} questions before submitting.`);
      return;
    }
    const result = gradeGoalPracticeQuiz(quiz, goalQuizAnswers);
    if (!result) {
      toast.error('This quiz could not be graded. Reopen it and try again.');
      return;
    }
    const tasks = (goal.tasks || []).map(item => item.id === task.id
      ? { ...item, quiz, completed: true, completedAt: new Date().toISOString(), quizScore: result.score }
      : item);
    const baseline = Math.min(100, Math.max(0, Number(goal.progressBaseline ?? goal.progress) || 0));
    const progress = goalProgressFromTasks(baseline, tasks);
    store.updateGoal(goal.id, {
      tasks,
      progress,
      status: progress >= 100 ? 'Completed' : 'In progress',
      progressHistory: [...(goal.progressHistory || []), {
        progress,
        note: `Completed practice quiz: ${task.title} (${result.score}%)`,
        date: new Date().toISOString(),
      }],
    });
    setActiveGoalQuiz(null);
    setGoalQuizAnswers([]);
    toast.success(`Practice quiz completed · ${result.score}%`);
  };

  const addGoalTask = goal => {
    const draft = taskDrafts[goal.id] || { title: '', dueDate: goal.targetDate || todayKey, minutes: '30', kind: 'milestone' };
    const title = draft.title.trim();
    if (!title || !draft.dueDate || !Number.isFinite(Number(draft.minutes)) || Number(draft.minutes) < 1 || Number(draft.minutes) > 1440) {
      toast.error('Enter a task title, due date, and a duration between 1 and 1440 minutes.');
      return;
    }
    const tasks = [...(goal.tasks || []), {
      id: `${goal.id}-task-${Date.now()}`,
      title,
      dueDate: draft.dueDate,
      minutes: Number(draft.minutes),
      kind: draft.kind,
      details: 'Added to this goal.',
      completed: false,
      createdAt: new Date().toISOString(),
      ...(draft.kind === 'practice' ? { quiz: createGoalPracticeQuiz(goal.title, title, draft.kind) } : {}),
    }];
    const baseline = Number(goal.progressBaseline ?? goal.progress) || 0;
    const progress = goalProgressFromTasks(baseline, tasks);
    store.updateGoal(goal.id, {
      tasks,
      progress,
      status: progress >= 100 ? 'Completed' : 'In progress',
      progressHistory: [...(goal.progressHistory || []), { progress, note: `Added task: ${title}`, date: new Date().toISOString() }],
    });
    setTaskDrafts(current => ({ ...current, [goal.id]: { ...draft, title: '' } }));
    setExpandedGoals(current => ({ ...current, [goal.id]: true }));
    toast.success('Task added to goal.');
  };

  const toggleGoalTask = (goal, taskId) => {
    const currentTask = (goal.tasks || []).find(task => task.id === taskId);
    if (currentTask?.quiz && !currentTask.completed) return;
    const tasks = (goal.tasks || []).map(task =>
      task.id === taskId ? {
        ...task,
        completed: !task.completed,
        completedAt: !task.completed ? new Date().toISOString() : null,
        ...(task.completed && task.quiz ? { quizScore: null } : {}),
      } : task
    );
    const baseline = Math.min(100, Math.max(0, Number(goal.progressBaseline ?? goal.progress) || 0));
    const progress = goalProgressFromTasks(baseline, tasks);
    const changedTask = tasks.find(task => task.id === taskId);
    store.updateGoal(goal.id, {
      tasks,
      progress,
      status: progress >= 100 ? 'Completed' : 'In progress',
      progressHistory: [...(goal.progressHistory || []), {
        progress,
        note: `${changedTask.completed ? 'Completed' : 'Reopened'} task: ${changedTask.title}`,
        date: new Date().toISOString(),
      }],
    });
  };

  const removeGoalTask = (goal, taskId) => {
    const tasks = (goal.tasks || []).filter(task => task.id !== taskId);
    const baseline = Math.min(100, Math.max(0, Number(goal.progressBaseline ?? goal.progress) || 0));
    const progress = goalProgressFromTasks(baseline, tasks);
    store.updateGoal(goal.id, {
      tasks,
      progress,
      status: progress >= 100 ? 'Completed' : 'In progress',
      progressHistory: [...(goal.progressHistory || []), { progress, note: 'Removed a goal task', date: new Date().toISOString() }],
    });
  };

  const updateManualProgress = goal => {
    const draft = progressDrafts[goal.id];
    if (draft === undefined || !Number.isFinite(Number(draft))) return;
    const nextProgress = Math.max(0, Math.min(100, Number(draft)));
    const baseline = goalProgressBaseline(nextProgress, goal.tasks || []);
    store.updateGoal(goal.id, {
      progress: Math.round(nextProgress),
      progressBaseline: baseline,
      status: nextProgress >= 100 ? 'Completed' : 'In progress',
      progressHistory: [...(goal.progressHistory || []), {
        progress: Math.round(nextProgress),
        note: 'Progress updated',
        date: new Date().toISOString(),
      }],
    });
    setProgressDrafts(current => ({ ...current, [goal.id]: '' }));
  };

  const deleteGoal = goal => {
    if (!window.confirm(`Delete “${goal.title}” and its goal tasks?`)) return;
    store.removeGoal(goal.id);
    toast.success('Goal deleted.');
  };

  const openTaskCount = goals.reduce((total, goal) => total + (goal.tasks || []).filter(task => !task.completed).length, 0);
  const completedGoalCount = goals.filter(goal => Number(goal.progress) >= 100).length;

  const overallProgress = goals.length ? Math.round(goals.reduce((total, goal) => total + Number(goal.progress || 0), 0) / goals.length) : 0;
  const activeCount = goals.filter(goal => Number(goal.progress) < 100).length;
  return <div className="goals-studio">
    <header className="goals-intro"><div><span className="goals-eyebrow">DIRECTION / PRACTICE / PROGRESS</span><h1>Make room for the work that matters.</h1><p>Keep your goals connected to the steps you can take today.</p></div><div className="goals-overall"><span>Overall progress</span><strong>{overallProgress}<small>%</small></strong><div className="goals-overall-track"><i style={{width:`${overallProgress}%`}}/></div><small>{goals.length} tracked goal{goals.length===1?'':'s'}</small></div></header>
    <div className="grid grid-3 goal-metrics">
      <StatCard label="Active goals" value={activeCount} detail={`${completedGoalCount} completed`} icon="Goal"/>
      <StatCard label="Open goal tasks" value={openTaskCount} detail="Across your active plans" icon="ClipboardList"/>
      <StatCard label="Overall progress" value={`${overallProgress}%`} detail={`${goals.length} tracked goal${goals.length === 1 ? '' : 's'}`} icon="Activity"/>
    </div>
    <Card className="goal-create-panel">
      <div className="goal-create-intro"><span className="goals-eyebrow">SET A DIRECTION</span><h2>Create a goal</h2><p>Give the goal a clear outcome and a date to work toward.</p></div>
      <form onSubmit={createGoal}>
        <div className="grid grid-4">
          <Field label="Goal"><FieldInput value={newGoal.title} onChange={event => setNewGoal(current => ({ ...current, title: event.target.value }))} placeholder="e.g. Build a portfolio project" maxLength={160}/></Field>
          <Field label="Target date"><FieldInput type="date" min={todayKey} value={newGoal.targetDate} onChange={event => setNewGoal(current => ({ ...current, targetDate: event.target.value }))}/></Field>
          <Field label="Priority"><select className="select" value={newGoal.priority} onChange={event => setNewGoal(current => ({ ...current, priority: event.target.value }))}><option>Low</option><option>Medium</option><option>High</option></select></Field>
          <div className="field"><span className="label">&nbsp;</span><Button type="submit"><Plus size={14}/> Create goal</Button></div>
        </div>
        {newGoalError && <p role="alert">{newGoalError}</p>}
      </form>
    </Card>
    {!goals.length
      ? <Card className="goals-empty"><h2>No goals yet</h2><p>Create a goal to generate a tailored practice plan and track progress here.</p></Card>
      : <div className="goals-list">
        {goals.map(goal => {
          const tasks = goal.tasks || [];
          const completedTasks = tasks.filter(task => task.completed).length;
          const isExpanded = Boolean(expandedGoals[goal.id]);
          const draft = taskDrafts[goal.id] || { title: '', dueDate: goal.targetDate || todayKey, minutes: '30', kind: 'milestone' };
          const history = [...(goal.progressHistory || [])].slice(-4).reverse();
          return <Card key={goal.id} className={`goal-story ${Number(goal.progress)>=100?'goal-complete':'goal-active'}`}>
            <div className="row between" style={{ flexWrap: 'wrap' }}>
              <div className="row"><Badge tone={goal.priority === 'High' ? 'red' : goal.priority === 'Low' ? '' : 'purple'}>{goal.priority || 'Medium'}</Badge><Badge tone={Number(goal.progress) >= 100 ? 'green' : 'amber'}>{Number(goal.progress) >= 100 ? 'Completed' : 'In progress'}</Badge></div>
              <span className="muted">{goal.targetDate ? `Target ${parseLocalDate(goal.targetDate).toLocaleDateString()}` : 'No target date'}</span>
            </div>
            <h2 style={{ marginTop: 14 }}>{goal.title}</h2>
            <div className="row between"><span className="muted">Progress</span><b style={{ fontSize: 12 }}>{Number(goal.progress) || 0}%</b></div>
            <div className="goal-progress-track" aria-label={`${Number(goal.progress)||0}% complete`}><i style={{ width: `${Math.max(0, Math.min(100, Number(goal.progress) || 0))}%` }}/></div>
            {tasks.length>0 && <ol className="goal-milestone-map" aria-label="Saved goal tasks">{tasks.slice(0,6).map((task,index)=><li className={task.completed?'complete':''} key={task.id} style={{'--milestone-index':index}}><span>{task.completed?<Check size={10} strokeWidth={2.5}/>:String(index+1).padStart(2,'0')}</span><b>{task.title}</b></li>)}</ol>}
            <p className="muted">{tasks.length ? `${completedTasks} of ${tasks.length} goal tasks complete` : goal.status || 'No tasks added yet.'}</p>
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <Button type="button" onClick={() => generatePractice(goal)}><CalendarCheck2 size={14}/>{tasks.length ? 'Regenerate practice plan' : 'Generate practice plan'}</Button>
              <Button type="button" variant="secondary" onClick={() => setExpandedGoals(current => ({ ...current, [goal.id]: !current[goal.id] }))}>{isExpanded ? 'Hide details' : 'Track goal'}</Button>
              <Button type="button" variant="danger" onClick={() => deleteGoal(goal)}>Delete goal</Button>
            </div>
            {isExpanded && <div style={{ marginTop: 14 }}>
              <div className="list-item">
                <div className="row between"><div><b>Goal progress</b><p>Update the percentage manually or complete tasks below to calculate it automatically.</p></div><span className="muted">{Number(goal.progress) || 0}%</span></div>
                <div className="row"><input aria-label={`Progress for ${goal.title}`} type="range" min="0" max="100" value={progressDrafts[goal.id] ?? goal.progress ?? 0} onChange={event => setProgressDrafts(current => ({ ...current, [goal.id]: event.target.value }))} style={{ flex: 1 }}/><Button type="button" variant="secondary" onClick={() => updateManualProgress(goal)}>Save progress</Button></div>
                {history.length > 0 && <div style={{ marginTop: 10 }}><b className="muted">Progress history</b>{history.map((entry, index) => <p className="muted" key={`${entry.date}-${index}`}>{entry.progress}% · {entry.note} · {new Date(entry.date).toLocaleDateString()}</p>)}</div>}
              </div>
              <h3 style={{ marginTop: 14 }}>Goal practice and due tasks</h3>
              {tasks.length ? tasks.map(task => <div className="list-item row between" key={task.id}>
                <div style={{ minWidth: 0, flex: 1 }}><div className="row" style={{ flexWrap: 'wrap' }}><label className="row"><input type="checkbox" checked={Boolean(task.completed)} disabled={Boolean(task.quiz && !task.completed)} onChange={() => toggleGoalTask(goal, task.id)}/><b style={{ textDecoration: task.completed ? 'line-through' : 'none' }}>{task.title}</b></label><Badge tone={task.kind === 'practice' ? 'purple' : ''}>{task.kind}</Badge>{task.quizScore != null && <Badge tone="green">Quiz {task.quizScore}%</Badge>}</div><p>{task.details}</p><span className="muted">Due {parseLocalDate(task.dueDate).toLocaleDateString()} · {task.minutes} min</span>
                  {(task.quiz || task.kind === 'practice' || task.kind === 'review') && <div style={{ marginTop: 8 }}><Button type="button" variant="secondary" onClick={() => startGoalQuiz(goal, task)}>{task.completed ? 'Retake quiz' : 'Start quiz'}</Button></div>}
                  {activeGoalQuiz?.goalId === goal.id && activeGoalQuiz.taskId === task.id && <form className="list-item" style={{ marginTop: 10 }} onSubmit={event => submitGoalQuiz(event, goal, task)}>
                    <h4>Goal-focused practice quiz</h4><p className="muted">Locally generated questions based on this goal and task. Submit to record your score and complete the task.</p>
                    {(task.quiz || createGoalPracticeQuiz(goal.title, task.title, task.kind)).map((question, questionIndex) => <div key={`${task.id}-question-${questionIndex}`} style={{ marginTop: 10 }}><b>Question {questionIndex + 1}</b><p>{question.prompt}</p>{question.options.map((option, optionIndex) => <label className="list-item row" key={optionIndex}><input type="radio" name={`${task.id}-answer-${questionIndex}`} checked={goalQuizAnswers[questionIndex] === String(optionIndex)} onChange={() => setGoalQuizAnswers(current => current.map((answer, answerIndex) => answerIndex === questionIndex ? String(optionIndex) : answer))}/>{option}</label>)}</div>)}
                    <div className="row" style={{ marginTop: 10 }}><Button type="submit">Submit quiz &amp; complete task</Button><Button type="button" variant="secondary" onClick={() => setActiveGoalQuiz(null)}>Close quiz</Button></div>
                  </form>}
                </div>
                <Button type="button" variant="danger" onClick={() => removeGoalTask(goal, task.id)}>Remove</Button>
              </div>) : <p className="muted">Generate a goal-based practice plan or add your own task.</p>}
              <form onSubmit={event => { event.preventDefault(); addGoalTask(goal); }}>
                <h3 style={{ marginTop: 14 }}>Add a goal task</h3>
                <Field label="Task title"><FieldInput value={draft.title} onChange={event => setTaskDrafts(current => ({ ...current, [goal.id]: { ...draft, title: event.target.value } }))} placeholder="Next measurable step" maxLength={160}/></Field>
                <div className="grid grid-3">
                  <Field label="Due date"><FieldInput type="date" value={draft.dueDate} onChange={event => setTaskDrafts(current => ({ ...current, [goal.id]: { ...draft, dueDate: event.target.value } }))}/></Field>
                  <Field label="Duration (minutes)"><FieldInput type="number" min="1" max="1440" value={draft.minutes} onChange={event => setTaskDrafts(current => ({ ...current, [goal.id]: { ...draft, minutes: event.target.value } }))}/></Field>
                  <Field label="Task type"><select className="select" value={draft.kind} onChange={event => setTaskDrafts(current => ({ ...current, [goal.id]: { ...draft, kind: event.target.value } }))}><option value="milestone">Deadline task</option><option value="practice">Practice session</option></select></Field>
                </div>
                <Button type="submit"><Plus size={14}/> Add task to goal</Button>
              </form>
            </div>}
          </Card>;
        })}
      </div>}
  </div>;
}
function Activities() {
  const s = useStore();
  const u = currentUser(s);
  const [range, setRange] = useState(7);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const demoMode = u.email?.endsWith('@skillmesh.demo');

  const loadActivities = async () => {
    setLoading(true);
    setError('');
    try {
      if (demoMode) {
        setActivities(s.activities.filter(activity => activity.userId === u.id));
        return;
      }
      const response = await service.getProfile();
      setActivities(response.profile.activity.map(activity => ({
        id: activity.id,
        type: activity.category,
        duration: activity.minutes,
        loggedAt: activity.loggedAt,
        notes: activity.category === 'Platform login'
          ? 'Signed in to SkillMesh'
          : activity.category.startsWith('Practice: ')
            ? activity.category.slice('Practice: '.length)
            : activity.category,
      })));
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not load your activity history.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivities();
  }, [u.id, demoMode]);

  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const rangeStart = new Date(todayStart);
  rangeStart.setDate(todayStart.getDate() - range + 1);
  const getActivityDate = activity => {
    if (activity.loggedAt) return new Date(activity.loggedAt);
    return parseLocalDate(activity.date);
  };
  const filteredActivities = activities
    .filter(activity => getActivityDate(activity) >= rangeStart && getActivityDate(activity) < new Date(todayStart.getTime() + 86400000))
    .sort((left, right) => getActivityDate(right) - getActivityDate(left));
  const learningActivities = filteredActivities.filter(activity => activity.type !== 'Platform login');
  const activeDayKeys = new Set(activities
    .filter(activity => activity.type !== 'Platform login')
    .map(activity => localDateKey(getActivityDate(activity))));
  const activeDays = [...activeDayKeys].filter(key => {
    const date = parseLocalDate(key);
    return date >= rangeStart && date <= todayStart;
  }).length;
  const totalMinutes = learningActivities.reduce((sum, activity) => sum + (Number(activity.duration) || 0), 0);
  const loginCount = filteredActivities.filter(activity => activity.type === 'Platform login').length;
  const streakStart = activeDayKeys.has(localDateKey(todayStart))
    ? todayStart
    : new Date(todayStart.getTime() - 86400000);
  let currentStreak = 0;
  for (let date = streakStart; activeDayKeys.has(localDateKey(date)); date.setDate(date.getDate() - 1)) {
    currentStreak += 1;
  }
  const dailyActivity = Array.from({ length: range }, (_, index) => {
    const date = new Date(rangeStart);
    date.setDate(rangeStart.getDate() + index);
    const dayActivities = learningActivities.filter(activity => localDateKey(getActivityDate(activity)) === localDateKey(date));
    return {
      day: date.toLocaleDateString(undefined, { weekday: range === 7 ? 'short' : undefined, month: range === 7 ? undefined : 'numeric', day: 'numeric' }),
      minutes: dayActivities.reduce((sum, activity) => sum + (Number(activity.duration) || 0), 0),
      sessions: dayActivities.length,
    };
  });
  const categoryTotals = learningActivities.reduce((totals, activity) => {
    const category = String(activity.type).split(':')[0];
    totals[category] ||= { minutes: 0, sessions: 0 };
    totals[category].minutes += Number(activity.duration) || 0;
    totals[category].sessions += 1;
    return totals;
  }, {});
  const categories = Object.entries(categoryTotals).sort((left, right) => right[1].minutes - left[1].minutes || right[1].sessions - left[1].sessions);
  const visibleActivities = selectedCategory === 'ALL'
    ? filteredActivities
    : filteredActivities.filter(activity => String(activity.type).split(':')[0] === selectedCategory);
  const formatDuration = minutes => `${Math.floor(minutes / 60)}h ${minutes % 60}m`;

  return (
    <div className="workspace-studio activity-observatory">
      <header className="editorial-header editorial-header-dark">
        <div className="editorial-header-copy">
          <span className="editorial-eyebrow"><Activity size={13}/> LEARNING TELEMETRY</span>
          <h1>Activity Observatory</h1>
          <p>Recorded learning cadence, focus output, and workspace sign-ins calibrated across your active window.</p>
        </div>
        <div className="editorial-actions">
          <label className="studio-control-label">
            <span>Window</span>
            <select className="select studio-select-dark" aria-label="Activity date range" value={range} onChange={event => setRange(Number(event.target.value))}>
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
            </select>
          </label>
        </div>
      </header>

      {error && <div className="studio-alert-band" role="alert"><span>{error}</span><Button variant="secondary" onClick={loadActivities}>Retry</Button></div>}
      {loading ? <div className="studio-loading-panel"><p>Loading your activity history...</p></div> : <>
        <section className="metric-ledger" aria-label="Activity summary metrics">
          <div className="metric-ledger-cell">
            <span className="studio-kpi-label"><Activity size={14}/> Learning sessions</span>
            <strong className="studio-kpi-value">{learningActivities.length}</strong>
            <span className="studio-kpi-detail">Recorded sessions and completed tasks</span>
          </div>
          <div className="metric-ledger-cell">
            <span className="studio-kpi-label"><Clock size={14}/> Practice time</span>
            <strong className="studio-kpi-value">{formatDuration(totalMinutes)}</strong>
            <span className="studio-kpi-detail">Quiz time automatically capped</span>
          </div>
          <div className="metric-ledger-cell">
            <span className="studio-kpi-label"><CalendarDays size={14}/> Active days</span>
            <strong className="studio-kpi-value">{activeDays}</strong>
            <span className="studio-kpi-detail">Out of last {range} days</span>
          </div>
          <div className="metric-ledger-cell">
            <span className="studio-kpi-label"><CalendarDays size={14}/> Current streak</span>
            <strong className="studio-kpi-value">{currentStreak} days</strong>
            <span className="studio-kpi-detail">{loginCount} sign-in{loginCount === 1 ? '' : 's'} in range</span>
          </div>
        </section>

        <section className="observatory-split">
          <div className="studio-panel studio-panel-primary">
            <div className="studio-panel-head">
              <div>
                <h2>Learning cadence</h2>
                <p>Daily practice duration paired with completed learning sessions.</p>
              </div>
              <Badge tone="blue">{formatDuration(totalMinutes)}</Badge>
            </div>
            <div className="studio-chart-frame">
              <ResponsiveContainer>
                <ComposedChart data={dailyActivity}>
                  <CartesianGrid vertical={false} stroke="rgba(23, 76, 120, 0.12)"/>
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#475569' }} interval={range === 7 ? 0 : 4}/>
                  <YAxis yAxisId="minutes" tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false} label={{ value: 'Minutes', angle: -90, position: 'insideLeft', fill: '#475569', fontSize: 11 }}/>
                  <YAxis yAxisId="sessions" orientation="right" tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false}/>
                  <Tooltip formatter={(value, name) => [name === 'Practice time' ? `${value} min` : value, name]}/>
                  <Bar yAxisId="minutes" dataKey="minutes" name="Practice time" fill="#2869b4" radius={[5, 5, 0, 0]}/>
                  <Line yAxisId="sessions" type="monotone" dataKey="sessions" name="Completed sessions" stroke="#0b2440" strokeWidth={2.5} dot={{ r: 3.5, fill: '#5aa3ed', stroke: '#0b2440' }}/>
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="studio-panel studio-panel-tint">
            <div className="studio-panel-head">
              <div>
                <h2>Focus tracks</h2>
                <p>Click a track to filter the timeline stream below.</p>
              </div>
              {selectedCategory !== 'ALL' ? (
                <button type="button" className="btn btn-secondary" onClick={() => setSelectedCategory('ALL')}>All tracks</button>
              ) : <Badge>{categories.length} tracks</Badge>}
            </div>
            {categories.length ? (
              <div className="studio-breakdown-list">
                {categories.map(([category, total]) => (
                  <button
                    type="button"
                    className={`studio-breakdown-item studio-breakdown-btn ${selectedCategory === category ? 'is-selected' : ''}`}
                    key={category}
                    onClick={() => setSelectedCategory(current => current === category ? 'ALL' : category)}
                  >
                    <div className="row between" style={{ width: '100%' }}>
                      <strong>{category}</strong>
                      <span className="muted">{total.sessions} session{total.sessions === 1 ? '' : 's'} · {formatDuration(total.minutes)}</span>
                    </div>
                    <div className="progress"><span style={{ width: `${totalMinutes ? Math.max(3, total.minutes / totalMinutes * 100) : total.sessions / learningActivities.length * 100}%` }}/></div>
                  </button>
                ))}
              </div>
            ) : <p className="muted studio-empty-copy">Your category breakdown will appear after you complete a practice task.</p>}
          </div>
        </section>

        <section className="studio-panel">
          <div className="studio-panel-head">
            <div>
              <h2>Event ledger{selectedCategory !== 'ALL' ? ` · ${selectedCategory}` : ''}</h2>
              <p>Chronological stream of learning blocks, assessments, and workspace sign-ins.</p>
            </div>
            <Badge>{visibleActivities.length} events</Badge>
          </div>
          <div className="studio-timeline-list">
            {!visibleActivities.length ? (
              <p className="muted studio-empty-copy">No activity recorded for this filter. Sign-ins and completed practice tasks will appear automatically.</p>
            ) : visibleActivities.map(activity => (
              <div className="studio-timeline-row" key={activity.id}>
                <div className="studio-timeline-main">
                  <Badge tone={activity.type === 'Platform login' ? '' : 'blue'}>{activity.type === 'Platform login' ? 'Sign in' : activity.type.startsWith('Practice: ') ? 'Practice task' : activity.type}</Badge>
                  <strong>{activity.notes}</strong>
                </div>
                <span className="studio-timeline-meta">{getActivityDate(activity).toLocaleString()} · {activity.duration || 0}m</span>
              </div>
            ))}
          </div>
        </section>
        <p className="muted studio-footnote">For completed quizzes, practice time counts while the quiz is visible and is capped at the task’s scheduled duration. Sign-ins are logged as events and do not inflate learning minutes.</p>
      </>}
    </div>
  );
}
function Deadlines() {
  const store = useStore();
  const user = currentUser(store);
  const today = new Date();
  const todayKey = localDateKey(today);
  const [form, setForm] = useState({ title: '', date: todayKey, effort: '1', importance: 'Medium' });
  const [editingId, setEditingId] = useState('');
  const [filter, setFilter] = useState('open');
  const [formError, setFormError] = useState('');

  const deadlines = store.deadlines
    .filter(deadline => deadline.userId === user.id)
    .map(deadline => ({ ...deadline, dateValue: parseLocalDate(deadline.date) }))
    .sort((left, right) => left.dateValue - right.dateValue);
  const openDeadlines = deadlines.filter(deadline => deadline.status !== 'Completed');
  const overdueDeadlines = openDeadlines.filter(deadline => deadline.dateValue < new Date(today.getFullYear(), today.getMonth(), today.getDate()));
  const nextWeek = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);
  const dueSoon = openDeadlines.filter(deadline =>
    deadline.dateValue >= new Date(today.getFullYear(), today.getMonth(), today.getDate())
    && deadline.dateValue < nextWeek
  );
  const dueSoonEffort = dueSoon.reduce((total, deadline) => total + (Number(deadline.effort) || 0), 0);
  const highPriority = openDeadlines.filter(deadline => deadline.importance === 'High').length;
  const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    const dayKey = localDateKey(date);
    const due = openDeadlines.filter(deadline => localDateKey(deadline.dateValue) === dayKey);
    return {
      date,
      key: dayKey,
      label: date.toLocaleDateString(undefined, { weekday: 'short' }),
      dayLabel: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      hours: due.reduce((total, deadline) => total + (Number(deadline.effort) || 0), 0),
      count: due.length,
    };
  });
  const maxHours = Math.max(4, ...weekDays.map(day => day.hours));
  const visibleDeadlines = deadlines.filter(deadline => {
    if (filter === 'completed') return deadline.status === 'Completed';
    if (filter === 'all') return true;
    return deadline.status !== 'Completed';
  });
  const resetForm = () => {
    setForm({ title: '', date: todayKey, effort: '1', importance: 'Medium' });
    setEditingId('');
    setFormError('');
  };
  const saveDeadline = event => {
    event.preventDefault();
    const title = form.title.trim();
    const dueDate = parseLocalDate(form.date);
    const effort = Number(form.effort);
    if (!title) {
      setFormError('Enter a title for this deadline.');
      return;
    }
    if (!form.date || Number.isNaN(dueDate.getTime())) {
      setFormError('Choose a valid due date.');
      return;
    }
    if (!Number.isFinite(effort) || effort <= 0 || effort > 1000) {
      setFormError('Estimated effort must be greater than 0 and no more than 1000 hours.');
      return;
    }
    const values = { title, date: form.date, effort, importance: form.importance };
    if (editingId) {
      store.updateDeadline(editingId, values);
      toast.success('Deadline updated.');
    } else {
      store.addDeadline({ ...values, status: 'Open' });
      toast.success('Deadline added.');
    }
    resetForm();
  };
  const editDeadline = deadline => {
    setEditingId(deadline.id);
    setForm({
      title: deadline.title,
      date: deadline.date,
      effort: String(deadline.effort),
      importance: deadline.importance || 'Medium',
    });
    setFormError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const toggleComplete = deadline => {
    const status = deadline.status === 'Completed' ? 'Open' : 'Completed';
    store.updateDeadline(deadline.id, { status });
    toast.success(status === 'Completed' ? 'Deadline marked complete.' : 'Deadline reopened.');
  };
  const removeDeadline = deadline => {
    store.removeDeadline(deadline.id);
    if (editingId === deadline.id) resetForm();
    toast.success('Deadline removed.');
  };

  const [selectedDayKey, setSelectedDayKey] = useState('');
  useScrollReveal('.deadlines-observatory .spatial-reveal', `${deadlines.length}-${filter}`);
  const dayFilteredDeadlines = selectedDayKey
    ? visibleDeadlines.filter(deadline => localDateKey(deadline.dateValue) === selectedDayKey)
    : visibleDeadlines;

  return (
    <div className="workspace-page deadlines-observatory">
      <section className="spatial-hero-deck">
        <div className="spatial-hero-copy">
          <span className="editorial-eyebrow">CHRONOS / TEMPORAL WORKBENCH</span>
          <h1>Deadlines</h1>
          <p>Spot effort bottlenecks across the coming week, inspect priority vectors in 3D, and schedule deliverables against real capacity.</p>
          <div className="editorial-inline-summary editorial-summary-dark">
            <div><span>Open</span><strong>{openDeadlines.length}</strong></div>
            <div><span>7-day load</span><strong>{Number(dueSoonEffort.toFixed(1))}h</strong></div>
            <div><span>Overdue</span><strong className={overdueDeadlines.length ? 'is-alert' : ''}>{overdueDeadlines.length}</strong></div>
            <div><span>High priority</span><strong>{highPriority}</strong></div>
          </div>
        </div>
        <DeadlineChronosScene
          weekDays={weekDays}
          deadlines={openDeadlines}
          selectedDayKey={selectedDayKey}
          onSelectDay={dayKey => {
            setSelectedDayKey(current => current === dayKey ? '' : dayKey);
            setForm(current => ({ ...current, date: dayKey }));
          }}
        />
      </section>

      <section className="horizon-strip spatial-reveal">
        <div className="horizon-strip-head">
          <div>
            <h2>7-day effort horizon</h2>
            <p>Select any date to filter the deliverables ledger or pre-fill a new deadline date.</p>
          </div>
          {selectedDayKey && <Button variant="secondary" onClick={() => setSelectedDayKey('')}>Show all dates</Button>}
        </div>
        <div className="horizon-day-grid">
          {weekDays.map(day => {
            const intensity = day.hours === 0 ? 0 : Math.min(1, day.hours / maxHours);
            const active = selectedDayKey === day.key;
            return (
              <button
                type="button"
                key={day.key}
                className={`horizon-day-tile ${active ? 'is-selected' : ''}`}
                onClick={() => {
                  setSelectedDayKey(current => current === day.key ? '' : day.key);
                  setForm(current => ({ ...current, date: day.key }));
                }}
              >
                <div className="horizon-day-top">
                  <strong>{day.label}</strong>
                  <span>{day.dayLabel}</span>
                </div>
                <div className="horizon-day-bar"><span style={{ height: `${Math.max(8, intensity * 100)}%` }}/></div>
                <div className="horizon-day-foot">
                  <b>{Number(day.hours.toFixed(1))}h</b>
                  <small>{day.count} due</small>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="deadlines-workbench spatial-reveal">
        <div className="deliverables-ledger">
          <div className="ledger-toolbar">
            <div className="tabs studio-tabs">
              {[['open', 'Open'], ['all', 'All'], ['completed', 'Completed']].map(([key, label]) => (
                <button key={key} type="button" className={`tab ${filter === key ? 'active' : ''}`} onClick={() => setFilter(key)}>{label}</button>
              ))}
            </div>
            <span className="muted">{dayFilteredDeadlines.length} shown</span>
          </div>

          {!dayFilteredDeadlines.length ? (
            <div className="ledger-empty">
              <p className="muted">{filter === 'completed' ? 'No completed deadlines yet.' : 'No deadlines match this view. Add one using the scheduler.'}</p>
            </div>
          ) : (
            <div className="ledger-rows">
              {dayFilteredDeadlines.map(deadline => {
                const isCompleted = deadline.status === 'Completed';
                const isOverdue = !isCompleted && deadline.dateValue < new Date(today.getFullYear(), today.getMonth(), today.getDate());
                return (
                  <div className={`deadline-ledger-row ${isCompleted ? 'is-complete' : ''} ${isOverdue ? 'is-overdue' : ''} priority-${(deadline.importance || 'Medium').toLowerCase()}`} key={deadline.id}>
                    <div className="deadline-ledger-body">
                      <div className="row" style={{ flexWrap: 'wrap' }}>
                        <strong>{deadline.title}</strong>
                        <span className={`ledger-tag ${deadline.importance === 'High' ? 'is-danger' : 'is-accent'}`}>{isCompleted ? 'Completed' : deadline.importance || 'Medium'}</span>
                        {isOverdue && <span className="ledger-tag is-danger">Overdue</span>}
                      </div>
                      <small>{deadline.dateValue.toLocaleDateString()} · {deadline.effort}h estimated effort</small>
                    </div>
                    <div className="row studio-queue-actions">
                      <Button type="button" variant="secondary" onClick={() => toggleComplete(deadline)}>{isCompleted ? 'Reopen' : 'Complete'}</Button>
                      <Button type="button" variant="secondary" onClick={() => editDeadline(deadline)}>Edit</Button>
                      <Button type="button" variant="danger" onClick={() => removeDeadline(deadline)}>Remove</Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <aside className="deadline-composer-rail">
          <div className="composer-navy-head">
            <span>{editingId ? 'MODIFY ITEM' : 'NEW DELIVERABLE'}</span>
            <h2>{editingId ? 'Edit deadline' : 'Schedule deadline'}</h2>
          </div>
          <form onSubmit={saveDeadline} className="composer-body">
            <Field label="Title"><FieldInput value={form.title} onChange={event => setForm(current => ({ ...current, title: event.target.value }))} placeholder="e.g. Submit project proposal" maxLength={160}/></Field>
            <div className="grid grid-2">
              <Field label="Due date"><FieldInput type="date" value={form.date} onChange={event => setForm(current => ({ ...current, date: event.target.value }))}/></Field>
              <Field label="Estimated effort (hours)"><FieldInput type="number" min="0.25" max="1000" step="0.25" value={form.effort} onChange={event => setForm(current => ({ ...current, effort: event.target.value }))}/></Field>
            </div>
            <Field label="Priority"><select className="select" value={form.importance} onChange={event => setForm(current => ({ ...current, importance: event.target.value }))}><option>Low</option><option>Medium</option><option>High</option></select></Field>
            {formError && <p className="studio-form-error" role="alert">{formError}</p>}
            <div className="row">
              <Button type="submit"><Plus size={14}/>{editingId ? 'Save changes' : 'Add deadline'}</Button>
              {editingId && <Button type="button" variant="secondary" onClick={resetForm}>Cancel edit</Button>}
            </div>
          </form>
        </aside>
      </section>
    </div>
  );
}
function Planner() {
  const store = useStore();
  const user = currentUser(store);
  const demoMode = isDemoEmail(user?.email);
  const demoStorageKey = `skillmesh:demo-planner:${user?.id || 'demo'}`;
  const navigate = useNavigate();
  const openedTaskRef = useRef('');
  const quizElapsedSecondsRef = useRef(0);
  const quizVisibleSinceRef = useRef(0);
  const [tasks, setTasks] = useState([]);
  const [profileReadiness, setProfileReadiness] = useState({ skills: [], availability: [] });
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [preparingTaskId, setPreparingTaskId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [activeTaskId, setActiveTaskId] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const activeTask = tasks.find(task => task.id === activeTaskId);

  useScrollReveal('.planner-workbench .spatial-reveal', `${loading}-${tasks.length}-${activeTaskId}-${statusFilter}`);

  useEffect(() => {
    const updateVisibleTime = () => {
      if (document.visibilityState === 'hidden') {
        if (quizVisibleSinceRef.current) {
          quizElapsedSecondsRef.current += (Date.now() - quizVisibleSinceRef.current) / 1000;
          quizVisibleSinceRef.current = 0;
        }
      } else if (activeTaskId && !result && !quizVisibleSinceRef.current) {
        quizVisibleSinceRef.current = Date.now();
      }
    };
    document.addEventListener('visibilitychange', updateVisibleTime);
    updateVisibleTime();
    return () => document.removeEventListener('visibilitychange', updateVisibleTime);
  }, [activeTaskId, result]);

  const loadPlan = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      if (demoMode) {
        let savedTasks = [];
        try { savedTasks = JSON.parse(window.localStorage.getItem(demoStorageKey) || '[]'); } catch { savedTasks = []; }
        setTasks(Array.isArray(savedTasks) ? savedTasks : []);
        setProfileReadiness({
          skills: (user?.skills || []).map(sk => ({ name: sk.name, level: sk.level || 'Intermediate' })),
          availability: [{ dayOfWeek: 1, slot: 'EVENING' }, { dayOfWeek: 3, slot: 'EVENING' }, { dayOfWeek: 5, slot: 'AM' }],
        });
        return;
      }
      const plan = await service.getPracticePlan();
      setTasks(Array.isArray(plan.tasks) ? plan.tasks : []);
      setProfileReadiness({ skills: plan.skills || [], availability: plan.availability || [] });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not load your practice plan.'));
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => { loadPlan(); }, [user?.id, demoMode]);

  useEffect(() => {
    if (!tasks.length) return;
    const taskId = new URLSearchParams(window.location.search).get('task');
    if (taskId && taskId !== openedTaskRef.current && tasks.some(task => task.id === taskId)) {
      openedTaskRef.current = taskId;
      startQuiz(taskId, { skipUrlSync: true });
    }
  }, [tasks]);

  const generatePlan = async () => {
    setGenerating(true);
    setError('');
    try {
      if (demoMode) {
        const skills = user?.skills?.length ? user.skills : [{ name: 'JavaScript', level: 'Intermediate' }];
        const demoTasks = skills.slice(0, 4).map((skill, idx) => {
          const scheduled = new Date(Date.now() + (idx + 1) * 24 * 60 * 60 * 1000);
          const quizItems = createGoalPracticeQuiz({ title: `${skill.name} Practice` });
          return {
            id: `demo-task-${Date.now()}-${idx}`,
            skillName: skill.name,
            title: `${skill.name}: guided verification sprint`,
            objective: `Strengthen ${skill.name} (${skill.level || 'Intermediate'}) through focused problem solving.`,
            duration: 45,
            scheduledFor: scheduled.toISOString(),
            status: 'SCHEDULED',
            generationSource: 'LOCAL',
            hasQuiz: true,
            questions: quizItems.map(q => ({
              type: 'multiple_choice',
              prompt: q.prompt,
              options: q.options,
              _answerIndex: q.answerIndex,
              _explanation: q.explanation,
            })),
            latestAttempt: null,
            attemptCount: 0,
          };
        });
        try { window.localStorage.setItem(demoStorageKey, JSON.stringify(demoTasks)); } catch {}
        setTasks(demoTasks);
        setActiveTaskId('');
        setResult(null);
        toast.success(`Scheduled ${demoTasks.length} skill practice sessions.`);
        return;
      }
      const response = await service.generatePracticePlan(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
      setTasks(Array.isArray(response.tasks) ? response.tasks : []);
      setActiveTaskId('');
      setResult(null);
      navigate('/planner', { replace: true });
      toast.success(`Scheduled ${response.tasks.length} skill practice sessions.`);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not generate your weekly plan.'));
    } finally {
      setGenerating(false);
    }
  };

  const startQuiz = async (taskId, { skipUrlSync = false, retake = false } = {}) => {
    if (!taskId || preparingTaskId === taskId) return;
    setError('');
    setPreparingTaskId(taskId);
    try {
      let targetTask = tasks.find(t => t.id === taskId);
      if (!demoMode) {
        const response = await service.generatePracticeQuiz(taskId);
        targetTask = response.task;
        setTasks(current => current.map(task => task.id === taskId ? targetTask : task));
      }
      const questionCount = targetTask?.questions?.length || 5;
      setActiveTaskId(taskId);
      openedTaskRef.current = taskId;
      if (!skipUrlSync) {
        navigate(`/planner?task=${encodeURIComponent(taskId)}`, { replace: true });
      }
      if (!retake && targetTask?.status === 'COMPLETED' && targetTask?.latestAttempt) {
        setResult({
          score: targetTask.latestAttempt.score,
          feedback: targetTask.latestAttempt.feedback || [],
        });
        setAnswers(Array(questionCount).fill(''));
        quizElapsedSecondsRef.current = 0;
        quizVisibleSinceRef.current = 0;
      } else {
        setResult(null);
        setAnswers(Array(questionCount).fill(''));
        quizElapsedSecondsRef.current = 0;
        quizVisibleSinceRef.current = document.visibilityState === 'visible' ? Date.now() : 0;
      }
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not prepare this quiz.'));
    } finally {
      setPreparingTaskId('');
    }
  };

  const submitQuiz = async event => {
    event.preventDefault();
    const expectedCount = activeTask?.questions?.length || 5;
    if (answers.length !== expectedCount || answers.some(answer => !String(answer).trim())) {
      setError(`Answer all ${expectedCount} questions before submitting.`);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      if (demoMode) {
        const feedback = (activeTask.questions || []).map((q, index) => {
          const correct = Number(answers[index]) === q._answerIndex;
          return {
            questionIndex: index,
            score: correct ? 100 : 0,
            correct,
            explanation: q._explanation || (correct ? 'Correct response.' : 'Review this concept in your notes.'),
          };
        });
        const score = Math.round(feedback.reduce((sum, item) => sum + item.score, 0) / Math.max(feedback.length, 1));
        const submission = { score, feedback };
        const updatedTasks = tasks.map(t => t.id === activeTaskId ? { ...t, status: 'COMPLETED', latestAttempt: submission } : t);
        try { window.localStorage.setItem(demoStorageKey, JSON.stringify(updatedTasks)); } catch {}
        setTasks(updatedTasks);
        setResult(submission);
        toast.success(`Quiz submitted: ${submission.score}% · Demo progress saved.`);
        return;
      }
      const elapsedSeconds = quizElapsedSecondsRef.current
        + (quizVisibleSinceRef.current ? (Date.now() - quizVisibleSinceRef.current) / 1000 : 0);
      const elapsedMinutes = Math.floor(elapsedSeconds / 60);
      const activeMinutes = Math.min(activeTask?.duration || 1440, elapsedMinutes);
      const submission = await service.submitPracticeQuiz(activeTaskId, answers, activeMinutes);
      setResult(submission);
      quizVisibleSinceRef.current = 0;
      quizElapsedSecondsRef.current = 0;
      await loadPlan({ silent: true });
      toast.success(`Quiz submitted: ${submission.score}% · Builder Score updated.`);
      try {
        const profileResponse = await service.getProfile();
        store.updateProfile({
          ...profileResponse.user,
          ...profileResponse.profile,
          profileEvidenceCount: profileResponse.profile.evidence.length,
          quizScore: profileResponse.profile.stats.quizScore,
        });
      } catch {
        setError('Quiz saved, but the latest Builder Score could not be refreshed. Open your profile again to reload it.');
      }
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not submit this quiz.'));
    } finally {
      setSubmitting(false);
    }
  };

  const closeQuiz = () => {
    setActiveTaskId('');
    setResult(null);
    openedTaskRef.current = '';
    quizVisibleSinceRef.current = 0;
    quizElapsedSecondsRef.current = 0;
    navigate('/planner', { replace: true });
  };

  if (loading) return <div className="studio-loading-panel"><p>Loading your saved practice plan...</p></div>;

  const completedTasks = tasks.filter(task => task.status === 'COMPLETED').length;
  const expectedCount = activeTask?.questions?.length || 5;
  const answeredCount = answers.filter(answer => String(answer || '').trim().length > 0).length;
  const visibleTasks = tasks.filter(task => {
    if (statusFilter === 'completed') return task.status === 'COMPLETED';
    if (statusFilter === 'upcoming') return task.status !== 'COMPLETED';
    return true;
  });
  const selectedPreviewTask = activeTask || visibleTasks.find(t => t.status !== 'COMPLETED') || visibleTasks[0] || tasks[0] || null;

  return (
    <div className="workspace-page planner-workbench">
      <section className="spatial-hero-deck">
        <div className="spatial-hero-copy">
          <span className="editorial-eyebrow">ADAPTIVE PRACTICE / MISSION CONTROL</span>
          <h1>Action plan</h1>
          <p>Navigate your weekly skill trajectory in 3D orbit and launch focused verification sprints.</p>
          <div className="editorial-header-controls" style={{ marginTop: 14 }}>
            {tasks.length > 0 && (
              <div className="editorial-inline-summary editorial-summary-dark">
                <div><span>Sessions</span><strong>{tasks.length}</strong></div>
                <div><span>Completed</span><strong>{completedTasks}</strong></div>
                <div><span>Weight</span><strong>25%</strong></div>
              </div>
            )}
            <Button className="studio-cta-light" onClick={generatePlan} disabled={generating || Boolean(preparingTaskId)}>
              {generating ? 'Generating...' : <><CalendarCheck2 size={14}/>{tasks.length ? ' Regenerate week' : ' Generate weekly plan'}</>}
            </Button>
          </div>
        </div>
        <PlannerTrajectoryScene
          tasks={tasks}
          activeTaskId={activeTaskId}
          onSelectTask={taskId => startQuiz(taskId)}
        />
      </section>

      {error && (
        <div className="studio-alert-band" role="alert">
          <span>{error}</span>
          <Button variant="secondary" onClick={() => loadPlan()}>Retry</Button>
        </div>
      )}

      {!tasks.length ? (
        <section className="studio-panel studio-onboarding-card spatial-reveal">
          <h2>{!profileReadiness.skills.length || !profileReadiness.availability.length ? 'Your skills, your schedule' : 'No practice plan scheduled yet'}</h2>
          {!profileReadiness.skills.length || !profileReadiness.availability.length ? (
            <>
              <p>{!profileReadiness.skills.length && !profileReadiness.availability.length ? 'Save at least one skill and select weekly availability in your profile.' : !profileReadiness.skills.length ? 'Save at least one skill in your profile to prepare skill-focused practice.' : 'Select weekly availability in your profile so practice sessions can be scheduled.'}</p>
              <Link className="btn btn-primary" to="/profile">Update profile <ArrowRight size={14}/></Link>
            </>
          ) : (
            <>
              <p>Your profile has {profileReadiness.skills.length} saved skill{profileReadiness.skills.length === 1 ? '' : 's'} and {profileReadiness.availability.length} availability slot{profileReadiness.availability.length === 1 ? '' : 's'} ready to schedule.</p>
              <Button onClick={generatePlan} disabled={generating}>{generating ? 'Generating...' : 'Create this week’s plan'}</Button>
            </>
          )}
        </section>
      ) : (
        <section className="planner-split spatial-reveal">
          <aside className="planner-queue-rail" aria-label="Scheduled practice sessions">
            <div className="planner-queue-head">
              <h2>Weekly sessions</h2>
              <span>{completedTasks}/{tasks.length} done</span>
            </div>
            <div className="planner-filter-tabs" role="tablist" aria-label="Filter sessions">
              {[['all', 'All'], ['upcoming', 'Open'], ['completed', 'Done']].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === key}
                  className={statusFilter === key ? 'is-active' : ''}
                  onClick={() => setStatusFilter(key)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="planner-queue-items">
              {visibleTasks.length === 0 ? (
                <p className="muted" style={{ padding: '14px 16px', margin: 0 }}>No sessions match this filter.</p>
              ) : visibleTasks.map((task, idx) => (
                <button
                  type="button"
                  key={task.id}
                  disabled={Boolean(preparingTaskId)}
                  className={`planner-queue-item ${activeTaskId === task.id ? 'is-active' : ''} ${task.status === 'COMPLETED' ? 'is-done' : ''}`}
                  onClick={() => startQuiz(task.id)}
                >
                  <div className="planner-queue-top">
                    <span className="planner-queue-num">{String(idx + 1).padStart(2, '0')}</span>
                    <strong>{preparingTaskId === task.id ? 'Preparing quiz...' : task.title}</strong>
                  </div>
                  <div className="planner-queue-meta">
                    <span>{task.skillName}</span>
                    <span>{task.status === 'COMPLETED' ? `${task.latestAttempt?.score ?? 0}%` : `${task.duration}m`}</span>
                  </div>
                </button>
              ))}
            </div>
          </aside>

          <div className="planner-stage">
            {activeTask ? (
              <div className="planner-quiz-stage">
                <div className="planner-stage-navy-bar">
                  <div>
                    <span className="studio-eyebrow">VERIFICATION WORKBENCH · {activeTask.skillName}</span>
                    <h2>{activeTask.title}</h2>
                    <p>{activeTask.objective}</p>
                  </div>
                  <div className="row">
                    {!result && <span className="planner-progress-pill">{answeredCount}/{expectedCount} answered</span>}
                    <Button variant="secondary" onClick={closeQuiz}>Close quiz</Button>
                  </div>
                </div>
                {!result ? (
                  <form onSubmit={submitQuiz} className="planner-quiz-form">
                    <div className="quiz-live-track" aria-label={`Quiz completion: ${answeredCount} of ${expectedCount} answered`}>
                      <span style={{ width: `${(answeredCount / expectedCount) * 100}%` }}/>
                    </div>
                    {activeTask.questions?.map((question, index) => (
                      <div className="planner-question-card" key={`${activeTask.id}-${index}`}>
                        <div className="planner-question-head">
                          <span className="planner-question-num">Q{index + 1}</span>
                          <strong>{question.type === 'coding' ? 'Coding practice' : 'Skill check'}</strong>
                        </div>
                        <p className="planner-question-prompt">{question.prompt}</p>
                        {question.type === 'multiple_choice' ? (
                          <div className="planner-options-list">
                            {question.options.map((option, optionIndex) => (
                              <label className={`planner-option ${answers[index] === String(optionIndex) ? 'is-selected' : ''}`} key={optionIndex}>
                                <input type="radio" name={`answer-${index}`} checked={answers[index] === String(optionIndex)} onChange={() => setAnswers(current => current.map((value, answerIndex) => answerIndex === index ? String(optionIndex) : value))}/>
                                <span>{option}</span>
                              </label>
                            ))}
                          </div>
                        ) : (
                          <textarea className="textarea" rows={7} value={answers[index] || ''} onChange={event => setAnswers(current => current.map((value, answerIndex) => answerIndex === index ? event.target.value : value))} placeholder="Write your code or explain your solution."/>
                        )}
                      </div>
                    ))}
                    <p className="muted studio-footnote">{activeTask.generationSource === 'LOCAL' ? 'Local practice grading checks response detail, not code execution. Add a Gemini API key for AI-based rubric grading.' : 'Coding responses are assessed by Gemini against a rubric; code is not executed.'}</p>
                    <div><Button disabled={submitting}>{submitting ? 'Grading...' : 'Submit quiz'}</Button></div>
                  </form>
                ) : (
                  <div className="planner-quiz-result">
                    <div className="planner-score-banner">
                      <div>
                        <span className="studio-eyebrow">VERIFIED ATTEMPT</span>
                        <h3>Score: {result.score}%</h3>
                        <p>Your recent quiz average contributes 25% of your Builder Score.</p>
                      </div>
                      <div className="row">
                        <Button variant="secondary" onClick={() => startQuiz(activeTask.id, { retake: true })}>Retake quiz</Button>
                        <Button onClick={closeQuiz}>Back to plan</Button>
                      </div>
                    </div>
                    <div className="planner-feedback-grid">
                      {result.feedback?.map(item => (
                        <div className="planner-feedback-item" key={item.questionIndex}>
                          <div className="row between"><strong>Question {item.questionIndex + 1}</strong><Badge tone="blue">{item.score}%</Badge></div>
                          <p>{item.explanation}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : selectedPreviewTask && (
              <div className="planner-focus-preview">
                <div className="planner-stage-navy-bar">
                  <div>
                    <span className="studio-eyebrow">NEXT SCHEDULED SESSION · {selectedPreviewTask.skillName}</span>
                    <h2>{selectedPreviewTask.title}</h2>
                    <p>{selectedPreviewTask.objective}</p>
                  </div>
                  <Button className="studio-cta-light" disabled={Boolean(preparingTaskId)} onClick={() => startQuiz(selectedPreviewTask.id)}>
                    {preparingTaskId === selectedPreviewTask.id ? 'Preparing...' : selectedPreviewTask.status === 'COMPLETED' ? 'Review attempt' : selectedPreviewTask.hasQuiz ? 'Start quiz' : 'Prepare quiz'} <ArrowRight size={14}/>
                  </Button>
                </div>
                <div className="planner-preview-grid">
                  <div><span>Scheduled window</span><strong>{new Date(selectedPreviewTask.scheduledFor).toLocaleString()}</strong></div>
                  <div><span>Duration cap</span><strong>{selectedPreviewTask.duration} minutes</strong></div>
                  <div><span>Generation mode</span><strong>{selectedPreviewTask.generationSource === 'LOCAL' ? 'Local rubric templates' : 'AI adapted quiz'}</strong></div>
                  <div><span>Status</span><strong>{selectedPreviewTask.status === 'COMPLETED' ? `Completed · ${selectedPreviewTask.latestAttempt?.score ?? 0}%` : 'Ready to launch'}</strong></div>
                </div>
                <div className="ledger-rows">
                  {visibleTasks.map(task => (
                    <div className="ledger-row" key={task.id}>
                      <div className="ledger-row-main">
                        <span className={`ledger-tag ${task.status === 'COMPLETED' ? 'is-success' : 'is-accent'}`}>{task.skillName}</span>
                        <div>
                          <strong>{task.title}</strong>
                          <p className="muted" style={{ margin: 0 }}>{task.objective}</p>
                        </div>
                      </div>
                      <Button
                        variant={task.status === 'COMPLETED' ? 'secondary' : 'primary'}
                        disabled={Boolean(preparingTaskId)}
                        onClick={() => startQuiz(task.id)}
                      >
                        {preparingTaskId === task.id ? 'Preparing...' : task.status === 'COMPLETED' ? `Result (${task.latestAttempt?.score ?? 0}%)` : task.hasQuiz ? 'Start quiz' : 'Prepare quiz'}
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

function Challenges() {
  const [challenges, setChallenges] = useState([]);
  const [q, setQ] = useState('');
  const [skill, setSkill] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await service.getPublishedChallenges({ search: q, skill });
      setChallenges(response.challenges);
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || 'Could not load published challenges.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [q, skill]);

  const join = async (challenge) => {
    try {
      await service.joinChallenge(challenge.id);
      setChallenges(current => current.map(item => item.id === challenge.id ? { ...item, joined: true, participantCount: item.participantCount + 1 } : item));
      toast.success('Challenge joined');
    } catch (requestError) {
      toast.error(requestError.response?.data?.error?.message || 'Could not join the challenge.');
    }
  };

  const [selectedId, setSelectedId] = useState('');
  const inspected = challenges.find(item => item.id === selectedId) || challenges[0] || null;
  useScrollReveal('.challenges-catalog .spatial-reveal', `${challenges.length}-${inspected?.id || ''}`);

  return (
    <div className="workspace-page challenges-catalog">
      <section className="spatial-hero-deck">
        <div className="spatial-hero-copy">
          <span className="editorial-eyebrow">CHALLENGES / PROGRESSION ARENA</span>
          <h1>Browse challenges</h1>
          <p>Explore hackathon problem arenas, inspect required skill polyhedrons in 3D, and unlock matched squads.</p>
          <div className="catalog-filter-bar" style={{ marginTop: 14 }}>
            <div className="discovery-search-field">
              <Search size={15}/>
              <FieldInput value={q} onChange={e => setQ(e.target.value)} placeholder="Search published challenges"/>
            </div>
            <div className="discovery-search-field">
              <SlidersHorizontal size={15}/>
              <FieldInput value={skill} onChange={e => setSkill(e.target.value)} placeholder="Filter by required skill"/>
            </div>
          </div>
        </div>
        <ChallengeArenaScene challenge={inspected}/>
      </section>

      {inspected && (
        <section className="challenge-path-rail spatial-reveal" aria-label="Challenge progression path">
          {[
            ['01', 'Inspect brief', 'Review team capacity & stack fit', true],
            ['02', 'Join arena', inspected.joined ? 'Enrolled & synced' : 'Reserve participant slot', Boolean(inspected.joined)],
            ['03', 'Match skills', `${inspected.requiredSkills.length} competency targets`, Boolean(inspected.joined)],
            ['04', 'Form squad', 'Invite & enter real-time chat', false],
          ].map(([step, title, meta, unlocked]) => (
            <div className={`challenge-path-step ${unlocked ? 'is-unlocked' : ''}`} key={step}>
              <span>{step}</span>
              <div>
                <strong>{title}</strong>
                <small>{meta}</small>
              </div>
            </div>
          ))}
        </section>
      )}

      {loading ? <div className="studio-loading-panel"><p>Loading published challenges...</p></div> : error ? (
        <div className="studio-alert-band"><p>{error}</p><Button variant="secondary" onClick={load}>Retry</Button></div>
      ) : challenges.length === 0 ? (
        <section className="studio-panel studio-onboarding-card">
          <h2>No published challenges found</h2>
          <p>Organizers have not published a matching challenge yet. Clear your filters or check back soon.</p>
        </section>
      ) : (
        <section className="catalog-split spatial-reveal">
          <div className="catalog-list">
            {challenges.map(c => (
              <article
                key={c.id}
                className={`catalog-row ${inspected?.id === c.id ? 'is-selected' : ''} ${c.joined ? 'is-joined' : ''}`}
                onClick={() => setSelectedId(c.id)}
              >
                <div className="catalog-row-main">
                  <div className="row" style={{ flexWrap: 'wrap' }}>
                    <Badge tone={c.joined ? 'green' : 'blue'}>{c.joined ? 'Joined' : 'Open'}</Badge>
                    <span className="muted">Teams of {c.teamSize}</span>
                    <span className="muted">· Due {new Date(c.deadline).toLocaleDateString()}</span>
                  </div>
                  <h2>{c.title}</h2>
                  <p>{c.description}</p>
                  <div className="discovery-skills">
                    {c.requiredSkills.map(x => <Badge key={x.id}>{x.name}</Badge>)}
                  </div>
                </div>
                <div className="catalog-row-aside">
                  <span className="muted">{c.participantCount} joined · {c.organizer.name}</span>
                  {c.joined ? (
                    <Link className="btn btn-secondary" to={`/challenges/${c.id}/find-teammates`} onClick={event => event.stopPropagation()}>Find teammates <ArrowRight size={13}/></Link>
                  ) : (
                    <Button onClick={event => { event.stopPropagation(); join(c); }}>Join</Button>
                  )}
                </div>
              </article>
            ))}
          </div>

          {inspected && (
            <aside className="catalog-inspector">
              <div className="composer-navy-head">
                <span>CHALLENGE BRIEF</span>
                <h2>{inspected.title}</h2>
                <p>Hosted by {inspected.organizer.name}</p>
              </div>
              <div className="catalog-inspector-body">
                <p>{inspected.description}</p>
                <div className="inspector-meta-grid">
                  <div><span>Team cap</span><strong>{inspected.teamSize} builders</strong></div>
                  <div><span>Registered</span><strong>{inspected.participantCount} students</strong></div>
                  <div><span>Deadline</span><strong>{new Date(inspected.deadline).toLocaleDateString()}</strong></div>
                  <div><span>Status</span><strong>{inspected.joined ? 'Joined' : 'Open'}</strong></div>
                </div>
                <div>
                  <span className="studio-eyebrow studio-eyebrow-dark">REQUIRED CAPABILITIES</span>
                  <div className="discovery-skills" style={{ marginTop: 8 }}>
                    {inspected.requiredSkills.map(x => <Badge tone="blue" key={x.id}>{x.name}</Badge>)}
                  </div>
                </div>
                {inspected.joined ? (
                  <div className="row" style={{ flexWrap: 'wrap' }}>
                    <Link className="btn btn-primary" to={`/challenges/${inspected.id}/find-teammates`}>Find teammates <Users size={14}/></Link>
                    <Link className="btn btn-secondary" to={`/challenges/${inspected.id}/my-team`}>My team</Link>
                  </div>
                ) : (
                  <Button onClick={() => join(inspected)}>Join challenge</Button>
                )}
              </div>
            </aside>
          )}
        </section>
      )}
    </div>
  );
}
function ChallengeDetail() {
  const { id } = useParams(), s = useStore(), u = currentUser(s), c = s.challenges.find(x => x.id === id) || s.challenges[0], joined = c.participants.includes(u.id);
  return (
    <div className="workspace-studio discovery-studio">
      <section className="studio-banner studio-banner-navy">
        <div className="studio-banner-copy">
          <span className="studio-eyebrow"><Compass size={13}/> CHALLENGE BRIEF</span>
          <h1>{c.title}</h1>
          <p>{c.description}</p>
        </div>
        <div className="studio-banner-actions">
          {joined ? <Badge tone="green">Joined</Badge> : <Button className="studio-cta-light" onClick={() => { s.joinChallenge(c.id); toast.success('Challenge joined'); }}>Join challenge</Button>}
        </div>
      </section>
      <div className="discovery-detail-grid">
        <section className="studio-panel studio-panel-primary">
          <div className="studio-panel-head"><div><h2>Challenge brief</h2><p>Required skills and roles are signals for a balanced team, not a ranking of people.</p></div></div>
          <h3>Required skills</h3>
          <div className="row" style={{ flexWrap: 'wrap', marginTop: 8 }}>{c.requiredSkills.map(x => <Badge tone="blue" key={x}>{x}</Badge>)}</div>
          <h3 style={{ marginTop: 18 }}>Team constraints</h3>
          <p className="muted">Up to {c.teamSize} members · deadline {c.deadline}</p>
        </section>
        <aside className="studio-panel studio-panel-navy-accent">
          <span className="studio-eyebrow studio-eyebrow-dark">ALIGNMENT SIGNAL</span>
          <div className="studio-big-stat">78%</div>
          <p>Your profile covers React and UI/UX. Add a data teammate to close the biggest gap.</p>
          <div className="progress"><span style={{ width: '78%' }}/></div>
          <div className="row" style={{ marginTop: 18, flexWrap: 'wrap' }}>
            <Link className="btn btn-primary" to={`/challenges/${c.id}/find-teammates`}>Find teammates <Users size={14}/></Link>
            <Link className="btn btn-secondary" to={`/challenges/${c.id}/my-team`}>My team</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
function LegacyFindTeammates() {
  const { id } = useParams(), s = useStore(), u = currentUser(s), c = s.challenges.find(x => x.id === id) || s.challenges[0], [sent, setSent] = useState(null);
  const people = s.users.filter(x => x.id !== u.id && c.participants.includes(x.id));
  return (
    <div className="workspace-studio discovery-studio">
      <section className="studio-banner studio-banner-navy">
        <div className="studio-banner-copy">
          <span className="studio-eyebrow"><UserPlus size={13}/> TEAMMATE MATCHING</span>
          <h1>Find Teammates</h1>
          <p>{people.length} participants in {c.title}.</p>
        </div>
        <div className="studio-banner-actions"><Badge tone="amber">Human approval required</Badge></div>
      </section>
      <div className="discovery-grid">
        {people.map(p => (
          <article className="discovery-card" key={p.id}>
            <div className="row between">
              <div className="row"><div className="avatar">{initials(p.name)}</div><div><Link className="accent" to={`/students/${p.id}`}><strong>{p.name}</strong></Link><p className="muted">{p.preferredRole}</p></div></div>
              <ScoreBadge user={p}/>
            </div>
            <div className="discovery-skills">{p.skills.slice(0, 3).map(x => <Badge key={x.name}>{x.name}</Badge>)}</div>
            <div className="discovery-card-foot"><span className="muted">78% availability match</span><Button onClick={() => setSent(p)}>Send invite</Button></div>
          </article>
        ))}
      </div>
      {sent && (
        <div className="studio-modal-backdrop">
          <Card className="studio-modal-card">
            <div className="row between"><h2>Invite {sent.name}</h2><button className="btn btn-secondary" onClick={() => setSent(null)}><X size={15}/></button></div>
            <Field label="Role offered"><select className="select"><option>{sent.preferredRole}</option><option>Contributor</option></select></Field>
            <Field label="Message"><textarea className="textarea" defaultValue={`I’d love your ${sent.skills[0]?.name} perspective on this challenge.`}/></Field>
            <div className="row" style={{ justifyContent: 'flex-end' }}><Button variant="secondary" onClick={() => setSent(null)}>Cancel</Button><Button onClick={() => { try { s.sendInvite({ challengeId: c.id, receiverId: sent.id, role: sent.preferredRole, requiredSkills: c.requiredSkills, message: 'Let’s build together.' }); toast.success('Invitation sent'); setSent(null); } catch (e) { toast.error(e.message); } }}>Send invite</Button></div>
          </Card>
        </div>
      )}
    </div>
  );
}
function FindTeammates() {
  const { id } = useParams();
  const [data, setData] = useState(null), [loading, setLoading] = useState(true), [error, setError] = useState('');
  const [selected, setSelected] = useState(null), [message, setMessage] = useState('I would like to invite you to join my team.');
  const [sending, setSending] = useState(false);
  const load = async () => {
    setLoading(true); setError('');
    try { setData(await service.getChallengeTeammates(id)); } catch (requestError) { setError(requestError.response?.data?.error?.message || 'Could not load teammates for this challenge.'); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [id]);
  const sendInvite = async () => {
    setSending(true);
    try {
      await service.sendInvitation(id, { recipientId: selected.id, message });
      toast.success(`Invitation sent to ${selected.name}`);
      setData(current => ({ ...current, candidates: current.candidates.filter(candidate => candidate.id !== selected.id) }));
      setSelected(null);
    } catch (requestError) {
      toast.error(requestError.response?.data?.error?.message || 'Could not send the invitation.');
    } finally {
      setSending(false);
    }
  };
  if (loading) return <div className="studio-loading-panel"><p>Loading teammates...</p></div>;
  if (error) return <div className="studio-alert-band"><p>{error}</p><Button variant="secondary" onClick={load}>Retry</Button></div>;
  const { challenge, candidates } = data;
  return (
    <div className="workspace-studio discovery-studio">
      <header className="editorial-header editorial-header-dark">
        <div className="editorial-header-copy">
          <span className="editorial-eyebrow"><UserPlus size={13}/> SQUAD FORMATION</span>
          <h1>Find Teammates · {challenge.title}</h1>
          <p>{candidates.length} registered participant{candidates.length === 1 ? '' : 's'} currently unassigned and open to joining a squad.</p>
        </div>
        <div className="editorial-meta">
          <span className="studio-banner-pill">Teams of {challenge.teamSize}</span>
          <span className="studio-banner-pill studio-banner-pill-warn">Human approval required</span>
        </div>
      </header>

      <section className="studio-panel studio-panel-tint">
        <div className="row between" style={{ flexWrap: 'wrap' }}>
          <div><strong>Required challenge competencies</strong><p className="muted">Invite participants whose declared skills complement your build plan.</p></div>
          <div className="row" style={{ flexWrap: 'wrap' }}>{challenge.requiredSkills.map(skill => <Badge tone="blue" key={skill.id}>{skill.name}</Badge>)}</div>
        </div>
      </section>

      {candidates.length === 0 ? (
        <section className="studio-panel studio-onboarding-card">
          <h2>No teammates available yet</h2>
          <p>Another student must join this challenge and must not already be assigned to a team to appear here.</p>
        </section>
      ) : (
        <section className="catalog-split spatial-reveal">
          <div className="portfolio-rows">
            {candidates.map(candidate => {
              const isSelected = selected?.id === candidate.id;
              return (
                <article className={`portfolio-row teammate-row ${isSelected ? 'is-selected' : ''}`} key={candidate.id}>
                  <div className="portfolio-row-main">
                    <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
                      <div className="avatar">{initials(candidate.name)}</div>
                      <div>
                        <Link className="accent" to={`/students/${candidate.id}`}><strong>{candidate.name}</strong></Link>
                        <p className="muted" style={{ fontSize: 12 }}>{candidate.headline || 'Student participant'}</p>
                      </div>
                      <Badge tone={candidate.available ? 'green' : 'amber'}>{candidate.available ? 'Available' : 'Unavailable'}</Badge>
                    </div>
                    <div className="discovery-skills">
                      {candidate.skills.slice(0, 5).map(skill => <Badge key={skill.id}>{skill.name} · {skill.proficiency.toLowerCase()}</Badge>)}
                    </div>
                  </div>
                  <div className="portfolio-row-side">
                    <span className="muted">{candidate.available ? `${candidate.weeklyCapacity}h weekly capacity` : 'Currently unavailable'}</span>
                    <Button
                      variant={isSelected ? 'secondary' : 'primary'}
                      disabled={!candidate.available}
                      onClick={() => {
                        setSelected(candidate);
                        setMessage(`I would like to invite you to join my team for ${challenge.title}.`);
                      }}
                    >
                      <Users size={14}/> {isSelected ? 'Selected' : 'Invite'}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>

          <aside className="catalog-inspector">
            {selected ? (
              <>
                <div className="row between">
                  <span className="editorial-eyebrow"><UserPlus size={12}/> INVITATION COMPOSER</span>
                  <button type="button" className="btn btn-secondary" onClick={() => setSelected(null)} aria-label="Close invite composer"><X size={14}/></button>
                </div>
                <h2>Invite {selected.name}</h2>
                <p className="muted">{selected.headline || 'Student participant'} · {selected.weeklyCapacity}h/wk</p>
                <div className="discovery-skills" style={{ marginTop: 12 }}>
                  {selected.skills.map(skill => <Badge key={skill.id}>{skill.name} · {skill.proficiency.toLowerCase()}</Badge>)}
                </div>
                <p className="muted" style={{ marginTop: 14 }}>This invitation will be saved and appear in the student's Received tab.</p>
                <Field label="Invitation message"><textarea className="textarea" value={message} onChange={event => setMessage(event.target.value)}/></Field>
                <div className="row" style={{ marginTop: 14 }}>
                  <Button variant="secondary" onClick={() => setSelected(null)}>Cancel</Button>
                  <Button disabled={sending} onClick={sendInvite}>{sending ? 'Sending...' : 'Send invitation'}</Button>
                </div>
              </>
            ) : (
              <>
                <span className="editorial-eyebrow"><Users size={12}/> INVITATION COMPOSER</span>
                <h2>Select a participant</h2>
                <p className="muted">Choose a candidate from the roster on the left to review their verified capabilities and send a consented squad invitation.</p>
              </>
            )}
          </aside>
        </section>
      )}
    </div>
  );
}

function LegacyInvitations() {
  const s = useStore(), u = currentUser(s), incoming = s.invitations.filter(i => i.receiverId === u.id), getUser = id => s.users.find(x => x.id === id);
  return (
    <div className="workspace-studio collab-studio">
      <section className="studio-banner studio-banner-navy">
        <div className="studio-banner-copy">
          <span className="studio-eyebrow"><UserCheck size={13}/> SQUAD INVITATIONS</span>
          <h1>Invitations</h1>
          <p>Build teams with clear role expectations and explicit mutual consent.</p>
        </div>
      </section>
      <div className="tabs studio-tabs"><button className="tab active">Received ({incoming.length})</button><button className="tab">Sent</button></div>
      <div className="discovery-grid">
        {incoming.map(i => {
          const from = getUser(i.senderId);
          return (
            <article className="discovery-card" key={i.id}>
              <div className="row between">
                <div className="row"><div className="avatar">{initials(from?.name)}</div><div><strong>{from?.name}</strong><p className="muted">{i.role} · {i.createdAt}</p></div></div>
                <Badge tone={i.status === 'Pending' ? 'amber' : i.status === 'Accepted' ? 'green' : 'red'}>{i.status === 'Accepted' ? 'Invitation accepted' : i.status}</Badge>
              </div>
              <p style={{ margin: '12px 0' }}>{i.message}</p>
              {i.status === 'Pending' && <div className="row"><Button onClick={() => { try { s.respondInvite(i.id, 'Accepted'); toast.success('Invitation accepted'); } catch (error) { toast.error(error.message); } }}><Check size={14}/> Accept</Button><Button variant="secondary" onClick={() => s.respondInvite(i.id, 'Declined')}>Decline</Button></div>}
            </article>
          );
        })}
      </div>
    </div>
  );
}

function Invitations() {
  const [data, setData] = useState({ received: [], sent: [] }), [tab, setTab] = useState('received'), [loading, setLoading] = useState(true), [error, setError] = useState('');
  const load = async () => {
    setLoading(true); setError('');
    try {
      const invitations = await service.getInvitations();
      setData(invitations);
      publishPendingInvitationCount(invitations.received);
    } catch (requestError) { setError(requestError.response?.data?.error?.message || 'Could not load invitations.'); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  const respond = async (invitation, status) => {
    try { await service.respondToInvitation(invitation.id, status); toast.success(status === 'ACCEPTED' ? 'Invitation accepted' : 'Invitation rejected'); await load(); } catch (requestError) { toast.error(requestError.response?.data?.error?.message || 'Could not update invitation.'); }
  };
  if (loading) return <div className="studio-loading-panel"><p>Loading invitations...</p></div>;
  if (error) return <div className="studio-alert-band"><p>{error}</p><Button variant="secondary" onClick={load}>Retry</Button></div>;
  const invitations = tab === 'received' ? data.received : data.sent;
  const pendingReceivedCount = data.received.filter(invitation => invitation.status === 'PENDING').length;
  return (
    <div className="workspace-studio collab-studio">
      <header className="editorial-header editorial-header-dark">
        <div className="editorial-header-copy">
          <span className="editorial-eyebrow"><UserCheck size={13}/> CONSENTED TEAM BUILDING</span>
          <h1>Team Invitations</h1>
          <p>Review incoming team requests or monitor outgoing invitations sent across active challenges.</p>
        </div>
        <div className="editorial-meta">
          <span className="studio-banner-pill">{data.received.length} received</span>
          <span className="studio-banner-pill">{data.sent.length} sent</span>
          {pendingReceivedCount > 0 && <span className="studio-banner-pill studio-banner-pill-warn">{pendingReceivedCount} pending</span>}
        </div>
      </header>

      <div className="tabs studio-tabs">
        <button className={`tab ${tab === 'received' ? 'active' : ''}`} onClick={() => setTab('received')}>Received ({data.received.length}) {pendingReceivedCount > 0 && <Badge tone="amber">{pendingReceivedCount} pending</Badge>}</button>
        <button className={`tab ${tab === 'sent' ? 'active' : ''}`} onClick={() => setTab('sent')}>Sent ({data.sent.length})</button>
      </div>

      {invitations.length === 0 ? (
        <section className="studio-panel studio-onboarding-card">
          <h2>No {tab} invitations</h2>
          <p>{tab === 'received' ? 'Invitations from teammates will appear here.' : 'Invitations you send from Find teammates will appear here.'}</p>
        </section>
      ) : (
        <section className="portfolio-rows">
          {invitations.map(invitation => (
            <article className="portfolio-row invitation-ledger-row" key={invitation.id}>
              <div className="portfolio-row-main">
                <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
                  <div className="avatar">{initials(tab === 'received' ? invitation.sender.name : invitation.recipient.name)}</div>
                  <div>
                    <strong>{tab === 'received' ? invitation.sender.name : invitation.recipient.name}</strong>
                    <p className="muted" style={{ fontSize: 12 }}>{invitation.team.challenge.title} · {new Date(invitation.createdAt).toLocaleDateString()}</p>
                  </div>
                  <Badge tone={invitation.status === 'PENDING' ? 'amber' : invitation.status === 'ACCEPTED' ? 'green' : 'red'}>{invitation.status}</Badge>
                </div>
                <p className="discovery-card-desc" style={{ marginTop: 8 }}>{invitation.message || 'Team invitation'}</p>
              </div>
              <div className="portfolio-row-side">
                {tab === 'received' && invitation.status === 'PENDING' && (
                  <div className="row">
                    <Button onClick={() => respond(invitation, 'ACCEPTED')}><Check size={14}/> Accept</Button>
                    <Button variant="secondary" onClick={() => respond(invitation, 'REJECTED')}>Reject</Button>
                  </div>
                )}
                {invitation.status === 'ACCEPTED' && <Link className="btn btn-primary" to={`/challenges/${invitation.team.challenge.id}/my-team`}>Open team & chat <ArrowRight size={14}/></Link>}
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
function LegacyHackathons() { const s = useStore(), u = currentUser(s), teams = s.teams.filter(t => t.members.includes(u.id)); return <div className="workspace-studio collab-studio"><section className="studio-banner studio-banner-navy"><div className="studio-banner-copy"><span className="studio-eyebrow"><Layers size={13}/> HACKATHON ARENA</span><h1>My Hackathons</h1><p>Your active challenge commitments and team health.</p></div></section><div className="discovery-grid">{s.challenges.filter(c => c.participants.includes(u.id)).map(c => { const t = teams.find(x => x.challengeId === c.id); return <article className="discovery-card" key={c.id}><div className="row between"><h2>{c.title}</h2><Badge tone={t?.approval === 'Approved' ? 'green' : 'amber'}>{t ? t.approval : 'No team yet'}</Badge></div><p className="muted">Deadline {c.deadline} · team size {c.teamSize}</p>{t ? <><div className="row" style={{ margin: '14px 0' }}>{t.members.map(id => <div className="avatar" title={s.users.find(x => x.id === id)?.name} key={id}>{initials(s.users.find(x => x.id === id)?.name)}</div>)}</div><div className="row" style={{ flexWrap: 'wrap' }}>{(t.coveredSkills || c.requiredSkills.slice(0, 2)).map(x => <Badge tone="green" key={x}>{x}</Badge>)}{(t.missingSkills || c.requiredSkills.slice(2)).map(x => <Badge tone="red" key={x}>{x}</Badge>)}</div></> : <Link className="btn btn-primary" to={`/challenges/${c.id}/find-teammates`} style={{ marginTop: 14 }}>Find teammates</Link>}</article>; })}</div></div>; }

function Hackathons() {
  const { id: challengeId } = useParams();
  const user = useStore(currentUser);
  const [challenges, setChallenges] = useState([]), [teams, setTeams] = useState([]), [loading, setLoading] = useState(true), [error, setError] = useState('');
  const load = async () => {
    setLoading(true); setError('');
    try {
      const [challengeResponse, teamResponse] = await Promise.all([service.getPublishedChallenges(), service.getMyTeams()]);
      setChallenges(challengeResponse.challenges.filter(challenge => challenge.joined));
      setTeams(teamResponse.teams.filter(team => !challengeId || team.challenge.id === challengeId));
    } catch (requestError) { setError(requestError.response?.data?.error?.message || 'Could not load your teams and hackathons.'); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [challengeId]);
  if (loading) return <div className="studio-loading-panel"><p>Loading your hackathons...</p></div>;
  if (error) return <div className="studio-alert-band"><p>{error}</p><Button variant="secondary" onClick={load}>Retry</Button></div>;
  return (
    <div className="workspace-studio collab-studio">
      <section className="studio-banner studio-banner-navy">
        <div className="studio-banner-copy">
          <span className="studio-eyebrow"><Layers size={13}/> SQUAD COMMAND</span>
          <h1>{challengeId ? 'Challenge Team' : 'My Hackathons & Teams'}</h1>
          <p>Coordinate with confirmed teammates in real-time squad chat with file sharing and track your registered challenges.</p>
        </div>
        <div className="studio-banner-pills">
          <span className="studio-banner-pill">{teams.length} active team{teams.length === 1 ? '' : 's'}</span>
          <span className="studio-banner-pill">{challenges.length} joined challenge{challenges.length === 1 ? '' : 's'}</span>
        </div>
      </section>

      <section className="studio-section-block">
        <div className="studio-section-head">
          <h2>My Teams</h2>
          <Link className="btn btn-secondary" to="/invitations">Manage invitations</Link>
        </div>
        {teams.length === 0 ? (
          <div className="studio-panel studio-onboarding-card">
            <h3>No team memberships yet</h3>
            <p>When you accept an invitation, or a teammate accepts yours, your team and private group chat unlock here.</p>
          </div>
        ) : (
          <div className="hackathon-teams-stack">
            {teams.map(team => (
              <article className="studio-panel hackathon-team-card" key={team.id}>
                <div className="hackathon-team-rail">
                  <div className="row between">
                    <div>
                      <Badge tone="green">{team.status}</Badge>
                      <h3 style={{ marginTop: 10 }}>{team.name}</h3>
                      <p className="muted">{team.challenge.title}</p>
                    </div>
                  </div>
                  <div className="hackathon-roster-block">
                    <span className="studio-eyebrow studio-eyebrow-dark">ROSTER · {team.members.length} MEMBERS</span>
                    <div className="team-roster">
                      {team.members.map(member => (
                        <div className="team-roster-member" key={member.id}>
                          <div className="avatar">{initials(member.name)}</div>
                          <div>
                            <strong>{member.name}{member.id === user?.id ? ' (you)' : ''}</strong>
                            <span>{member.id === team.leaderId ? 'Team lead' : 'Member'}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="hackathon-chat-rail">
                  {team.members.length > 1 ? <TeamChat teamId={team.id}/> : <div className="studio-empty-chat"><MessageSquare size={22}/><p className="muted">Group chat activates once a teammate accepts your invitation.</p></div>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="studio-section-block">
        <div className="studio-section-head">
          <h2>Joined Challenges</h2>
          <Link className="btn btn-secondary" to="/challenges">Browse all challenges</Link>
        </div>
        {challenges.length === 0 ? (
          <div className="studio-panel studio-onboarding-card">
            <p>No joined challenges found.</p>
            <Link className="btn btn-primary" to="/challenges">Browse challenges</Link>
          </div>
        ) : (
          <div className="discovery-grid">
            {challenges.map(challenge => (
              <article className="discovery-card" key={challenge.id}>
                <div className="discovery-card-top"><Badge tone="green">Joined</Badge><span className="muted">Teams of {challenge.teamSize}</span></div>
                <h3>{challenge.title}</h3>
                <p className="discovery-card-desc">{challenge.description}</p>
                <div className="discovery-skills">{challenge.requiredSkills.map(skill => <Badge key={skill.id}>{skill.name}</Badge>)}</div>
                <div className="discovery-card-foot">
                  <span className="muted">Due {new Date(challenge.deadline).toLocaleDateString()}</span>
                  <Link className="btn btn-primary" to={`/challenges/${challenge.id}/find-teammates`}>Find teammates <Users size={14}/></Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function TeamChat({ teamId }) {
  const [messages, setMessages] = useState([]), [body, setBody] = useState(''), [file, setFile] = useState(null), [error, setError] = useState(''), [sending, setSending] = useState(false);
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const response = await service.getTeamChat(teamId);
        if (active) { setMessages(response.messages); setError(''); }
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.error?.message || 'Could not load team chat.');
      }
    };
    refresh();
    const timer = window.setInterval(refresh, 3000);
    return () => { active = false; window.clearInterval(timer); };
  }, [teamId]);
  const send = async (event) => {
    event.preventDefault();
    if (!body.trim() && !file) return;
    setSending(true);
    try {
      const response = file
        ? await service.uploadTeamChatMessage(teamId, body, file)
        : await service.sendTeamChatMessage(teamId, body);
      setMessages(current => [...current, response.message]);
      setBody('');
      setFile(null);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || 'Could not send your message.');
    } finally {
      setSending(false);
    }
  };
  return (
    <div className="team-chat">
      <div className="team-chat-head">
        <div className="row"><MessageSquare size={16}/><h3>Team Group Chat</h3></div>
        <span className="team-chat-live">Live sync · 3s</span>
      </div>
      {error && <p role="alert" className="studio-form-error">{error}</p>}
      <div className="team-chat-messages" aria-live="polite">
        {messages.length === 0 ? <p className="muted">No messages yet. Say hello to your team.</p> : messages.map(message => (
          <div className="team-chat-message" key={message.id}>
            <div className="team-chat-msg-head">
              <strong>{message.sender.name}</strong>
              <span className="muted">{new Date(message.createdAt).toLocaleString()}</span>
            </div>
            {message.body && <p>{message.body}</p>}
            {message.attachments?.map(attachment => (
              <div className="chat-attachment" key={attachment.id}>
                {attachment.mimeType.startsWith('image/') ? <a href={service.getTeamChatAttachmentUrl(attachment.downloadUrl)} target="_blank" rel="noreferrer"><img className="chat-image" src={service.getTeamChatAttachmentUrl(attachment.downloadUrl, true)} alt={attachment.fileName}/></a> : null}
                <a className="chat-attachment-link" href={service.getTeamChatAttachmentUrl(attachment.downloadUrl)} target="_blank" rel="noreferrer" download>
                  <FileText size={16}/><span>{attachment.fileName}<small>{(attachment.size / 1024 / 1024).toFixed(2)} MB</small></span><Download size={14}/>
                </a>
              </div>
            ))}
          </div>
        ))}
      </div>
      <form className="team-chat-form" onSubmit={send}>
        <FieldInput value={body} onChange={event => setBody(event.target.value)} maxLength={2000} aria-label="Message to your team" placeholder="Write a message to your team"/>
        <label className="btn btn-secondary chat-attach-button">
          <Paperclip size={15}/><span>Attach</span>
          <input type="file" accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.gif,.webp" onChange={event => setFile(event.target.files?.[0] || null)} aria-label="Attach a document or image"/>
        </label>
        <Button disabled={sending || (!body.trim() && !file)}><Send size={14}/> {sending ? 'Sending...' : 'Send'}</Button>
      </form>
      {file && <div className="row chat-selected-file"><span className="muted">{file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB</span><button type="button" className="btn btn-secondary" aria-label="Remove attachment" onClick={() => setFile(null)}><X size={13}/></button></div>}
      <p className="muted team-chat-hint">PDF, Word, text, PNG, JPG, GIF, or WEBP · max 10 MB</p>
    </div>
  );
}
function Projects() {
  const s = useStore();
  const [focusedProjectId, setFocusedProjectId] = useState(s.projects[0]?.id || '');
  const focusedProject = s.projects.find(p => p.id === focusedProjectId) || s.projects[0] || null;
  const avgProgress = s.projects.length
    ? Math.round(s.projects.reduce((total, project) => total + (Number(project.progress) || 0), 0) / s.projects.length)
    : 0;
  useScrollReveal('.projects-portfolio .spatial-reveal', `${s.projects.length}-${focusedProject?.id || ''}`);
  return (
    <div className="workspace-page projects-portfolio">
      <section className="spatial-hero-deck">
        <div className="spatial-hero-copy">
          <span className="editorial-eyebrow">BUILD PORTFOLIO / 3D DELIVERY STACK</span>
          <h1>Projects</h1>
          <p>Inspect project execution planes in isometric depth — backlog, active sprints, review gates, and shipped evidence.</p>
          <div className="editorial-header-controls" style={{ marginTop: 14 }}>
            <div className="editorial-inline-summary editorial-summary-dark">
              <div><span>Workspaces</span><strong>{s.projects.length}</strong></div>
              <div><span>Avg progress</span><strong>{avgProgress}%</strong></div>
            </div>
            <Link className="btn studio-cta-light" to="/project-mentor"><Plus size={14}/> New project</Link>
          </div>
        </div>
        <ProjectArchitectureScene project={focusedProject}/>
      </section>

      <section className="project-blueprint-grid spatial-reveal">
        {s.projects.map(p => {
          const totalTasks = Math.max(p.tasks.length, 1);
          const donePct = Math.round((p.tasks.filter(t => t.column === 'Done').length / totalTasks) * 100);
          const activePct = Math.round((p.tasks.filter(t => t.column === 'In Progress' || t.column === 'Review').length / totalTasks) * 100);
          const isFocused = focusedProject?.id === p.id;
          return (
            <article
              className={`project-blueprint-tile ${isFocused ? 'is-focused' : ''}`}
              key={p.id}
              onMouseEnter={() => setFocusedProjectId(p.id)}
              onFocus={() => setFocusedProjectId(p.id)}
            >
              <div className="project-blueprint-top">
                <div className="row" style={{ gap: 8 }}>
                  <Badge tone="green">{p.status}</Badge>
                  <span className="muted">{p.tasks.length} tasks · {p.members.length} members</span>
                </div>
                <strong className="project-progress-label">{p.progress}%</strong>
              </div>
              <h2>{p.name}</h2>
              <p>{p.description}</p>
              <div className="project-stage-stack" aria-label="Task distribution by board column">
                <span className="stage-done" style={{ width: `${donePct}%` }} title={`Done: ${donePct}%`}/>
                <span className="stage-active" style={{ width: `${activePct}%` }} title={`In Progress & Review: ${activePct}%`}/>
              </div>
              <div className="project-blueprint-foot">
                <div className="row" style={{ gap: 6 }}>
                  {p.members.slice(0, 4).map(memberId => {
                    const member = s.users.find(u => u.id === memberId);
                    return member ? <div className="avatar" key={member.id} title={member.name}>{initials(member.name)}</div> : null;
                  })}
                </div>
                <Link className="btn btn-primary" to={`/projects/${p.id}`}>Open workspace <ArrowRight size={14}/></Link>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
function ProjectDetail() {
  const { id } = useParams(), s = useStore(), p = s.projects.find(x => x.id === id) || s.projects[0], cols = ['To Do', 'In Progress', 'Review', 'Done'];
  const [section, setSection] = useState('all');
  return (
    <div className="workspace-studio project-board-studio">
      <section className="studio-banner studio-banner-navy">
        <div className="studio-banner-copy">
          <span className="studio-eyebrow"><FolderKanban size={13}/> PROJECT DELIVERY BOARD</span>
          <h1>{p.name}</h1>
          <p>{p.description}</p>
        </div>
        <div className="studio-banner-pills">
          <span className="studio-banner-pill">{p.progress}% delivered</span>
          <span className="studio-banner-pill">{p.tasks.length} tasks</span>
          <span className="studio-banner-pill">{p.members.length} contributors</span>
        </div>
      </section>

      <div className="tabs studio-tabs">
        {[['all', 'Full workspace'], ['tasks', 'Kanban board'], ['milestones', 'Milestones'], ['members', 'Contributors'], ['evidence', 'Evidence']].map(([key, label]) => (
          <button key={key} type="button" className={`tab ${section === key ? 'active' : ''}`} onClick={() => setSection(key)}>{label}</button>
        ))}
      </div>

      {(section === 'all' || section === 'tasks') && (
        <section className="kanban-board">
          {cols.map(col => (
            <div className="kanban-column" key={col}>
              <div className="kanban-column-head">
                <h3>{col}</h3>
                <Badge tone={col === 'Done' ? 'green' : 'blue'}>{p.tasks.filter(t => t.column === col).length}</Badge>
              </div>
              <div className="kanban-column-body">
                {p.tasks.filter(t => t.column === col).map(t => (
                  <div className="kanban-task" key={t.id}>
                    <div className="row between">
                      <strong>{t.title}</strong>
                      <Badge tone={t.priority === 'High' ? 'red' : ''}>{t.priority}</Badge>
                    </div>
                    <p className="muted">{s.users.find(u => u.id === t.assignee)?.name || 'Unassigned'}</p>
                    <select className="select" value={t.column} onChange={e => s.moveTask(p.id, t.id, e.target.value)} aria-label={`Move ${t.title}`}>{cols.map(c => <option key={c}>{c}</option>)}</select>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {(section === 'all' || section === 'milestones' || section === 'evidence' || section === 'members') && (
        <section className="project-detail-secondary">
          {(section === 'all' || section === 'milestones') && (
            <div className="studio-panel">
              <div className="studio-panel-head"><div><h2>Milestones</h2><p>Delivery checkpoints and completion status.</p></div></div>
              {p.milestones.map(m => (
                <div className="studio-queue-row" key={m.id}>
                  <div><strong>{m.title}</strong><p className="muted">{m.status}</p></div>
                  <Badge tone="blue">{m.progress}%</Badge>
                </div>
              ))}
            </div>
          )}
          {(section === 'all' || section === 'evidence') && (
            <div className="studio-panel">
              <div className="studio-panel-head"><div><h2>Evidence</h2><p>Linked builds, deployments, and repositories.</p></div></div>
              {p.evidence.map(e => (
                <a className="studio-queue-row studio-evidence-link" key={e.id} href={e.url} target="_blank" rel="noreferrer">
                  <strong>{e.label}</strong>
                  <ExternalLink size={15}/>
                </a>
              ))}
            </div>
          )}
          {section === 'members' && (
            <div className="studio-panel">
              <div className="studio-panel-head"><div><h2>Contributors</h2></div></div>
              {p.members.map(memberId => {
                const member = s.users.find(u => u.id === memberId);
                return member ? (
                  <div className="studio-queue-row" key={member.id}>
                    <div className="row"><div className="avatar">{initials(member.name)}</div><div><strong>{member.name}</strong><p className="muted">{member.preferredRole}</p></div></div>
                    <Link className="btn btn-secondary" to={`/students/${member.id}`}>View profile</Link>
                  </div>
                ) : null;
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function Organizer() {
  const store = useStore();
  const user = currentUser(store);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = async () => {
    setLoading(true);
    setError('');
    try {
      let challenges;
      let teams;
      if (isDemoOrganizer(user)) {
        challenges = store.challenges.map(demoChallengeRecord);
        teams = store.teams.map(team => demoOrganizerTeam(team, store));
      } else {
        const [challengeResponse, teamResponse] = await Promise.all([
          service.getOrganizerChallenges(),
          service.getOrganizerTeams(),
        ]);
        challenges = challengeResponse.challenges;
        teams = teamResponse.teams;
      }
      const teamsByChallenge = new Map();
      teams.forEach(team => {
        teamsByChallenge.set(team.challengeId, [...(teamsByChallenge.get(team.challengeId) || []), team]);
      });
      const activeChallenges = challenges.filter(challenge =>
        challenge.status === 'PUBLISHED' && new Date(challenge.deadline) > new Date()
      );
      const participantCount = challenges.reduce((total, challenge) => total + challenge.participantCount, 0);
      const unmatchedCount = challenges.reduce((total, challenge) => {
        const assignedCount = (teamsByChallenge.get(challenge.id) || [])
          .filter(team => team.status !== 'REJECTED')
          .reduce((teamTotal, team) => teamTotal + team.members.length, 0);
        return total + Math.max(0, challenge.participantCount - assignedCount);
      }, 0);
      const recentActivity = [
        ...challenges.map(challenge => ({
          id: `challenge-${challenge.id}`,
          label: `Challenge created: ${challenge.title}`,
          date: challenge.createdAt,
          path: '/organizer/challenges',
        })),
        ...teams.map(team => ({
          id: `team-${team.id}`,
          label: `Team ${team.name} · ${team.status.toLowerCase()}`,
          date: team.createdAt,
          path: team.status === 'APPROVED' ? '/organizer/approved' : '/organizer/teams',
        })),
      ].filter(activity => activity.date)
        .sort((first, second) => new Date(second.date) - new Date(first.date))
        .slice(0, 6);
      setData({
        challenges,
        teams,
        demo: isDemoOrganizer(user),
        activeChallenges,
        participantCount,
        unmatchedCount,
        pendingApprovals: teams.filter(team => ['FORMING', 'SUBMITTED'].includes(team.status)).length,
        recentActivity,
      });
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || 'Could not load organizer dashboard data.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [user?.id, store.challenges, store.teams]);
  return (
    <div className="workspace-page organizer-command">
      <header className="editorial-header editorial-header-dark">
        <div className="editorial-header-copy">
          <span className="studio-eyebrow">ORGANIZER COMMAND</span>
          <h1>Cohort overview</h1>
          <p>Challenge capacity, participant readiness, and active squad approvals across your workspace.</p>
        </div>
        <div className="editorial-header-controls">
          <Link className="btn studio-cta-light" to="/organizer/challenges/new"><Plus size={14}/> Create challenge</Link>
          <Button variant="secondary" onClick={load} disabled={loading}>{loading ? 'Refreshing...' : 'Refresh'}</Button>
        </div>
      </header>

      {error && <div className="studio-alert-band"><p role="alert">{error}</p><Button variant="secondary" onClick={load} disabled={loading}>Retry</Button></div>}
      {loading && !data ? <div className="studio-loading-panel"><p>Loading organizer dashboard...</p></div> : data && <>
        <section className="metric-ledger" aria-label="Organizer command metrics">
          <div><span>Active challenges</span><strong>{data.activeChallenges.length}</strong><small>{data.challenges.length} total created</small></div>
          <div><span>Participants</span><strong>{data.participantCount}</strong><small>Registered across challenges</small></div>
          <div><span>Pending approvals</span><strong>{data.pendingApprovals}</strong><small>Awaiting review</small></div>
          <div><span>Unassigned builders</span><strong>{data.unmatchedCount}</strong><small>Eligible for matching</small></div>
        </section>

        <section className="discovery-detail-grid">
          <div className="observatory-ledger-panel">
            <div className="studio-panel-head">
              <div>
                <h2>{data.demo ? 'Workspace overview' : 'Recent cohort activity'}</h2>
                <p>Latest challenge launches, registrations, and team approval transitions.</p>
              </div>
              <Link className="btn btn-secondary" to="/organizer/challenges">All challenges</Link>
            </div>
            {data.demo && <p className="muted" style={{ marginBottom: 10 }}>Demo data is stored locally in this browser.</p>}
            {data.recentActivity.length ? (
              <div className="ledger-rows">
                {data.recentActivity.map(activity => (
                  <Link className="ledger-row studio-evidence-link" key={activity.id} to={activity.path}>
                    <strong>{activity.label}</strong>
                    <time className="ledger-time">{new Date(activity.date).toLocaleString()}</time>
                  </Link>
                ))}
              </div>
            ) : <p className="muted studio-empty-copy">Activity appears here as you publish challenges and review teams.</p>}
          </div>

          <aside className="deadline-composer-rail">
            <div className="composer-navy-head">
              <span>QUICK DISPATCH</span>
              <h2>Formation &amp; Review</h2>
            </div>
            <div className="composer-body">
              <p className="muted" style={{ marginBottom: 12 }}>Launch automated TeamForge matching or review pending squads.</p>
              <div className="studio-form-stack">
                <Link className="btn btn-primary" to="/organizer/teamforge"><Network size={14}/> Adaptive TeamForge</Link>
                <Link className="btn btn-secondary" to="/organizer/teams"><ShieldCheck size={14}/> Review teams ({data.pendingApprovals})</Link>
                <Link className="btn btn-secondary" to="/organizer/approved"><CheckCircle2 size={14}/> Approved roster</Link>
                <Link className="btn btn-secondary" to="/organizer/participants"><Users size={14}/> Participant directory</Link>
              </div>
            </div>
          </aside>
        </section>
      </>}
    </div>
  );
}
function OrganizerChallenges() {
  const store = useStore();
  const user = currentUser(store);
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setChallenges(isDemoOrganizer(user)
        ? store.challenges.map(demoChallengeRecord)
        : (await service.getOrganizerChallenges()).challenges);
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || 'Could not load your challenges.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [user?.id, store.challenges]);

  return (
    <div className="workspace-page organizer-challenges-page">
      <header className="editorial-header editorial-header-dark">
        <div className="editorial-header-copy">
          <span className="studio-eyebrow">CHALLENGE DIRECTORY</span>
          <h1>Challenges</h1>
          <p>Design skill constraints, publish problem briefs, and route registered participants into balanced teams.</p>
        </div>
        <div className="editorial-header-controls">
          <Link className="btn studio-cta-light" to="/organizer/challenges/new"><Plus size={14}/> Create challenge</Link>
        </div>
      </header>

      {loading ? <div className="studio-loading-panel"><p>Loading challenges...</p></div> : error ? (
        <div className="studio-alert-band"><p>{error}</p><Button variant="secondary" onClick={load}>Retry</Button></div>
      ) : challenges.length === 0 ? (
        <section className="studio-panel studio-onboarding-card">
          <h2>No challenges yet</h2>
          <p>Create your first challenge to start building a participant pool.</p>
          <Link className="btn btn-primary" to="/organizer/challenges/new"><Plus size={14}/> Create challenge</Link>
        </section>
      ) : (
        <section className="portfolio-rows">
          {challenges.map(c => (
            <article className="portfolio-row" key={c.id}>
              <div className="portfolio-row-info">
                <div className="row" style={{ flexWrap: 'wrap' }}>
                  <Badge tone={c.status === 'PUBLISHED' ? 'green' : 'amber'}>{c.status.toLowerCase()}</Badge>
                  <span className="muted">{c.participantCount} participants · Teams of {c.teamSize} · deadline {new Date(c.deadline).toLocaleDateString()}</span>
                </div>
                <h2>{c.title}</h2>
                <p>{c.description}</p>
                <div className="discovery-skills" style={{ marginTop: 8 }}>{c.requiredSkills.map(skill => <Badge key={skill.id}>{skill.name}</Badge>)}</div>
              </div>
              <div className="portfolio-row-action row" style={{ flexWrap: 'wrap' }}>
                <Link className="btn btn-secondary" to={`/organizer/challenges/${c.id}/participants`}>Participants</Link>
                {c.status === 'PUBLISHED' && <Link className="btn btn-secondary" to={`/organizer/challenges/${c.id}/teams`}>Teams</Link>}
                <Link className="btn btn-primary" to={`/organizer/challenges/${c.id}/teamforge`}>Adaptive TeamForge</Link>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}

function ChallengeEditor() {
  const store = useStore();
  const user = currentUser(store);
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', description: '', deadline: '', teamSize: 4, requiredSkills: 'React, Data Analysis, Product' });
  const [saving, setSaving] = useState(false);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minimumDeadline = localDateKey(tomorrow);

  const save = async (publish) => {
    const requiredSkills = [...new Set(form.requiredSkills.split(',').map(skill => skill.trim()).filter(Boolean))];
    const teamSize = Number(form.teamSize);
    if (!form.title.trim() || !form.description.trim() || !form.deadline || requiredSkills.length === 0) {
      toast.error('Complete the title, description, deadline, and at least one required skill.');
      return;
    }
    if (!Number.isInteger(teamSize) || teamSize < 2 || teamSize > 20) {
      toast.error('Team size must be a whole number between 2 and 20.');
      return;
    }
    if (new Date(`${form.deadline}T00:00:00`).getTime() <= Date.now()) {
      toast.error('Choose a deadline in the future.');
      return;
    }
    setSaving(true);
    try {
      const challengeData = { ...form, title: form.title.trim(), description: form.description.trim(), teamSize, requiredSkills };
      const challenge = isDemoOrganizer(user)
        ? store.addChallenge(challengeData)
        : (await service.createChallenge(challengeData)).challenge;
      if (publish) {
        if (isDemoOrganizer(user)) store.updateChallenge(challenge.id, { status: 'PUBLISHED' });
        else await service.publishChallenge(challenge.id);
      }
      toast.success(publish ? 'Challenge published' : 'Challenge saved as draft');
      navigate('/organizer/challenges');
    } catch (requestError) {
      toast.error(requestError.response?.data?.error?.message || requestError.message || 'Could not save the challenge.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="workspace-studio organizer-studio">
      <section className="studio-banner studio-banner-navy">
        <div className="studio-banner-copy">
          <span className="studio-eyebrow"><Plus size={13}/> CHALLENGE AUTHORING</span>
          <h1>Create Challenge</h1>
          <p>Define scope, target skills, deadline, and squad size before saving as draft or publishing live.</p>
        </div>
        <div className="studio-banner-actions">
          <Button variant="secondary" disabled={saving} onClick={() => save(false)}>Save draft</Button>
          <Button className="studio-cta-light" disabled={saving} onClick={() => save(true)}>Publish</Button>
        </div>
      </section>

      <div className="discovery-detail-grid">
        <section className="studio-panel studio-panel-primary studio-form-stack">
          <div className="studio-panel-head"><div><h2>Challenge basics</h2><p>Headline, problem statement, team sizing, and submission cutoff.</p></div></div>
          <Field label="Challenge title"><FieldInput required maxLength="160" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Climate Action Sprint"/></Field>
          <Field label="Description"><textarea className="textarea" required maxLength="5000" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe the problem and the audience."/></Field>
          <div className="grid grid-2">
            <Field label="Deadline"><FieldInput required type="date" min={minimumDeadline} value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })}/></Field>
            <Field label="Team size"><FieldInput required type="number" min="2" max="20" step="1" value={form.teamSize} onChange={e => setForm({ ...form, teamSize: e.target.value })}/></Field>
          </div>
        </section>

        <aside className="studio-panel studio-panel-tint studio-form-stack">
          <div className="studio-panel-head"><div><h2>Skill signal preview</h2><p>Specify weighted capabilities expected in balanced squads.</p></div></div>
          <Field label="Required skills (comma separated)"><FieldInput required value={form.requiredSkills} onChange={e => setForm({ ...form, requiredSkills: e.target.value })} placeholder="React, Product, Data Analysis"/></Field>
          <div className="discovery-skills">
            {form.requiredSkills.split(',').map(skill => skill.trim()).filter(Boolean).map(skill => <Badge tone="blue" key={skill}>{skill}</Badge>)}
          </div>
          <div className="studio-queue-row" style={{ marginTop: 12 }}>
            <div>
              <strong>Publishing visibility</strong>
              <p className="muted">Drafts remain private to organizers. Publishing makes the challenge live for student discovery and registration.</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function isDemoOrganizer(user) {
  return user?.role === 'organizer' && user.email?.endsWith('@skillmesh.demo');
}

function demoChallengeRecord(challenge) {
  return {
    ...challenge,
    status: challenge.status || 'PUBLISHED',
    requiredSkills: (challenge.requiredSkills || []).map(skill =>
      typeof skill === 'string' ? { id: skill, name: skill } : skill
    ),
    participantCount: challenge.participantCount ?? challenge.participants?.length ?? 0,
  };
}

function demoOrganizerTeam(team, store) {
  const challenge = store.challenges.find(item => item.id === team.challengeId);
  return {
    id: team.id,
    name: team.name || `Team ${team.id.slice(-3)}`,
    status: team.status || (team.approval === 'Approved' ? 'APPROVED' : team.approval === 'Rejected' ? 'REJECTED' : 'SUBMITTED'),
    createdAt: team.createdAt || team.approvedAt,
    challengeId: team.challengeId,
    challenge: challenge ? { id: challenge.id, title: challenge.title, deadline: challenge.deadline } : { id: team.challengeId, title: 'Challenge', deadline: '' },
    members: (team.members || []).map(memberId => store.users.find(user => user.id === memberId)).filter(Boolean).map(member => ({
      id: member.id,
      name: member.name,
      skills: (member.skills || []).map(skill => ({ id: skill.name, name: skill.name })),
    })),
  };
}

function evaluateDemoFormationTeam(config, members) {
  const skills = config.requiredSkills.filter(skill => skill.name.trim());
  const requiredRoles = config.requiredRoles || [];
  const totalSkillWeight = skills.reduce((total, skill) => total + skill.weight, 0);
  const memberSkills = new Set(members.flatMap(member =>
    (member.skills || []).map(skill => (typeof skill === 'string' ? skill : skill.name).trim().toLocaleLowerCase())
  ));
  const coveredSkills = skills.filter(skill => memberSkills.has(skill.name.trim().toLocaleLowerCase())).map(skill => skill.name.trim());
  const missingSkills = skills.filter(skill => !memberSkills.has(skill.name.trim().toLocaleLowerCase())).map(skill => skill.name.trim());
  const skillCoverage = totalSkillWeight
    ? skills.filter(skill => memberSkills.has(skill.name.trim().toLocaleLowerCase())).reduce((total, skill) => total + skill.weight, 0) / totalSkillWeight
    : 1;
  const roles = new Set(members.flatMap(member => member.preferredRoles || [member.preferredRole]).filter(Boolean).map(role => role.trim().toLocaleLowerCase()));
  const coveredRoles = requiredRoles.filter(role => roles.has(role.trim().toLocaleLowerCase()));
  const missingRoles = requiredRoles.filter(role => !roles.has(role.trim().toLocaleLowerCase()));
  const roleCoverage = requiredRoles.length ? coveredRoles.length / requiredRoles.length : 1;
  const capacity = members.reduce((total, member) => total + Number(member.weeklyHours || 0), 0);
  const availabilityFit = config.requiredWeeklyCapacity > 0
    ? Math.min(1, capacity / config.requiredWeeklyCapacity)
    : 1;
  const violations = [];
  if (members.length < config.minTeamSize) violations.push(`Team requires at least ${config.minTeamSize} members.`);
  if (members.length > config.maxTeamSize) violations.push(`Team cannot exceed ${config.maxTeamSize} members.`);
  if (missingSkills.length) violations.push(`Missing skills: ${missingSkills.join(', ')}.`);
  if (missingRoles.length) violations.push(`Missing roles: ${missingRoles.join(', ')}.`);
  if (availabilityFit < 1) violations.push('The team does not meet the required weekly capacity.');
  const weights = config.objectiveWeights || { skills: 0.55, roles: 0.2, availability: 0.25 };
  const score = skillCoverage * weights.skills + roleCoverage * weights.roles + availabilityFit * weights.availability;
  return {
    feasible: violations.length === 0,
    score: Math.round(score * 10000) / 100,
    metrics: {
      skillCoverage: Math.round(skillCoverage * 10000) / 100,
      roleCoverage: Math.round(roleCoverage * 10000) / 100,
      availabilityFit: Math.round(availabilityFit * 10000) / 100,
    },
    coveredSkills,
    missingSkills,
    coveredRoles,
    missingRoles,
    violations,
  };
}

function generateDemoFormationAlternatives(challenge, store, config) {
  const assignedMemberIds = new Set(store.teams
    .filter(team => team.challengeId === challenge.id && team.approval !== 'Rejected')
    .flatMap(team => team.members));
  const pool = (challenge.participants || [])
    .filter(memberId => !assignedMemberIds.has(memberId))
    .map(memberId => store.users.find(user => user.id === memberId))
    .filter(Boolean);
  const alternatives = [];
  for (let rank = 1; rank <= 3 && pool.length >= config.minTeamSize; rank += 1) {
    const members = [];
    while (members.length < config.maxTeamSize && pool.length) {
      const best = pool.map(member => ({
        member,
        score: evaluateDemoFormationTeam(config, [...members, member]).score,
      })).sort((left, right) => right.score - left.score || left.member.id.localeCompare(right.member.id))[0];
      members.push(best.member);
      pool.splice(pool.findIndex(member => member.id === best.member.id), 1);
    }
    const result = evaluateDemoFormationTeam(config, members);
    alternatives.push({
      id: `demo-${challenge.id}-${rank}`,
      rank,
      memberIds: members.map(member => member.id),
      score: result.score,
      feasible: result.feasible,
      metrics: result.metrics,
      coveredSkills: result.coveredSkills,
      missingSkills: result.missingSkills,
      missingRoles: result.missingRoles,
      violations: result.violations,
    });
  }
  return alternatives;
}

function OrganizerChallengePicker({ title, subtitle, destination }) {
  const store = useStore();
  const user = currentUser(store);
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setChallenges(isDemoOrganizer(user)
        ? store.challenges.map(demoChallengeRecord)
        : (await service.getOrganizerChallenges()).challenges);
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || 'Could not load your challenges.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [user?.id, store.challenges]);
  return (
    <div className="workspace-studio organizer-studio">
      <section className="studio-banner studio-banner-navy">
        <div className="studio-banner-copy">
          <span className="studio-eyebrow"><Compass size={13}/> SELECT CHALLENGE</span>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
      </section>
      {loading ? <div className="studio-loading-panel"><p>Loading your challenges...</p></div> : error ? (
        <div className="studio-alert-band"><p role="alert">{error}</p><Button variant="secondary" onClick={load}>Retry</Button></div>
      ) : challenges.length ? (
        <section className="discovery-grid">
          {challenges.map(challenge => (
            <article className="discovery-card" key={challenge.id}>
              <div className="discovery-card-top">
                <Badge tone={challenge.status === 'PUBLISHED' ? 'green' : 'amber'}>{challenge.status}</Badge>
                <span className="muted">{challenge.participantCount} participants</span>
              </div>
              <h2>{challenge.title}</h2>
              <p className="discovery-card-desc">{challenge.description}</p>
              <div className="discovery-card-foot">
                <span className="muted">Deadline {new Date(challenge.deadline).toLocaleDateString()}</span>
                <Link className="btn btn-primary" to={destination(challenge.id)}>Open <ArrowRight size={14}/></Link>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <section className="studio-panel studio-onboarding-card">
          <h2>No challenges yet</h2>
          <p>Create a challenge before managing participants or forming teams.</p>
          <Link className="btn btn-primary" to="/organizer/challenges/new"><Plus size={14}/> Create challenge</Link>
        </section>
      )}
    </div>
  );
}

function Participants() {
  const { id } = useParams();
  const store = useStore();
  const user = currentUser(store);
  const [data, setData] = useState(null), [loading, setLoading] = useState(true), [error, setError] = useState('');
  const load = async () => {
    if (!id) return;
    setLoading(true); setError(''); setData(null);
    try {
      if (isDemoOrganizer(user)) {
        const challenge = store.challenges.find(item => item.id === id);
        if (!challenge) throw new Error('Challenge not found in this demo workspace.');
        const participants = (challenge.participants || []).map(participantId => {
          const participant = store.users.find(item => item.id === participantId);
          if (!participant) return null;
          const team = store.teams.find(item => item.challengeId === id && item.approval !== 'Rejected' && item.members.includes(participantId));
          return {
            id: participant.id,
            name: participant.name,
            joinedAt: null,
            skills: participant.skills || [],
            team: team ? { id: team.id, name: team.name || `Team ${team.id.slice(-3)}`, status: team.approval } : null,
            available: !team,
          };
        }).filter(Boolean);
        setData({ challenge: { id: challenge.id, title: challenge.title }, participants });
      } else {
        setData(await service.getChallengeParticipants(id));
      }
    } catch (requestError) { setError(requestError.response?.data?.error?.message || requestError.message || 'Could not load challenge participants.'); } finally { setLoading(false); }
  };
  useEffect(() => { if (id) load(); else setLoading(false); }, [id, user?.id, store.challenges, store.teams]);
  if (!id) return <OrganizerChallengePicker title="Participants" subtitle="Choose one of your challenges to review its participants." destination={challengeId => `/organizer/challenges/${challengeId}/participants`}/>;
  if (error) return <div className="studio-alert-band"><p>{error}</p><Button variant="secondary" onClick={load}>Retry</Button></div>;
  if (loading || !data) return <div className="studio-loading-panel"><p>Loading participants...</p></div>;
  const { challenge, participants } = data;
  return (
    <div className="workspace-studio organizer-studio">
      <section className="studio-banner studio-banner-navy">
        <div className="studio-banner-copy">
          <span className="studio-eyebrow"><Users size={13}/> PARTICIPANT ROSTER</span>
          <h1>Participants · {challenge.title}</h1>
          <p>{participants.length} registered student{participants.length === 1 ? '' : 's'} with declared capabilities and team assignment status.</p>
        </div>
        <div className="studio-banner-actions">
          <Link className="btn studio-cta-light" to={`/organizer/challenges/${challenge.id}/teamforge`}><Network size={14}/> Open TeamForge</Link>
        </div>
      </section>
      {participants.length === 0 ? (
        <section className="studio-panel studio-onboarding-card">
          <h2>No students have joined yet</h2>
          <p>Students who join this published challenge will appear here.</p>
        </section>
      ) : (
        <section className="studio-panel">
          <div className="studio-queue-list">
            {participants.map(participant => (
              <div className="studio-queue-row" key={participant.id}>
                <div className="row">
                  <div className="avatar">{initials(participant.name)}</div>
                  <div>
                    <strong>{participant.name}</strong>
                    <p className="muted">{participant.skills.map(skill => skill.name).join(' · ') || 'No skills added yet'}</p>
                  </div>
                </div>
                <div className="row">
                  <Badge tone={participant.available ? 'green' : 'amber'}>{participant.available ? 'Available' : 'Unavailable'}</Badge>
                  {participant.team ? <Badge tone="blue">{participant.team.name}</Badge> : <Badge tone="green">Available to team</Badge>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
function TeamForgeStudio() {
  const { id } = useParams();
  const store = useStore();
  const user = currentUser(store);
  const [config, setConfig] = useState(null), [run, setRun] = useState(null), [loading, setLoading] = useState(true), [error, setError] = useState(''), [saving, setSaving] = useState(false), [teamName, setTeamName] = useState('TeamForge team');
  const load = async () => {
    if (!id) return;
    setLoading(true); setError(''); setConfig(null); setRun(null);
    try {
      if (isDemoOrganizer(user)) {
        const challenge = store.challenges.find(item => item.id === id);
        if (!challenge) throw new Error('Challenge not found in this demo workspace.');
        setConfig(challenge.formationConfig || {
          minTeamSize: challenge.teamSize,
          maxTeamSize: challenge.teamSize,
          requiredSkills: (challenge.requiredSkills || []).map(skill => ({ name: typeof skill === 'string' ? skill : skill.name, weight: 1 })),
          requiredRoles: challenge.roles || [],
          requiredWeeklyCapacity: 0,
          objectiveWeights: { skills: 0.55, roles: 0.2, availability: 0.25 },
        });
      } else {
        setConfig((await service.getFormationConfig(id)).config);
      }
    } catch (requestError) { setError(requestError.response?.data?.error?.message || requestError.message || 'Could not load formation configuration.'); } finally { setLoading(false); }
  };
  useEffect(() => { if (id) load(); else setLoading(false); }, [id, user?.id, store.challenges]);
  const updateSkill = (index, field, value) => setConfig(current => ({ ...current, requiredSkills: current.requiredSkills.map((skill, skillIndex) => skillIndex === index ? { ...skill, [field]: field === 'weight' ? Number(value) : value } : skill) }));
  const generate = async () => {
    setSaving(true); setError('');
    try {
      if (isDemoOrganizer(user)) {
        const challenge = store.challenges.find(item => item.id === id);
        if (!challenge) throw new Error('Challenge not found in this demo workspace.');
        if (config.minTeamSize > config.maxTeamSize) throw new Error('Maximum team size must be at least the minimum.');
        const alternatives = generateDemoFormationAlternatives(challenge, store, config);
        setRun({ id: `demo-run-${Date.now()}`, status: 'DRAFT', alternatives });
        toast.success(`${alternatives.length} local team arrangement${alternatives.length === 1 ? '' : 's'} generated.`);
      } else {
        const response = await service.generateFormationRun(id, config);
        setRun(response.run);
        toast.success(`${response.run.alternatives.length} feasible alternatives generated`);
      }
    } catch (requestError) { setError(requestError.response?.data?.error?.message || requestError.message || 'Could not generate alternatives.'); } finally { setSaving(false); }
  };
  const approve = async (alternative) => {
    setSaving(true);
    try {
      if (teamName.trim().length < 2) throw new Error('Enter a team name with at least 2 characters.');
      if (isDemoOrganizer(user)) {
        if (!alternative.feasible) throw new Error('Only feasible arrangements can be approved.');
        store.addTeam({
          challengeId: id,
          name: teamName.trim(),
          members: alternative.memberIds,
          approval: 'Approved',
          score: alternative.score,
          coveredSkills: alternative.coveredSkills,
          missingSkills: alternative.missingSkills,
        });
      } else {
        await service.approveFormationAlternative(run.id, { alternativeId: alternative.id, teamName });
      }
      toast.success('Team approved and saved.');
      setRun(current => ({ ...current, status: 'APPROVED' }));
    } catch (requestError) { toast.error(requestError.response?.data?.error?.message || requestError.message || 'Could not approve this team.'); } finally { setSaving(false); }
  };
  const [selectedAltIndex, setSelectedAltIndex] = useState(0);
  if (!id) return <OrganizerChallengePicker title="Adaptive TeamForge" subtitle="Choose a challenge to configure constraints and generate explainable team arrangements." destination={challengeId => `/organizer/challenges/${challengeId}/teamforge`}/>;
  if (error && !config) return <div className="studio-alert-band"><p>{error}</p><Button variant="secondary" onClick={load}>Retry</Button></div>;
  if (loading || !config) return <div className="studio-loading-panel"><p>Loading TeamForge configuration...</p></div>;
  const previewAlt = run?.alternatives?.[selectedAltIndex] || run?.alternatives?.[0] || null;
  const memberLabels = Object.fromEntries(store.users.map(member => [member.id, member.name]));
  return (
    <div className="workspace-page teamforge-studio">
      <section className="teamforge-hero-stage">
        <div className="teamforge-hero-copy">
          <span className="studio-eyebrow">ADAPTIVE CONSTRAINT SOLVER</span>
          <h1>Adaptive TeamForge</h1>
          <p>Tune roster sizing, weekly capacity floors, and weighted capabilities to synthesize explainable squads. Click any generated option below to preview its 3D skill topology.</p>
          <div className="studio-banner-pills" style={{ marginTop: 14 }}>
            <span className="studio-banner-pill">Size {config.minTeamSize}-{config.maxTeamSize}</span>
            <span className="studio-banner-pill">{config.requiredSkills.length} weighted skills</span>
            <span className="studio-banner-pill studio-banner-pill-warn">Human approval required</span>
          </div>
        </div>
        <div className="teamforge-scene-shell">
          <TeamForgeTopologyScene
            skills={config.requiredSkills}
            selectedIds={previewAlt?.memberIds || []}
            memberLabels={memberLabels}
            score={previewAlt?.score ?? null}
          />
        </div>
      </section>

      {error && <div className="studio-alert-band" role="alert"><p>{error}</p></div>}

      <div className="discovery-detail-grid">
        <section className="studio-panel studio-panel-primary studio-form-stack">
          <div className="studio-panel-head"><div><h2>Formation constraints</h2><p>Hard roster limits and skill priority weights evaluated deterministically.</p></div></div>
          <div className="grid grid-2">
            <Field label="Minimum team size"><FieldInput type="number" min="1" max="20" value={config.minTeamSize} onChange={e => setConfig({ ...config, minTeamSize: Number(e.target.value) })}/></Field>
            <Field label="Maximum team size"><FieldInput type="number" min="1" max="20" value={config.maxTeamSize} onChange={e => setConfig({ ...config, maxTeamSize: Number(e.target.value) })}/></Field>
          </div>
          <Field label="Required weekly capacity"><FieldInput type="number" min="0" value={config.requiredWeeklyCapacity} onChange={e => setConfig({ ...config, requiredWeeklyCapacity: Number(e.target.value) })}/></Field>
          <h3>Weighted skills</h3>
          <div className="studio-form-stack">
            {config.requiredSkills.map((skill, index) => (
              <div className="teamforge-skill-row" key={`${skill.name}-${index}`}>
                <FieldInput value={skill.name} aria-label={`Skill ${index + 1}`} onChange={e => updateSkill(index, 'name', e.target.value)}/>
                <FieldInput type="number" min="0.01" max="10" step="0.1" value={skill.weight} aria-label={`Weight for ${skill.name}`} onChange={e => updateSkill(index, 'weight', e.target.value)}/>
              </div>
            ))}
          </div>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={() => setConfig({ ...config, requiredSkills: [...config.requiredSkills, { name: '', weight: 1 }] })}><Plus size={14}/> Add skill</Button>
            <Button onClick={async () => {
              try {
                if (isDemoOrganizer(user)) {
                  if (config.minTeamSize > config.maxTeamSize) throw new Error('Maximum team size must be at least the minimum.');
                  store.updateChallenge(id, { teamSize: config.maxTeamSize, requiredSkills: config.requiredSkills.map(skill => skill.name.trim()).filter(Boolean), formationConfig: config });
                  setRun(null);
                  toast.success('Formation configuration saved.');
                } else {
                  await service.updateFormationConfig(id, config);
                  toast.success('Formation configuration saved.');
                }
              } catch (requestError) {
                toast.error(requestError.response?.data?.error?.message || requestError.message || 'Could not save configuration.');
              }
            }}>Save configuration</Button>
          </div>
        </section>

        <aside className="studio-panel studio-panel-navy-accent studio-form-stack">
          <div className="studio-panel-head"><div><h2>Generate alternatives</h2><p>{isDemoOrganizer(user) ? 'The local demo generator ranks registered participants by required-skill coverage.' : 'Only eligible challenge participants with persisted profiles and skills are considered. Identical input produces deterministic rankings.'}</p></div></div>
          <Field label="Approved team name"><FieldInput value={teamName} onChange={e => setTeamName(e.target.value)}/></Field>
          <Button onClick={generate} disabled={saving}>{saving ? 'Generating...' : <><Network size={14}/> Generate alternatives</>}</Button>
          {run?.alternatives?.length === 0 && <div className="studio-empty-chat">No feasible arrangement was found. Relax a hard constraint or add eligible participants.</div>}
        </aside>
      </div>

      {run?.alternatives?.length > 0 && (
        <section className="studio-panel">
          <div className="studio-panel-head">
            <div>
              <h2>Candidate arrangements</h2>
              <p>Select any candidate row to preview its skill topology in 3D before approving.</p>
            </div>
            <Badge tone="blue">{run.alternatives.length} options</Badge>
          </div>
          <div className="portfolio-rows">
            {run.alternatives.map((alternative, index) => (
              <article
                className={`portfolio-row teamforge-option-row ${selectedAltIndex === index ? 'is-selected' : ''}`}
                key={alternative.id || alternative.rank}
                onClick={() => setSelectedAltIndex(index)}
              >
                <div className="portfolio-row-info">
                  <div className="row">
                    <h3>Option {alternative.rank}</h3>
                    <Badge tone={alternative.feasible ? 'green' : 'red'}>{alternative.feasible ? 'Feasible' : 'Infeasible'}</Badge>
                  </div>
                  <p><strong>Members:</strong> {alternative.memberIds.map(memberId => store.users.find(member => member.id === memberId)?.name || memberId).join(', ')}</p>
                  {alternative.missingSkills?.length > 0 && <small className="muted">Missing skills: {alternative.missingSkills.join(', ')}</small>}
                </div>
                <div className="teamforge-alt-metrics">
                  <div><span className="muted">Score</span><strong>{alternative.score}</strong></div>
                  <div><span className="muted">Skills</span><strong>{alternative.metrics?.skillCoverage ?? alternative.evaluation?.metrics?.skillCoverage}%</strong></div>
                  <div><span className="muted">Availability</span><strong>{alternative.metrics?.availabilityFit ?? alternative.evaluation?.metrics?.availabilityFit}%</strong></div>
                </div>
                <div className="portfolio-row-action">
                  <Button disabled={saving || run.status === 'APPROVED' || !alternative.feasible} onClick={e => { e.stopPropagation(); approve(alternative); }}><Check size={14}/> Approve this arrangement</Button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
function Teams({ approved = false }) {
  const { id } = useParams();
  const store = useStore();
  const user = currentUser(store);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingTeamId, setSavingTeamId] = useState('');
  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setTeams(isDemoOrganizer(user)
        ? store.teams.map(team => demoOrganizerTeam(team, store))
        : (await service.getOrganizerTeams()).teams);
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || 'Could not load teams for your challenges.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [id, user?.id, store.teams]);
  const reviewTeam = async (team, status) => {
    setSavingTeamId(team.id);
    setError('');
    try {
      const nextStatus = isDemoOrganizer(user)
        ? (status === 'APPROVED' ? 'Approved' : 'Rejected')
        : (await service.reviewOrganizerTeam(team.id, status)).team.status;
      if (isDemoOrganizer(user)) store.reviewTeam(team.id, nextStatus);
      setTeams(current => current.map(item => item.id === team.id ? { ...item, status } : item));
      toast.success(status === 'APPROVED' ? 'Team approved.' : 'Team rejected.');
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || 'Could not update team status.');
    } finally {
      setSavingTeamId('');
    }
  };
  const visibleTeams = teams.filter(team =>
    (!id || team.challengeId === id) && (approved ? team.status === 'APPROVED' : ['FORMING', 'SUBMITTED'].includes(team.status))
  );
  if (loading) return <div className="studio-loading-panel"><p>Loading teams...</p></div>;
  return (
    <div className="workspace-studio organizer-studio">
      <header className="editorial-header editorial-header-dark">
        <div className="editorial-header-copy">
          <span className="editorial-eyebrow"><ShieldCheck size={13}/> {approved ? 'CONFIRMED COHORTS' : 'APPROVAL QUEUE'}</span>
          <h1>{approved ? 'Approved Teams' : 'Teams Pending Review'}</h1>
          <p>{approved ? 'Teams cleared and approved across your active challenges.' : 'Inspect team membership and challenge fit before issuing organizer approval.'}</p>
        </div>
        <div className="editorial-actions">
          <Button variant="secondary" onClick={load} disabled={loading}>Refresh</Button>
        </div>
      </header>

      {error && <div className="studio-alert-band"><p role="alert">{error}</p><Button variant="secondary" onClick={load}>Retry</Button></div>}
      {!approved && (
        <div className="studio-advisory-band">
          <ShieldCheck size={16}/>
          <div>
            <strong>Organizer review</strong>
            <span>Only approve a team when its membership and challenge fit have been verified.</span>
          </div>
        </div>
      )}

      {visibleTeams.length === 0 ? (
        <section className="studio-panel studio-onboarding-card">
          <h2>{approved ? 'No approved teams yet' : 'No teams need review'}</h2>
          <p>{approved ? 'Approved teams will be listed here.' : 'Team submissions for your challenges will appear here.'}</p>
          {!id && <Link className="btn btn-primary" to="/organizer/teamforge">Open Adaptive TeamForge</Link>}
        </section>
      ) : (
        <section className="portfolio-rows">
          {visibleTeams.map(team => (
            <article className="portfolio-row team-review-row" key={team.id}>
              <div className="portfolio-row-main">
                <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
                  <Badge tone={team.status === 'APPROVED' ? 'green' : team.status === 'REJECTED' ? 'red' : 'amber'}>{team.status}</Badge>
                  <h2>{team.name}</h2>
                  <span className="muted">· {team.members.length} members</span>
                </div>
                <p className="muted"><Link className="accent" to={`/organizer/challenges/${team.challengeId}/participants`}>{team.challenge.title}</Link></p>
                <div className="studio-queue-list">
                  {team.members.map(member => (
                    <div className="studio-queue-row" key={member.id}>
                      <div className="row"><div className="avatar">{initials(member.name)}</div><strong>{member.name}</strong></div>
                      <span className="muted" style={{ fontSize: 12 }}>{member.skills.map(skill => skill.name).join(' · ') || 'No skills listed'}</span>
                    </div>
                  ))}
                </div>
              </div>
              {['FORMING', 'SUBMITTED'].includes(team.status) && (
                <div className="portfolio-row-side">
                  <div className="row">
                    <Button disabled={Boolean(savingTeamId)} onClick={() => reviewTeam(team, 'APPROVED')}><Check size={14}/>{savingTeamId === team.id ? 'Saving...' : 'Approve team'}</Button>
                    <Button variant="danger" disabled={Boolean(savingTeamId)} onClick={() => reviewTeam(team, 'REJECTED')}>{savingTeamId === team.id ? 'Saving...' : 'Reject'}</Button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
function Startup({ tab = 'overview' }) {
  const s = useStore(), st = s.startups[0], [feedback, setFeedback] = useState('');
  const navTabs = [['Overview', ''], ['Experiments', 'experiments'], ['Feedback', 'feedback'], ['Metrics', 'metrics'], ['Risks', 'risks']];
  const ventureHeader = (
    <>
      <section className="studio-banner studio-banner-navy">
        <div className="studio-banner-copy">
          <span className="studio-eyebrow"><Briefcase size={13}/> VENTURE LAB</span>
          <h1>{st.name}</h1>
          <p>{st.problem}</p>
        </div>
        <div className="studio-banner-pills">
          <span className="studio-banner-pill">{st.stage}</span>
          <span className="studio-banner-pill">11 interviews</span>
          <span className="studio-banner-pill">33 sign-ups</span>
        </div>
      </section>
      <div className="tabs studio-tabs">
        {navTabs.map(([label, slug]) => (
          <Link key={label} className={`tab ${tab === (slug || 'overview') ? 'active' : ''}`} to={slug ? `/startups/s1/${slug}` : '/startups/s1'}>{label}</Link>
        ))}
      </div>
    </>
  );

  if (tab === 'feedback') return (
    <div className="workspace-studio venture-studio">
      {ventureHeader}
      <div className="discovery-detail-grid">
        <section className="studio-panel studio-panel-primary">
          <div className="studio-panel-head">
            <div><h2>Customer feedback</h2><p>Suggestions are hypotheses to test, not proof of business success.</p></div>
            <Button onClick={() => { const themes = analyzeFeedback(st.feedback); toast.success(`${themes.length} themes found`); }}><SlidersHorizontal size={14}/> Analyze feedback</Button>
          </div>
          <Field label="Comment"><textarea className="textarea" value={feedback} onChange={e => setFeedback(e.target.value)} placeholder="What did the customer say?"/></Field>
          <Button onClick={() => { if (feedback) { s.addFeedback(st.id, { comment: feedback, source: 'New interview', consent: true }); setFeedback(''); toast.success('Feedback saved'); } }}>Save comment</Button>
        </section>
        <aside className="studio-panel studio-panel-tint">
          <div className="studio-panel-head"><div><h2>Theme signals</h2><p>Synthesized clusters from recorded customer conversations.</p></div></div>
          {analyzeFeedback(st.feedback).map(t => (
            <div className="studio-queue-row" key={t.label}>
              <div><strong>{t.label}</strong><p className="muted">{t.summary}</p></div>
              <Badge tone="blue">{t.frequency}</Badge>
            </div>
          ))}
        </aside>
      </div>
      <section className="studio-panel">
        <div className="studio-panel-head"><div><h2>Source comments</h2><p>Consent-recorded customer remarks.</p></div></div>
        {st.feedback.map(f => (
          <div className="studio-queue-row" key={f.id}>
            <div><strong>{f.comment}</strong><p className="muted">{f.source}</p></div>
            <Badge tone="green">Consent recorded</Badge>
          </div>
        ))}
      </section>
    </div>
  );

  if (tab === 'experiments') return (
    <div className="workspace-studio venture-studio">
      {ventureHeader}
      <section className="studio-panel">
        <div className="studio-panel-head"><div><h2>Hypotheses &amp; experiments</h2><p>Make assumptions explicit and give them a measurable next step.</p></div></div>
        {st.experiments.map(x => (
          <div className="studio-queue-row" key={x.id}>
            <div><strong>{x.hypothesis}</strong><p className="muted">{x.method} · {x.audience} · success: {x.metric}</p></div>
            <Badge tone={x.status === 'validated' ? 'green' : x.status === 'running' ? 'blue' : 'amber'}>{x.status}</Badge>
          </div>
        ))}
      </section>
    </div>
  );

  if (tab === 'metrics') return (
    <div className="workspace-studio venture-studio">
      {ventureHeader}
      <section className="studio-panel">
        <div className="studio-panel-head"><div><h2>Traction metrics</h2><p>A small, honest evidence base beats vanity metrics.</p></div></div>
        <div className="studio-chart-frame">
          <ResponsiveContainer>
            <LineChart data={st.metrics}>
              <CartesianGrid stroke="rgba(23, 76, 120, 0.12)"/>
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#475569' }}/>
              <YAxis tick={{ fontSize: 11, fill: '#475569' }}/>
              <Tooltip/>
              <Line type="monotone" dataKey="signups" stroke="#2869b4" strokeWidth={3} dot={{ r: 3.5, fill: '#2869b4' }}/>
              <Line type="monotone" dataKey="repeat" stroke="#15803d" strokeWidth={2.5} dot={{ r: 3, fill: '#15803d' }}/>
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );

  if (tab === 'risks') return (
    <div className="workspace-studio venture-studio">
      {ventureHeader}
      <section className="studio-panel">
        <div className="studio-panel-head"><div><h2>Risk register</h2><p>Make uncertainty visible while there is still time to act.</p></div></div>
        {st.risks.map(r => (
          <div className="studio-queue-row" key={r.id}>
            <div><strong>{r.title}</strong><p className="muted">Owner {r.owner} · {r.mitigation}</p></div>
            <Badge tone="red">L{r.likelihood} · I{r.impact}</Badge>
          </div>
        ))}
      </section>
    </div>
  );

  return (
    <div className="workspace-studio venture-studio">
      {ventureHeader}
      <section className="studio-kpi-strip">
        <div className="studio-kpi-cell"><span className="studio-kpi-label"><Users size={14}/> Interviews</span><strong className="studio-kpi-value">11</strong><span className="studio-kpi-detail">8 this month</span></div>
        <div className="studio-kpi-cell"><span className="studio-kpi-label"><BarChart3 size={14}/> Sign-ups</span><strong className="studio-kpi-value">33</strong><span className="studio-kpi-detail">+58% week over week</span></div>
        <div className="studio-kpi-cell"><span className="studio-kpi-label"><Compass size={14}/> Next experiment</span><strong className="studio-kpi-value">Trust</strong><span className="studio-kpi-detail">Verify condition photos</span></div>
      </section>
      <section className="discovery-detail-grid">
        <div className="studio-panel studio-panel-primary">
          <h2>Suggested next step</h2>
          <p className="muted" style={{ margin: '10px 0 18px' }}>Run a 5-person test of verified condition photos and measure whether trust language increases checkout intent.</p>
          <Link className="btn btn-primary" to="/startups/s1/experiments">Open experiments <ArrowRight size={14}/></Link>
        </div>
        <div className="studio-panel studio-panel-tint">
          <h2>Workspace modules</h2>
          <p className="muted" style={{ margin: '8px 0 14px' }}>Jump directly into an experiment track, customer notes, or traction log.</p>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            {[['Experiments', 'experiments'], ['Feedback', 'feedback'], ['Metrics', 'metrics'], ['Risks', 'risks']].map(x => <Link className="btn btn-secondary" to={`/startups/s1/${x[1]}`} key={x[1]}>{x[0]}</Link>)}
          </div>
        </div>
      </section>
    </div>
  );
}
function Notifications() {
  const store = useStore();
  const user = currentUser(store);
  const navigate = useNavigate();
  const [serverNotifications, setServerNotifications] = useState([]);
  const [error, setError] = useState('');
  const notifications = useMemo(() => [
    ...store.notifications.filter(notification => notification.userId === user?.id),
    ...serverNotifications,
  ], [store.notifications, serverNotifications, user?.id]);
  const load = async () => {
    if (isDemoOrganizer(user)) {
      setServerNotifications([]);
      setError('');
      return;
    }
    try {
      const response = await service.getNotifications();
      setServerNotifications(response.notifications);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || 'Could not load notifications.');
    }
  };
  useEffect(() => {
    load();
    const timer = window.setInterval(load, 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const openNotification = async notification => {
    try {
      if (!notification.read && notification.practiceTaskId) {
        await service.markNotificationRead(notification.id);
      } else if (!notification.read) {
        store.markNotificationRead(notification.id);
      }
      if (notification.practiceTaskId) {
        navigate(`/planner?task=${encodeURIComponent(notification.practiceTaskId)}`);
      } else {
        await load();
      }
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || 'Could not open this notification.');
    }
  };
  const unreadCount = notifications.filter(item => !item.read).length;
  return (
    <div className="workspace-page notifications-ledger">
      <header className="editorial-header">
        <div className="editorial-header-copy">
          <span className="editorial-kicker">SIGNALS / REMINDERS</span>
          <h1>Notifications</h1>
          <p>Invites, organizer decisions, and scheduled skill-practice reminders.</p>
        </div>
        <div className="editorial-inline-summary">
          <div><span>Total</span><strong>{notifications.length}</strong></div>
          <div><span>Unread</span><strong>{unreadCount}</strong></div>
        </div>
      </header>
      {error && <div className="studio-alert-band" role="alert"><p>{error}</p></div>}
      <section className="ledger-rows">
        {notifications.length === 0 && !error && <p className="muted studio-empty-copy">No notifications yet. Generate a practice plan to schedule skill reminders.</p>}
        {notifications.map(notification => {
          const scheduled = notification.scheduledFor && new Date(notification.scheduledFor) > new Date();
          return (
            <div className={`deadline-ledger-row ${notification.read ? 'is-complete' : 'priority-high'}`} key={notification.id}>
              <div className="deadline-ledger-body">
                <div className="row" style={{ flexWrap: 'wrap' }}>
                  <strong>{notification.title}</strong>
                  {!notification.read && !scheduled && <span className="ledger-tag is-accent">Unread</span>}
                  {scheduled && <span className="ledger-tag is-muted">Scheduled</span>}
                </div>
                <p style={{ margin: '4px 0' }}>{notification.body}</p>
                <small>{scheduled ? 'Scheduled for ' : ''}{new Date(notification.scheduledFor || notification.createdAt).toLocaleString()}</small>
              </div>
              {!scheduled && (notification.practiceTaskId || !notification.read) && (
                <Button variant="secondary" onClick={() => openNotification(notification)}>{notification.practiceTaskId ? 'Open practice' : 'Mark read'}</Button>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
function Settings() {
  const store = useStore();
  const user = currentUser(store);
  const navigate = useNavigate();
  const [account, setAccount] = useState({ name: user?.name || '', email: user?.email || '' });
  useEffect(() => setAccount({ name: user?.name || '', email: user?.email || '' }), [user?.id, user?.name, user?.email]);
  const preferences = store.preferences || { showNotificationBadge: true };
  const saveAccount = event => {
    event.preventDefault();
    const name = account.name.trim();
    const email = account.email.trim();
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Enter a name and a valid email address.');
      return;
    }
    store.updateProfile({ name, email });
    toast.success('Account details saved on this device.');
  };
  const demoAccount = user?.email?.endsWith('@skillmesh.demo');
  return (
    <div className="workspace-studio settings-studio">
      <section className="studio-banner studio-banner-navy">
        <div className="studio-banner-copy">
          <span className="studio-eyebrow"><SettingsIcon size={13}/> SYSTEM PREFERENCES</span>
          <h1>Workspace Settings</h1>
          <p>Manage account identity details, visual theme controls, notification indicators, and session state.</p>
        </div>
        <div className="studio-banner-pills">
          <span className="studio-banner-pill">{user?.role} account</span>
          <span className="studio-banner-pill">{store.theme === 'dark' ? 'Dark theme' : 'Light theme'}</span>
        </div>
      </section>

      <div className="discovery-detail-grid">
        <section className="studio-panel studio-panel-primary">
          <div className="studio-panel-head"><div><h2>Account identity</h2><p>Display details cached for your browser workspace session.</p></div></div>
          <form onSubmit={saveAccount} className="studio-form-stack">
            <Field label="Name"><FieldInput required value={account.name} onChange={event => setAccount(current => ({ ...current, name: event.target.value }))}/></Field>
            <Field label="Email"><FieldInput required type="email" value={account.email} onChange={event => setAccount(current => ({ ...current, email: event.target.value }))}/></Field>
            <div className="row"><Button type="submit">Save changes</Button></div>
          </form>
        </section>

        <section className="studio-panel studio-panel-tint">
          <div className="studio-panel-head"><div><h2>Preferences</h2><p>Appearance and alert controls.</p></div></div>
          <div className="studio-queue-list">
            <div className="studio-queue-row">
              <div><strong>Theme</strong><p className="muted">Switch between crisp light and slate dark mode.</p></div>
              <Button variant="secondary" onClick={store.toggleTheme}>{store.theme === 'light' ? <Moon size={14}/> : <Sun size={14}/>} {store.theme}</Button>
            </div>
            <label className="studio-queue-row settings-toggle-row">
              <div><strong>Show unread notification count in header</strong><p className="muted">Display live badge indicator in the top toolbar.</p></div>
              <input type="checkbox" checked={preferences.showNotificationBadge !== false} onChange={event => store.updatePreferences({ showNotificationBadge: event.target.checked })}/>
            </label>
            <div className="studio-queue-row">
              <div><strong>Email delivery</strong><p className="muted">In-app notifications remain available from Notifications.</p></div>
              <Badge>Not configured</Badge>
            </div>
          </div>
        </section>
      </div>

      <section className="studio-panel settings-session-panel">
        <div className="row between" style={{ flexWrap: 'wrap' }}>
          <div>
            <h2>Session controls</h2>
            {demoAccount ? <p className="muted">Demo data is stored locally in this browser. Reset restores the fictional seed data.</p> : <p className="muted">Sign out cleanly to switch workspace accounts.</p>}
          </div>
          <div className="row">
            {demoAccount && <Button variant="secondary" onClick={() => { store.resetDemo(); toast.success('Demo data reset'); }}>Reset demo data</Button>}
            <Button variant="danger" onClick={async () => { if (user && !isDemoEmail(user.email)) { try { await service.logout(); } catch {} } store.logout(); navigate('/login', { replace: true }); }}><LogOut size={14}/> Log out</Button>
          </div>
        </div>
      </section>
    </div>
  );
}
function SimpleGuard({ roles, children }) {
  const s = useStore(), u = currentUser(s);
  if (!u) return <Navigate to="/login"/>;
  if (roles && !roles.includes(u.role)) {
    return (
      <Page>
        <div className="workspace-studio status-studio">
          <section className="studio-banner studio-banner-navy">
            <div className="studio-banner-copy">
              <span className="studio-eyebrow"><ShieldCheck size={13}/> ROLE GUARD</span>
              <h1>403 · Access restricted</h1>
              <p>This workspace is calibrated for another role ({roles.join(' / ')}). Return to your own workspace home.</p>
            </div>
            <div className="studio-banner-actions">
              <Link className="btn studio-cta-light" to="/dashboard">Return to dashboard <ArrowRight size={14}/></Link>
            </div>
          </section>
        </div>
      </Page>
    );
  }
  return children;
}
function Page({children}) { return <Shell>{children}</Shell>; }
function StudentProfileRoute() { const { id } = useParams(); return <Page><Profile viewId={id}/></Page>; }
function StartupRoute() { const { tab } = useParams(); return <Page><Startup tab={tab}/></Page>; }
function DashboardRedirect() {
  const user = currentUser(useStore());
  return <Navigate replace to={user?.role === 'mentor' ? '/mentor' : user?.role === 'organizer' ? '/organizer' : '/dashboard'}/>;
}

function App() {
  const store = useStore();
  const user = currentUser(store);
  const navigate = useNavigate();

  useEffect(() => {
    const handleUnauthorized = () => {
      const current = currentUser(useStore.getState());
      if (current && !isDemoEmail(current.email)) {
        useStore.getState().logout();
        navigate('/login', { replace: true });
      }
    };
    window.addEventListener(authUnauthorizedEvent, handleUnauthorized);
    return () => window.removeEventListener(authUnauthorizedEvent, handleUnauthorized);
  }, [navigate]);

  useEffect(() => {
    let active = true;
    const syncSession = async () => {
      const current = currentUser(useStore.getState());
      if (current && isDemoEmail(current.email)) return;
      try {
        const res = await service.getCurrentUser();
        if (active && res?.user?.id) {
          useStore.getState().setAuthenticatedUser(res.user);
        }
      } catch (error) {
        if (active && error?.response?.status === 401 && current && !isDemoEmail(current.email)) {
          useStore.getState().logout();
        }
      }
    };
    syncSession();
    return () => { active = false; };
  }, [user?.id]);

  return <Routes>
    <Route path="/" element={<Landing/>}/>
    <Route path="/login" element={<Auth/>}/>
    <Route path="/register" element={<Auth register/>}/>
    <Route path="/dashboarb" element={<DashboardRedirect/>}/>
    <Route path="/dashboard" element={<SimpleGuard roles={['student','organizer','mentor']}><Page><Dashboard/></Page></SimpleGuard>}/>
    <Route path="/profile" element={<SimpleGuard roles={['student']}><Page><Profile/></Page></SimpleGuard>}/>
    <Route path="/resumes" element={<SimpleGuard roles={['student']}><Page><StudentResumeWorkspace/></Page></SimpleGuard>}/>
    <Route path="/project-mentor" element={<SimpleGuard roles={['student']}><Page><ProjectMentor/></Page></SimpleGuard>}/>
    <Route path="/students/:id" element={<SimpleGuard roles={['student','organizer','mentor']}><StudentProfileRoute/></SimpleGuard>}/>
    <Route path="/goals" element={<SimpleGuard roles={['student']}><Page><Goals/></Page></SimpleGuard>}/>
    <Route path="/activities" element={<SimpleGuard roles={['student']}><Page><Activities/></Page></SimpleGuard>}/>
    <Route path="/coding-practice" element={<SimpleGuard roles={['student']}><Page><CodingPractice/></Page></SimpleGuard>}/>
    <Route path="/deadlines" element={<SimpleGuard roles={['student']}><Page><Deadlines/></Page></SimpleGuard>}/>
    <Route path="/planner" element={<SimpleGuard roles={['student']}><Page><Planner/></Page></SimpleGuard>}/>
    <Route path="/challenges" element={<SimpleGuard roles={['student']}><Page><Challenges/></Page></SimpleGuard>}/>
    <Route path="/challenges/:id" element={<SimpleGuard roles={['student']}><Page><ChallengeDetail/></Page></SimpleGuard>}/>
    <Route path="/challenges/:id/find-teammates" element={<SimpleGuard roles={['student']}><Page><FindTeammates/></Page></SimpleGuard>}/>
    <Route path="/challenges/:id/my-team" element={<SimpleGuard roles={['student']}><Page><Hackathons/></Page></SimpleGuard>}/>
    <Route path="/invitations" element={<SimpleGuard roles={['student']}><Page><Invitations/></Page></SimpleGuard>}/>
    <Route path="/hackathons" element={<SimpleGuard roles={['student']}><Page><Hackathons/></Page></SimpleGuard>}/>
    <Route path="/mentor-sessions" element={<SimpleGuard roles={['student']}><Page><StudentMentorSessions/></Page></SimpleGuard>}/>
    <Route path="/project-ideas" element={<SimpleGuard roles={['student']}><Page><StudentProjectIdeas/></Page></SimpleGuard>}/>
    <Route path="/projects" element={<SimpleGuard roles={['student','mentor']}><Page><Projects/></Page></SimpleGuard>}/>
    <Route path="/projects/:id" element={<SimpleGuard roles={['student','mentor']}><Page><ProjectDetail/></Page></SimpleGuard>}/>
    <Route path="/startups/:id" element={<SimpleGuard roles={['student','mentor']}><Page><Startup/></Page></SimpleGuard>}/>
    <Route path="/startups/:id/:tab" element={<SimpleGuard roles={['student','mentor']}><StartupRoute/></SimpleGuard>}/>
    <Route path="/notifications" element={<SimpleGuard roles={['student','organizer','mentor']}><Page><Notifications/></Page></SimpleGuard>}/>
    <Route path="/settings" element={<SimpleGuard roles={['student','organizer','mentor']}><Page><Settings/></Page></SimpleGuard>}/>
    <Route path="/organizer" element={<SimpleGuard roles={['organizer']}><Page><Organizer/></Page></SimpleGuard>}/>
    <Route path="/organizer/challenges" element={<SimpleGuard roles={['organizer']}><Page><OrganizerChallenges/></Page></SimpleGuard>}/>
    <Route path="/organizer/challenges/new" element={<SimpleGuard roles={['organizer']}><Page><ChallengeEditor/></Page></SimpleGuard>}/>
    <Route path="/organizer/challenges/:id/edit" element={<SimpleGuard roles={['organizer']}><Page><ChallengeEditor/></Page></SimpleGuard>}/>
    <Route path="/organizer/participants" element={<SimpleGuard roles={['organizer']}><Page><Participants/></Page></SimpleGuard>}/>
    <Route path="/organizer/teams" element={<SimpleGuard roles={['organizer']}><Page><Teams/></Page></SimpleGuard>}/>
    <Route path="/organizer/teamforge" element={<SimpleGuard roles={['organizer']}><Page><TeamForgeStudio/></Page></SimpleGuard>}/>
    <Route path="/organizer/approved" element={<SimpleGuard roles={['organizer']}><Page><Teams approved/></Page></SimpleGuard>}/>
    <Route path="/organizer/challenges/:id/participants" element={<SimpleGuard roles={['organizer']}><Page><Participants/></Page></SimpleGuard>}/>
    <Route path="/organizer/challenges/:id/teams" element={<SimpleGuard roles={['organizer']}><Page><Teams/></Page></SimpleGuard>}/>
    <Route path="/organizer/challenges/:id/teamforge" element={<SimpleGuard roles={['organizer']}><Page><TeamForgeStudio/></Page></SimpleGuard>}/>
    <Route path="/organizer/challenges/:id/approved" element={<SimpleGuard roles={['organizer']}><Page><Teams approved/></Page></SimpleGuard>}/>
    <Route path="/mentor" element={<SimpleGuard roles={['mentor']}><Page><MentorDashboard/></Page></SimpleGuard>}/>
    <Route path="/mentor/resumes" element={<SimpleGuard roles={['mentor']}><Page><MentorResumeStudents/></Page></SimpleGuard>}/>
    <Route path="/mentor/sessions" element={<SimpleGuard roles={['mentor']}><Page><MentorSessions/></Page></SimpleGuard>}/>
    <Route path="/mentor/sessions/:id/meeting" element={<SimpleGuard roles={['mentor']}><Page><MeetingRoom/></Page></SimpleGuard>}/>
    <Route path="/meet/sessions/:id" element={<SimpleGuard roles={['student']}><Page><MeetingRoom/></Page></SimpleGuard>}/>
    <Route path="/mentor/projects" element={<SimpleGuard roles={['mentor']}><Page><MentorProjects/></Page></SimpleGuard>}/>
    <Route path="/mentor/leaderboard" element={<SimpleGuard roles={['mentor']}><Page><MentorLeaderboard/></Page></SimpleGuard>}/>
    <Route path="*" element={<Page><div className="workspace-studio status-studio"><section className="studio-banner studio-banner-navy"><div className="studio-banner-copy"><span className="studio-eyebrow"><Compass size={13}/> ROUTE NOT FOUND</span><h1>404 · Page not found</h1><p>This route does not match an active workspace view. Pick any destination from the sidebar.</p></div><div className="studio-banner-actions"><Link className="btn studio-cta-light" to="/dashboard">Go to dashboard <ArrowRight size={14}/></Link></div></section></div></Page>}/>
  </Routes>;
}

export default App;
