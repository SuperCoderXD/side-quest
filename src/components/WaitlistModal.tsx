import { useState, type FormEvent } from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function WaitlistModal({ open, onClose }: Props) {
  const [email, setEmail] = useState('');
  const [social, setSocial] = useState('');
  const [userDone, setUserDone] = useState(false);

  const [hostName, setHostName] = useState('');
  const [hostContact, setHostContact] = useState('');
  const [hostVenue, setHostVenue] = useState('');
  const [hostDone, setHostDone] = useState(false);

  if (!open) return null;

  const submitUser = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    const prev = JSON.parse(localStorage.getItem('sq_waitlist') || '[]');
    prev.push({ email: email.trim(), social: social.trim(), createdAt: new Date().toISOString() });
    localStorage.setItem('sq_waitlist', JSON.stringify(prev));
    setUserDone(true);
  };

  const submitHost = (e: FormEvent) => {
    e.preventDefault();
    if (!hostName.trim() || !hostContact.trim() || !hostVenue.trim()) return;
    const prev = JSON.parse(localStorage.getItem('sq_host_apps') || '[]');
    prev.push({
      name: hostName.trim(),
      contact: hostContact.trim(),
      venue: hostVenue.trim(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    localStorage.setItem('sq_host_apps', JSON.stringify(prev));
    setHostDone(true);
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Join Side Quest" onClick={onClose}>
      <div className="waitlist__wrap" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="waitlist__close" onClick={onClose} aria-label="Close">
          ✕
        </button>

        <div className="waitlist__grid">
          {/* Primary Box: Users */}
          <section className="waitlist__box waitlist__box--primary">
            <span className="waitlist__tag">FOR EXPLORERS</span>
            <h3>Ready to have a blast?</h3>
            <p>Get early access to Side Quest Kampala + VIP invites to secret pop-ups.</p>

            {userDone ? (
              <div className="waitlist__success">
                <strong>You’re on the list! 🎉</strong>
                <span>Keep an eye on your inbox (and DMs) for your Kampala invite.</span>
              </div>
            ) : (
              <form onSubmit={submitUser} className="waitlist__form">
                <input
                  type="email"
                  required
                  placeholder="Your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Instagram or TikTok @handle (optional, for VIP DMs)"
                  value={social}
                  onChange={(e) => setSocial(e.target.value)}
                />
                <button type="submit" className="btn btn--primary">
                  Join the Waitlist
                </button>
              </form>
            )}
          </section>

          {/* Secondary Box: Hosts */}
          <section className="waitlist__box waitlist__box--host">
            <span className="waitlist__tag">FOR ORGANIZERS</span>
            <h3>Hosting any sick events or know someone who is?</h3>
            <p>Don’t gatekeep it. Drop your details and we’ll set you up for V1.</p>

            {hostDone ? (
              <div className="waitlist__success">
                <strong>Application received! 🙌</strong>
                <span>Our team will reach out soon to feature your experience.</span>
              </div>
            ) : (
              <form onSubmit={submitHost} className="waitlist__form">
                <input
                  type="text"
                  required
                  placeholder="Your name"
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                />
                <input
                  type="text"
                  required
                  placeholder="WhatsApp number or email"
                  value={hostContact}
                  onChange={(e) => setHostContact(e.target.value)}
                />
                <input
                  type="text"
                  required
                  placeholder="Event or venue name"
                  value={hostVenue}
                  onChange={(e) => setHostVenue(e.target.value)}
                />
                <button type="submit" className="btn btn--ghost">
                  Apply as a Host
                </button>
              </form>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
