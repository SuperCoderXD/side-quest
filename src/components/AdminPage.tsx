import { useEffect, useState, type FormEvent } from 'react';
import {
  getHostApplications,
  getWaitlistEntries,
  updateHostStatus,
  type HostApplication,
  type HostStatus,
  type WaitlistEntry,
} from '../lib/storage';

const ADMIN_PASS = (import.meta.env.VITE_ADMIN_PASSWORD as string | undefined) || 'SQ-KLA!9x#V1_2026$Admin@77';

export default function AdminPage() {
  const [authed, setAuthed] = useState(() => sessionStorage.getItem('sq_admin_ok') === '1');
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');

  const [tab, setTab] = useState<'waitlist' | 'hosts'>('waitlist');
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [hosts, setHosts] = useState<HostApplication[]>([]);
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  const load = async () => {
    const [w, h] = await Promise.all([getWaitlistEntries(), getHostApplications()]);
    setWaitlist(w);
    setHosts(h);
  };

  useEffect(() => {
    if (authed) load();
  }, [authed]);

  const login = (e: FormEvent) => {
    e.preventDefault();
    if (pass === ADMIN_PASS) {
      sessionStorage.setItem('sq_admin_ok', '1');
      setAuthed(true);
      setErr('');
    } else {
      setErr('Wrong founder passcode.');
    }
  };

  const copyEmails = () => {
    const list = waitlist.map((w) => w.email).join(', ');
    navigator.clipboard.writeText(list);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const changeStatus = async (id: string, status: HostStatus) => {
    setHosts((prev) => prev.map((h) => (h.id === id ? { ...h, status } : h)));
    await updateHostStatus(id, status);
  };

  if (!authed) {
    return (
      <div className="admin-login">
        <form className="admin-login__card" onSubmit={login}>
          <span className="waitlist__tag">FOUNDER ACCESS</span>
          <h1>Side Quest Admin</h1>
          <p>Enter the founder passcode to view SideQuesters &amp; Host Applications.</p>
          <input
            type="password"
            placeholder="Paste founder passcode…"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            autoFocus
          />
          {err && <p className="admin-err">{err}</p>}
          <div className="admin-login__actions">
            <a className="btn btn--ghost" href="/">← Back to Map</a>
            <button type="submit" className="btn btn--primary">Unlock Admin</button>
          </div>
        </form>
      </div>
    );
  }

  const q = search.toLowerCase();
  const filteredWaitlist = waitlist.filter(
    (w) =>
      w.email.toLowerCase().includes(q) ||
      (w.whatsapp || '').toLowerCase().includes(q) ||
      (w.instagram || '').toLowerCase().includes(q) ||
      (w.tiktok || '').toLowerCase().includes(q),
  );
  const filteredHosts = hosts.filter(
    (h) =>
      h.name.toLowerCase().includes(q) ||
      h.contact.toLowerCase().includes(q) ||
      h.venue.toLowerCase().includes(q),
  );

  return (
    <div className="admin">
      <header className="admin__header">
        <div>
          <span className="waitlist__tag">KAMPALA V1</span>
          <h1>Side Quest Admin Center</h1>
        </div>
        <div className="admin__actions">
          <button type="button" className="btn btn--ghost" onClick={load}>↻ Refresh</button>
          <a className="btn btn--ghost" href="/">← Live Map</a>
        </div>
      </header>

      <div className="admin__bar">
        <div className="admin__tabs">
          <button
            type="button"
            className={`chip ${tab === 'waitlist' ? 'chip--on' : ''}`}
            onClick={() => setTab('waitlist')}
          >
            SideQuesters ({waitlist.length})
          </button>
          <button
            type="button"
            className={`chip ${tab === 'hosts' ? 'chip--on' : ''}`}
            onClick={() => setTab('hosts')}
          >
            Host Applications ({hosts.length})
          </button>
        </div>

        <input
          type="search"
          className="admin__search"
          placeholder="Search emails, @handles, venues…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {tab === 'waitlist' && waitlist.length > 0 && (
          <button type="button" className="btn btn--primary" onClick={copyEmails}>
            {copied ? 'Copied! ✓' : 'Copy All Emails'}
          </button>
        )}
      </div>

      {tab === 'waitlist' ? (
        <div className="admin__table-wrap">
          {filteredWaitlist.length === 0 ? (
            <p className="admin__empty">No SideQuesters on the waitlist yet.</p>
          ) : (
            <table className="admin__table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>WhatsApp</th>
                  <th>Instagram</th>
                  <th>TikTok</th>
                  <th>Prefs</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {filteredWaitlist.map((w) => (
                  <tr key={w.id}>
                    <td><strong>{w.email}</strong></td>
                    <td>{w.whatsapp || '—'}</td>
                    <td>{w.instagram || '—'}</td>
                    <td>{w.tiktok || '—'}</td>
                    <td>
                      {[w.newsletter && '📧 Newsletter', w.whatsappGroup && '💬 WA Group']
                        .filter(Boolean)
                        .join(', ') || '—'}
                    </td>
                    <td>{new Date(w.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="admin__table-wrap">
          {filteredHosts.length === 0 ? (
            <p className="admin__empty">No host applications yet.</p>
          ) : (
            <table className="admin__table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>WhatsApp / Email</th>
                  <th>Event / Venue</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredHosts.map((h) => (
                  <tr key={h.id}>
                    <td><strong>{h.name}</strong></td>
                    <td>{h.contact}</td>
                    <td>{h.venue}</td>
                    <td>
                      <select
                        className="admin__select"
                        value={h.status}
                        onChange={(e) => changeStatus(h.id, e.target.value as HostStatus)}
                      >
                        <option value="pending">Pending</option>
                        <option value="handpicked">⭐ Handpick for V1</option>
                        <option value="contacted">💬 Contacted</option>
                        <option value="keep_aside">⏸ Keep Aside</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
