export interface WaitlistEntry {
  id: string;
  email: string;
  whatsapp: string;
  instagram: string;
  tiktok: string;
  newsletter: boolean;
  whatsappGroup: boolean;
  createdAt: string;
}

export type HostStatus = 'pending' | 'handpicked' | 'keep_aside' | 'contacted';

export interface HostApplication {
  id: string;
  name: string;
  contact: string;
  venue: string;
  status: HostStatus;
  createdAt: string;
}

const SB_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SB_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const hasSupabase = Boolean(SB_URL && SB_KEY);

function sbHeaders() {
  return {
    apikey: SB_KEY!,
    Authorization: `Bearer ${SB_KEY!}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  };
}

export async function addWaitlistEntry(data: {
  email: string;
  whatsapp: string;
  instagram: string;
  tiktok: string;
  newsletter: boolean;
  whatsappGroup: boolean;
}): Promise<void> {
  const entry: WaitlistEntry = {
    id: crypto.randomUUID(),
    email: data.email.trim(),
    whatsapp: data.whatsapp.trim(),
    instagram: data.instagram.trim(),
    tiktok: data.tiktok.trim(),
    newsletter: data.newsletter,
    whatsappGroup: data.whatsappGroup,
    createdAt: new Date().toISOString(),
  };

  if (hasSupabase) {
    const res = await fetch(`${SB_URL}/rest/v1/waitlist`, {
      method: 'POST',
      headers: sbHeaders(),
      body: JSON.stringify({
        email: entry.email,
        whatsapp: entry.whatsapp,
        instagram: entry.instagram,
        tiktok: entry.tiktok,
        newsletter: entry.newsletter,
        whatsapp_group: entry.whatsappGroup,
      }),
    });
    if (res.ok) return;
  }

  const prev: WaitlistEntry[] = JSON.parse(localStorage.getItem('sq_waitlist') || '[]');
  prev.unshift(entry);
  localStorage.setItem('sq_waitlist', JSON.stringify(prev));
}

export async function getWaitlistEntries(): Promise<WaitlistEntry[]> {
  if (hasSupabase) {
    try {
      const res = await fetch(`${SB_URL}/rest/v1/waitlist?select=*&order=created_at.desc`, {
        headers: sbHeaders(),
      });
      if (res.ok) {
        const rows = await res.json();
        return rows.map(
          (r: {
            id: string;
            email: string;
            whatsapp?: string;
            instagram?: string;
            tiktok?: string;
            newsletter?: boolean;
            whatsapp_group?: boolean;
            created_at: string;
          }) => ({
            id: r.id,
            email: r.email,
            whatsapp: r.whatsapp || '',
            instagram: r.instagram || '',
            tiktok: r.tiktok || '',
            newsletter: Boolean(r.newsletter),
            whatsappGroup: Boolean(r.whatsapp_group),
            createdAt: r.created_at,
          }),
        );
      }
    } catch {
      // fall back to localStorage
    }
  }
  return JSON.parse(localStorage.getItem('sq_waitlist') || '[]');
}

export async function addHostApplication(name: string, contact: string, venue: string): Promise<void> {
  const app: HostApplication = {
    id: crypto.randomUUID(),
    name: name.trim(),
    contact: contact.trim(),
    venue: venue.trim(),
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  if (hasSupabase) {
    const res = await fetch(`${SB_URL}/rest/v1/host_applications`, {
      method: 'POST',
      headers: sbHeaders(),
      body: JSON.stringify({ name: app.name, contact: app.contact, venue: app.venue, status: 'pending' }),
    });
    if (res.ok) return;
  }

  const prev: HostApplication[] = JSON.parse(localStorage.getItem('sq_host_apps') || '[]');
  prev.unshift(app);
  localStorage.setItem('sq_host_apps', JSON.stringify(prev));
}

export async function getHostApplications(): Promise<HostApplication[]> {
  if (hasSupabase) {
    try {
      const res = await fetch(`${SB_URL}/rest/v1/host_applications?select=*&order=created_at.desc`, {
        headers: sbHeaders(),
      });
      if (res.ok) {
        const rows = await res.json();
        return rows.map((r: { id: string; name: string; contact: string; venue: string; status: HostStatus; created_at: string }) => ({
          id: r.id,
          name: r.name,
          contact: r.contact,
          venue: r.venue,
          status: r.status || 'pending',
          createdAt: r.created_at,
        }));
      }
    } catch {
      // fall back to localStorage
    }
  }
  return JSON.parse(localStorage.getItem('sq_host_apps') || '[]');
}

export async function updateHostStatus(id: string, status: HostStatus): Promise<void> {
  if (hasSupabase) {
    try {
      await fetch(`${SB_URL}/rest/v1/host_applications?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: sbHeaders(),
        body: JSON.stringify({ status }),
      });
      return;
    } catch {
      // fall back
    }
  }

  const prev: HostApplication[] = JSON.parse(localStorage.getItem('sq_host_apps') || '[]');
  const next = prev.map((a) => (a.id === id ? { ...a, status } : a));
  localStorage.setItem('sq_host_apps', JSON.stringify(next));
}
