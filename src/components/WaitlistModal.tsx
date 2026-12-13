import { useState, type FormEvent } from 'react';
import { addHostApplication, addWaitlistEntry } from '../lib/storage';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function WaitlistModal({ open, onClose }: Props) {
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [instagram, setInstagram] = useState('');
  const [tiktok, setTiktok] = useState('');
  const [newsletter, setNewsletter] = useState(true);
  const [whatsappGroup, setWhatsappGroup] = useState(false);
  const [userDone, setUserDone] = useState(false);

  const [hostName, setHostName] = useState('');
  const [hostContact, setHostContact] = useState('');
  const [hostVenue, setHostVenue] = useState('');
  const [hostDone, setHostDone] = useState(false);

  if (!open) return null;

  const submitUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    await addWaitlistEntry({ email, whatsapp, instagram, tiktok, newsletter, whatsappGroup });
    setUserDone(true);
  };

  const submitHost = async (e: FormEvent) => {
    e.preventDefault();
    if (!hostName.trim() || !hostContact.trim() || !hostVenue.trim()) return;
    await addHostApplication(hostName, hostContact, hostVenue);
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
                  type="tel"
                  placeholder="WhatsApp number (optional, e.g. +256 7XX...)"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Instagram @handle (optional)"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="TikTok @handle (optional)"
                  value={tiktok}
                  onChange={(e) => setTiktok(e.target.value)}
                />
                <label className="waitlist__check">
                  <input type="checkbox" checked={newsletter} onChange={(e) => setNewsletter(e.target.checked)} />
                  <span>Send me weekly Kampala newsletters</span>
                </label>
                <label className="waitlist__check">
                  <input type="checkbox" checked={whatsappGroup} onChange={(e) => setWhatsappGroup(e.target.checked)} />
                  <span>Add me to Side Quest WhatsApp groups</span>
                </label>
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
