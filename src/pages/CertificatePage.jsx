import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { PageHero } from '../components/page/PageParts.jsx';
import { ArrowUpRight } from '../components/layout/icons.jsx';
import { API_URL } from '../data/cms.js';
import usePageTitle from './usePageTitle.js';

/**
 * /certificate?c=<token> — a participant's private certificate link (from their
 * email). It shows a preview and a download, served by the API's magic-link
 * route. No login needed; the token is the key. A revoked certificate is still
 * shown, stamped "REVOKED" by the server.
 */
export default function CertificatePage() {
  usePageTitle('Your certificate');
  const [params] = useSearchParams();
  const token = (params.get('c') || '').trim();
  const url = token ? `${API_URL}/api/cms/certificates/download/${encodeURIComponent(token)}` : '';
  const [state, setState] = useState(token ? 'loading' : 'missing');

  useEffect(() => {
    if (!url) return;
    let alive = true;
    fetch(url, { method: 'GET' })
      .then((r) => {
        if (!alive) return;
        setState(r.ok ? 'ok' : 'notfound');
      })
      .catch(() => alive && setState('error'));
    return () => {
      alive = false;
    };
  }, [url]);

  return (
    <>
      <PageHero eyebrow="Certificate" title="Your Edutou certificate">
        View and download your certificate below.
      </PageHero>
      <section className="edt-section">
        <div className="edt-container">
          <div className="edt-card edt-verify">
            {state === 'missing' && (
              <p className="edt-cert__msg">This link is missing its certificate code. Please open the link from your email, or verify by ID instead.</p>
            )}
            {state === 'loading' && <p className="edt-cert__msg">Loading your certificate…</p>}
            {(state === 'notfound' || state === 'error') && (
              <p className="edt-cert__msg">
                We couldn&apos;t open this certificate. The link may be invalid or not published yet. Please check the link from your email, or verify by ID.
              </p>
            )}
            {state === 'ok' && (
              <>
                <div className="edt-cert__frame">
                  <iframe src={url} title="Your certificate" loading="lazy" />
                </div>
                <a className="edt-btn edt-btn--primary edt-cert__dl" href={url} target="_blank" rel="noopener noreferrer">
                  Download certificate <ArrowUpRight />
                </a>
              </>
            )}
            <div className="edt-vhelp">
              <p>
                <strong>Want to confirm it is genuine?</strong> Anyone can verify an Edutou certificate by its ID.
              </p>
              <Link className="edt-btn edt-btn--ghost" to="/verify-certificate">
                Verify a certificate <ArrowUpRight />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
