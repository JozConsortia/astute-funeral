import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { fullAddress, site } from '../config/site';
import { api } from '../lib/api';
import { FormAlert } from '../components/Field';
import { Icon } from '../components/Icon';
import { SignaturePad } from '../components/SignaturePad';
import { BENEFIT_OPTIONS } from '../lib/benefit';
import { capitalise, formatBirthDate, formatDateTime, labelOf, money, telLink, whatsappNumber } from '../lib/format';
import type { ApplicationDetail, Meta, SignatureType, Status } from '../types';
import { Modal } from './Modal';
import { StatusPill } from './StatusPill';

interface Props {
  id: number;
  meta: Meta;
  onClose: () => void;
  onChanged: (message: string) => void;
  onError: (message: string) => void;
}

function Details({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="details">
      {rows
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label} className="details__row">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </dl>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="detail-section">
      <h3 className="detail-section__title">{title}</h3>
      {children}
    </section>
  );
}

export function ApplicationDetailModal({ id, meta, onClose, onChanged, onError }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [app, setApp] = useState<ApplicationDetail | null>(null);
  const [status, setStatus] = useState<Status>('NEW');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState<SignatureType | null>(null);
  const [loads, setLoads] = useState(0);

  // Keep the latest callbacks without re-running the load effect when the parent re-renders.
  const callbacks = useRef({ onClose, onError });
  callbacks.current = { onClose, onError };

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
    let cancelled = false;
    api<ApplicationDetail>(`/api/admin/applications/${id}`)
      .then((a) => {
        if (cancelled) return;
        setApp(a);
        setStatus(a.status);
        setNotes(a.notes);
      })
      .catch((err: Error) => {
        if (cancelled) return;
        callbacks.current.onError(err.message);
        callbacks.current.onClose();
      });
    return () => {
      cancelled = true;
    };
  }, [id, loads]);

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api(`/api/admin/applications/${id}`, 'PATCH', { status, notes });
      onChanged('Application updated.');
      onClose();
    } catch (err) {
      onError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!window.confirm('Delete this application permanently? This cannot be undone.')) return;
    try {
      await api(`/api/admin/applications/${id}`, 'DELETE');
      onChanged('Application deleted.');
      onClose();
    } catch (err) {
      onError((err as Error).message);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="modal"
      aria-labelledby="detail-title"
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && dialog.current?.close()}
    >
      {/* Letterhead: hidden on screen, printed at the top of the application. */}
      <div className="print-letterhead" aria-hidden="true">
        <img src="/img/logo-deep.png" alt="" width={480} height={414} />
        <div className="print-letterhead__text">
          <strong>{site.name}</strong>
          <span>{fullAddress}</span>
          <span>Office {site.office} · 24/7 emergency {site.emergency}</span>
          <span>{site.email}</span>
          {site.fsp && <span>{site.fsp}</span>}
          <span>{site.scheme} · Underwritten by {site.underwriter}</span>
        </div>
      </div>
      <div className="modal__head">
        <div>
          <p className="modal__ref">{app?.reference ?? ' '}</p>
          <h2 className="modal__title" id="detail-title">
            {app ? `${app.title ? `${app.title} ` : ''}${app.firstName} ${app.lastName}` : 'Loading…'}
          </h2>
        </div>
        <button className="modal__close" type="button" aria-label="Close" onClick={() => dialog.current?.close()}>
          &times;
        </button>
      </div>

      <div className="modal__body">
        {app && (
          <>
            <div className="detail-banner">
              <StatusPill status={app.status} statuses={meta.statuses} />
              <span>Submitted {formatDateTime(app.createdAt)}</span>
              <span>{app.source === 'ADMIN' ? `Captured by ${app.capturedBy ?? 'admin'}` : 'Online application'}</span>
              {app.lastUpdatedBy && <span>Last updated by {app.lastUpdatedBy} · {formatDateTime(app.updatedAt)}</span>}
            </div>
            <Section title="Policy">
              <Details
                rows={[
                  ['Plan', app.planName],
                  ['Cover amount', money(app.coverAmount)],
                  ['Monthly premium', money(app.monthlyPremium)],
                  [
                    'Pays out as',
                    <span className="tick-marks">
                      {BENEFIT_OPTIONS.map((o) => (
                        <span key={o.value} className={app.benefitOption === o.value ? 'is-ticked' : ''}>
                          <span className="tick-marks__box" aria-hidden="true">{app.benefitOption === o.value ? '\u2713' : ''}</span>
                          {o.label}
                          {app.benefitOption === o.value && <span className="sr-only"> (ticked)</span>}
                        </span>
                      ))}
                    </span>,
                  ],
                  ['Payment method', labelOf(meta.paymentMethods, app.paymentMethod)],
                  ['Deduction date', app.debitDay && labelOf(meta.debitDays, app.debitDay)],
                ]}
              />
            </Section>
            <Section title="Main member">
              <Details
                rows={[
                  ['ID / Passport', app.idNumber],
                  ['Date of birth', formatBirthDate(app.dateOfBirth)],
                  ['Gender', capitalise(app.gender)],
                  ['Marital status', labelOf(meta.maritalStatuses, app.maritalStatus)],
                  [
                    'Cellphone',
                    <>
                      <a href={telLink(app.phone)}>{app.phone}</a>
                      <a className="wa-link" href={`https://wa.me/${whatsappNumber(app.phone)}`} target="_blank" rel="noopener">
                        <Icon name="whatsapp" /> WhatsApp
                      </a>
                    </>,
                  ],
                  ['Alternative', app.altPhone],
                  ['Email', app.email && <a href={`mailto:${app.email}`}>{app.email}</a>],
                  ['Address', [app.address, app.city, app.province, app.postalCode].filter(Boolean).join(', ')],
                ]}
              />
            </Section>
            <Section title={`Family members (${app.dependants.length})`}>
              {app.dependants.length ? (
                <div className="table-wrap">
                  <table className="table table--compact">
                    <thead>
                      <tr><th>Name</th><th>Relationship</th><th>ID / Passport</th><th>Date of birth</th></tr>
                    </thead>
                    <tbody>
                      {app.dependants.map((d, i) => (
                        <tr key={i}>
                          <td>{d.firstName} {d.lastName}</td>
                          <td>{labelOf(meta.relationships, d.relationship)}</td>
                          <td>{d.idNumber || '–'}</td>
                          <td>{formatBirthDate(d.dateOfBirth)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="muted">Main member only.</p>
              )}
            </Section>
            <Section title="Beneficiary">
              <Details
                rows={[
                  ['Name', `${app.beneficiary.firstName} ${app.beneficiary.lastName}`],
                  ['Relationship', app.beneficiary.relationship],
                  ['ID / Passport', app.beneficiary.idNumber],
                  ['Phone', <a href={telLink(app.beneficiary.phone)}>{app.beneficiary.phone}</a>],
                ]}
              />
            </Section>
            <SignatureSection app={app} onAdd={setAdding} />
          </>
        )}
      </div>

      <form className="modal__foot" onSubmit={save}>
        <div className="field">
          <label htmlFor="d-status">Status</label>
          <select id="d-status" value={status} onChange={(e) => setStatus(e.target.value as Status)} disabled={!app}>
            {meta.statuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
        <div className="field modal__notes">
          <label htmlFor="d-notes">Internal notes</label>
          <textarea
            id="d-notes"
            rows={3}
            maxLength={5000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Called client, debit order set up for the 25th"
            disabled={!app}
          />
        </div>
        <div className="modal__actions">
          <button className="btn btn--danger btn--sm" type="button" onClick={remove} disabled={!app}>Delete</button>
          <button className="btn btn--ghost btn--sm" type="button" onClick={() => window.print()} disabled={!app}>Print</button>
          {app && <a className="btn btn--ghost btn--sm" href={pdfLink(app)} download>Download PDF</a>}
          <button className="btn btn--gold btn--sm" type="submit" disabled={!app || saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
      {adding && app && (
        <AddSignature
          app={app}
          type={adding}
          onClose={() => setAdding(null)}
          onSaved={() => {
            setAdding(null);
            setLoads((n) => n + 1);
            onChanged('Signature added.');
          }}
        />
      )}
    </dialog>
  );
}

const pdfLink = (app: ApplicationDetail) => `/api/admin/applications/${app.id}/application.pdf`;

function SignatureSection({ app, onAdd }: { app: ApplicationDetail; onAdd: (type: SignatureType) => void }) {
  if (!app.signatureType) {
    return (
      <Section title="Signature">
        <div className="signature-missing">
          <p>
            <strong>Signature outstanding.</strong> Download the application and send it to the applicant
            {app.email && <> at <a href={`mailto:${app.email}`}>{app.email}</a></>} to sign by hand. When it comes back,
            upload the signed application.
          </p>
          <div className="signature-missing__actions">
            <a className="btn btn--gold btn--sm" href={pdfLink(app)} download>
              <Icon name="file" /> Download application
            </a>
            <button className="btn btn--ghost btn--sm" type="button" onClick={() => onAdd('PAPER')}>
              <Icon name="send" /> Upload signed application
            </button>
          </div>
        </div>
        {/* On paper, leave a line to sign by hand. */}
        <div className="signature-print-line" aria-hidden="true">
          <span>Signature of main member</span>
          <span>Date</span>
        </div>
      </Section>
    );
  }

  const how =
    app.signatureType === 'PAPER'
      ? `Paper form signed by hand, uploaded by ${app.signatureRecordedBy ?? 'staff'}`
      : app.signatureRecordedBy
        ? `Signed on screen in the presence of ${app.signatureRecordedBy}`
        : 'Signed on screen by the applicant online';

  return (
    <Section title="Signature">
      <SignedCopy app={app} />
      <Details
        rows={[
          ['How', how],
          ['Signed', app.signedAt && formatDateTime(app.signedAt)],
          ['IP address', app.signedIp],
          ['Device', app.signedDevice && <span className="signature-device">{app.signedDevice}</span>],
        ]}
      />
    </Section>
  );
}

/** The signature image, or for a signed application uploaded as a PDF, a link to open it. */
function SignedCopy({ app }: { app: ApplicationDetail }) {
  const [isPdf, setIsPdf] = useState(false);
  const src = `/api/admin/applications/${app.id}/signature?v=${encodeURIComponent(app.signedAt ?? '')}`;
  if (isPdf) {
    return (
      <div className="signed-pdf">
        <Icon name="file" />
        <span>Signed application (PDF)</span>
        <a className="btn btn--ghost btn--sm" href={src} target="_blank" rel="noopener">Open</a>
      </div>
    );
  }
  return (
    <figure className={`signature-view${app.signatureType === 'PAPER' ? ' signature-view--paper' : ''}`}>
      {/* A PDF can't be shown as an image: the error switches to the link above. */}
      <img src={src} alt={`Signature of ${app.signedName ?? `${app.firstName} ${app.lastName}`}`} onError={() => setIsPdf(true)} />
      <figcaption>
        {app.signedName}
        {app.signatureType === 'PAPER' && <> · <a href={src} target="_blank" rel="noopener">Open full size</a></>}
      </figcaption>
    </figure>
  );
}

function readDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(file);
  });
}

/** Reads a photo, shrinks it to at most 1800 px on its longest side and returns it as a JPEG data URL. */
function shrinkPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('That file is not a photo we can read. Use a JPEG or PNG.'));
      img.onload = () => {
        const scale = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.naturalWidth * scale);
        canvas.height = Math.round(img.naturalHeight * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Could not process the photo.'));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function AddSignature({ app, type, onClose, onSaved }: { app: ApplicationDetail; type: SignatureType; onClose: () => void; onSaved: () => void }) {
  const [image, setImage] = useState('');
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const name = `${app.firstName} ${app.lastName}`;

  async function choose(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setError('');
    setImage('');
    if (!file) return;
    setFileName(file.name);
    try {
      if (file.type === 'application/pdf') {
        if (file.size > 8_000_000) throw new Error('That PDF is larger than 8 MB. Scan it at a lower quality and try again.');
        setImage(await readDataUrl(file));
      } else {
        setImage(await shrinkPhoto(file));
      }
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function save() {
    if (!image) {
      setError(type === 'DRAWN' ? 'Ask the client to sign in the box first.' : 'Choose the signed application first.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api(`/api/admin/applications/${app.id}/signature`, 'POST', { type, image });
      onSaved();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <Modal
      title={type === 'DRAWN' ? 'Sign now' : 'Upload signed application'}
      subtitle={`${app.reference} · ${name}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn--ghost btn--sm" type="button" onClick={onClose}>Cancel</button>
          <button className="btn btn--gold btn--sm" type="button" onClick={save} disabled={saving}>
            {saving ? 'Saving…' : type === 'DRAWN' ? 'Save signature' : 'Upload'}
          </button>
        </>
      }
    >
      <FormAlert message={error} />
      {type === 'DRAWN' ? (
        <>
          <p className="muted">
            Hand the device to <strong>{name}</strong>. By signing they confirm that the details on this application are
            true and complete, and agree to the declaration and the processing of their information.
          </p>
          <SignaturePad label={`Signature of ${name}`} onChange={setImage} />
        </>
      ) : (
        <>
          <p className="muted">
            Choose the application <strong>{name}</strong> signed by hand: a PDF scan, or a clear photo of the signed page.
            It is kept with the application.
          </p>
          <div className="field">
            <label htmlFor="sig-file">Signed application (PDF, JPEG or PNG)</label>
            <input id="sig-file" type="file" accept="application/pdf,image/jpeg,image/png" onChange={choose} />
          </div>
          {image.startsWith('data:application/pdf') ? (
            <p className="signed-pdf"><Icon name="file" /> <span>{fileName}</span></p>
          ) : (
            image && <img className="signature-upload-preview" src={image} alt="The signed page you chose" />
          )}
        </>
      )}
    </Modal>
  );
}
