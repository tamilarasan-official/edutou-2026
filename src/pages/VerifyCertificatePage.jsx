import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHero } from '../components/page/PageParts.jsx';
import { ArrowUpRight } from '../components/layout/icons.jsx';
import { mailto } from '../data/navigation.js';
import { API_URL } from '../data/cms.js';
import usePageTitle from './usePageTitle.js';

/**
 * /verify-certificate and /certifications (the QR code on every certificate
 * opens /certifications). Anyone can type a certificate ID and see whether
 * Edutou issued it. IDs are uploaded in admin.edutou.in → Certificates.
 * /verify-certificate?id=EDUFSF0101252 checks that ID straight away.
 */

const clean = (v) => v.toUpperCase().replace(/\s+/g, '');

const formatDate = (iso) =>
  iso
    ? new Date(`${iso}T00:00:00+05:30`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })
    : '';

function Tick() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}
function Cross() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <path d="M7 7l10 10M17 7L7 17" />
    </svg>
  );
}

function Result({ result }) {
  if (result.found && result.status === 'valid') {
    const facts = [
      ['Certificate ID', result.certificateId],
      ['Awarded to', result.name],
      ['Course', [result.courseName, result.courseCode && `(${result.courseCode})`].filter(Boolean).join(' ')],
      ['Issued on', formatDate(result.issuedOn)],
    ].filter(([, v]) => v);
    return (
      <div className="edt-vresult edt-vresult--ok" role="status">
        <div className="edt-vresult__head">
          <span className="edt-vresult__icon">
            <Tick />
          </span>
          <div>
            <strong>Verified certificate</strong>
            <p>This certificate was issued by Edutou Skill Academy.</p>
          </div>
        </div>
        <dl className="edt-vresult__facts">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    );
  }
  if (result.found) {
    return (
      <div className="edt-vresult edt-vresult--bad" role="status">
        <div className="edt-vresult__head">
          <span className="edt-vresult__icon">
            <Cross />
          </span>
          <div>
            <strong>This certificate has been revoked</strong>
            <p>
              Certificate <b>{result.certificateId}</b> was issued by Edutou but is no longer valid. Contact us for details.
            </p>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="edt-vresult edt-vresult--bad" role="status">
      <div className="edt-vresult__head">
        <span className="edt-vresult__icon">
          <Cross />
        </span>
        <div>
          <strong>No certificate found</strong>
          <p>
            We couldn&apos;t find <b>{result.certificateId}</b>. Check the ID printed on the certificate and try again. If it still isn&apos;t found,
            email us and we&apos;ll check by hand.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function VerifyCertificatePage() {
  usePageTitle('Verify Certificate');
  const [params, setParams] = useSearchParams();
  const [id, setId] = useState(() => clean(params.get('id') ?? ''));
  const [state, setState] = useState({ status: 'idle', result: null, error: '' });
  const inputRef = useRef(null);

  const check = async (raw) => {
    const value = clean(raw);
    if (value.length < 3) {
      setState({ status: 'idle', result: null, error: 'Enter the certificate ID printed on the certificate.' });
      inputRef.current?.focus();
      return;
    }
    setState({ status: 'loading', result: null, error: '' });
    setParams({ id: value }, { replace: true });
    try {
      const res = await fetch(`${API_URL}/api/cms/certificates/${encodeURIComponent(value)}`);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.error?.message || 'Could not check right now. Please try again.');
      setState({ status: 'done', result: body.data, error: '' });
    } catch (err) {
      setState({
        status: 'idle',
        result: null,
        error: err instanceof TypeError ? 'Could not reach Edutou. Check your connection and try again.' : err.message,
      });
    }
  };

  // A link with ?id= (or a QR code that carries one) checks it straight away.
  useEffect(() => {
    const fromLink = clean(params.get('id') ?? '');
    if (fromLink.length >= 3) check(fromLink);
    // Only on the first visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <PageHero eyebrow="Verify Certificate" title="Verify an Edutou certificate">
        Employers, institutions and learners can confirm that an Edutou certificate is genuine.
      </PageHero>
      <section className="edt-section">
        <div className="edt-container">
          <div className="edt-card edt-verify">
            <h2>Enter the certificate ID</h2>
            <form
              className="edt-vform"
              onSubmit={(e) => {
                e.preventDefault();
                check(id);
              }}
              noValidate
            >
              <label htmlFor="cert-id" className="edt-sr-only">
                Certificate ID
              </label>
              <input
                ref={inputRef}
                id="cert-id"
                className="edt-input edt-vform__input"
                value={id}
                onChange={(e) => {
                  setId(e.target.value.toUpperCase());
                  if (state.status === 'done' || state.error) setState({ status: 'idle', result: null, error: '' });
                }}
                placeholder="e.g. EDUFSF0101252"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={64}
                aria-describedby="cert-id-hint"
              />
              <button type="submit" className="edt-btn edt-btn--primary edt-vform__btn" disabled={state.status === 'loading'}>
                {state.status === 'loading' ? 'Checking…' : 'Verify'}
              </button>
            </form>
            <p id="cert-id-hint" className="edt-vform__hint">
              It is printed under the QR code on the certificate, next to &ldquo;Certificate ID&rdquo;.
            </p>
            {state.error && (
              <p className="edt-vform__error" role="alert">
                {state.error}
              </p>
            )}
            {state.status === 'done' && state.result && <Result result={state.result} />}

            <div className="edt-vhelp">
              <p>
                <strong>Need help?</strong> Email the certificate ID and the holder&apos;s name, and our team will confirm it.
              </p>
              <a className="edt-btn edt-btn--ghost" href={mailto('Certificate verification request')}>
                Email us <ArrowUpRight />
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
