import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import { mountControlRoutes } from './serverControlRoutes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const CANVA_AUTH_BASE = 'https://www.canva.com/api/oauth/authorize';
const CANVA_API_BASE = 'https://api.canva.com/rest/v1';
const CANVA_SCOPES = [
  'design:meta:read',
  'brandtemplate:meta:read',
  'brandtemplate:content:read',
  'asset:read',
].join(' ');

interface PendingOAuthState {
  codeVerifier: string;
  redirectUri: string;
  createdAt: number;
}

interface CanvaSessionRecord {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  scope?: string;
  accountLabel: string;
}

const pendingOAuthStates = new Map<string, PendingOAuthState>();
const canvaSessions = new Map<string, CanvaSessionRecord>();

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie || '';
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

function getRedirectUri(req: Request): string {
  const appUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (appUrl && appUrl !== 'MY_APP_URL') {
    return `${appUrl}/auth/callback`;
  }
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}/auth/callback`;
}

function getActiveCanvaToken(req: Request): {
  token: string | null;
  authMode: 'oauth' | 'env-token' | 'unconfigured';
  accountLabel: string | null;
} {
  const cookies = parseCookies(req);
  const sid = cookies['allura_canva_sid'];
  if (sid && canvaSessions.has(sid)) {
    const sess = canvaSessions.get(sid)!;
    if (sess.expiresAt > Date.now() && sess.accessToken) {
      return { token: sess.accessToken, authMode: 'oauth', accountLabel: sess.accountLabel };
    }
    canvaSessions.delete(sid);
  }

  const envToken = (process.env.CANVA_API_TOKEN || '').trim();
  if (envToken) {
    return { token: envToken, authMode: 'env-token', accountLabel: 'Server CANVA_API_TOKEN' };
  }

  return { token: null, authMode: 'unconfigured', accountLabel: null };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function pruneExpiredStates() {
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [k, v] of pendingOAuthStates.entries()) {
    if (v.createdAt < cutoff) pendingOAuthStates.delete(k);
  }
}

async function fetchCanvaUserLabel(accessToken: string): Promise<string> {
  try {
    const res = await fetch(`${CANVA_API_BASE}/users/me/profile`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { profile?: { display_name?: string } };
      if (data?.profile?.display_name) return data.profile.display_name;
    }
  } catch {
    // ignore optional profile fetch failure
  }
  return 'Canva Connected Account';
}

function normalizeCanvaDesign(
  raw: Record<string, unknown>,
  sourceType: 'brand-template' | 'design'
) {
  const thumbObj = (raw.thumbnail || {}) as { url?: string; width?: number; height?: number };
  const urlsObj = (raw.urls || {}) as { edit_url?: string; view_url?: string };
  const pageCount = typeof raw.page_count === 'number' ? raw.page_count : undefined;
  return {
    id: String(raw.id || ''),
    title: String(raw.title || (sourceType === 'brand-template' ? 'Canva Brand Template' : 'Canva Design')),
    sourceType,
    thumbnailUrl: thumbObj.url || null,
    width: typeof thumbObj.width === 'number' && thumbObj.width > 0 ? thumbObj.width : 1200,
    height: typeof thumbObj.height === 'number' && thumbObj.height > 0 ? thumbObj.height : 1200,
    createdAt: typeof raw.created_at === 'number' ? raw.created_at * 1000 : Date.now(),
    updatedAt: typeof raw.updated_at === 'number' ? raw.updated_at * 1000 : Date.now(),
    editUrl: urlsObj.edit_url || (typeof raw.edit_url === 'string' ? raw.edit_url : null),
    viewUrl: urlsObj.view_url || (typeof raw.view_url === 'string' ? raw.view_url : null),
    pageCount,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));
  mountControlRoutes(app);

  app.get('/api/canva/status', (req: Request, res: Response) => {
    const clientId = (process.env.CANVA_CLIENT_ID || '').trim();
    const clientSecret = (process.env.CANVA_CLIENT_SECRET || '').trim();
    const hasEnvToken = Boolean((process.env.CANVA_API_TOKEN || '').trim());
    const oauthConfigured = Boolean(clientId && clientSecret);
    const active = getActiveCanvaToken(req);

    res.json({
      backendAvailable: true,
      connected: Boolean(active.token),
      authMode: active.authMode,
      accountLabel: active.accountLabel,
      oauthConfigured,
      hasEnvToken,
      redirectUri: getRedirectUri(req),
    });
  });

  app.get('/api/canva/auth/url', (req: Request, res: Response) => {
    const clientId = (process.env.CANVA_CLIENT_ID || '').trim();
    const clientSecret = (process.env.CANVA_CLIENT_SECRET || '').trim();
    if (!clientId || !clientSecret) {
      res.status(400).json({
        error:
          'CANVA_CLIENT_ID and CANVA_CLIENT_SECRET environment variables are not configured on the server.',
        redirectUri: getRedirectUri(req),
      });
      return;
    }

    pruneExpiredStates();
    const state = crypto.randomBytes(24).toString('base64url');
    const codeVerifier = crypto.randomBytes(48).toString('base64url');
    const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
    const redirectUri = getRedirectUri(req);

    pendingOAuthStates.set(state, {
      codeVerifier,
      redirectUri,
      createdAt: Date.now(),
    });

    const params = new URLSearchParams({
      code_challenge_method: 's256',
      code_challenge: codeChallenge,
      scope: CANVA_SCOPES,
      response_type: 'code',
      client_id: clientId,
      redirect_uri: redirectUri,
      state,
    });

    res.json({
      url: `${CANVA_AUTH_BASE}?${params.toString()}`,
      redirectUri,
    });
  });

  app.get(['/auth/callback', '/auth/callback/'], async (req: Request, res: Response) => {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const oauthErr = typeof req.query.error === 'string' ? req.query.error : '';

    if (oauthErr || !code || !state) {
      const msg = escapeHtml(oauthErr || 'Missing Canva OAuth authorization code or state.');
      res.status(400).send(`<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;">
        <script>
          if (window.opener) {
            window.opener.postMessage({ type: 'CANVA_OAUTH_ERROR', error: '${msg}' }, '*');
            window.close();
          }
        </script>
        <p>Canva authorization failed: ${msg}</p>
      </body></html>`);
      return;
    }

    const pending = pendingOAuthStates.get(state);
    pendingOAuthStates.delete(state);
    if (!pending) {
      res.status(400).send(`<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;">
        <script>
          if (window.opener) {
            window.opener.postMessage({ type: 'CANVA_OAUTH_ERROR', error: 'Expired or invalid OAuth state.' }, '*');
            window.close();
          }
        </script>
        <p>Expired or invalid OAuth state. Please retry Connect Canva from Settings.</p>
      </body></html>`);
      return;
    }

    const clientId = (process.env.CANVA_CLIENT_ID || '').trim();
    const clientSecret = (process.env.CANVA_CLIENT_SECRET || '').trim();
    try {
      const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
      const body = new URLSearchParams({
        grant_type: 'authorization_code',
        code_verifier: pending.codeVerifier,
        code,
        redirect_uri: pending.redirectUri,
      });

      const tokenRes = await fetch(`${CANVA_API_BASE}/oauth/token`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basicAuth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });

      if (!tokenRes.ok) {
        const errText = await tokenRes.text();
        throw new Error(`Canva token exchange HTTP ${tokenRes.status}: ${errText.slice(0, 160)}`);
      }

      const tokenJson = (await tokenRes.json()) as {
        access_token: string;
        refresh_token?: string;
        expires_in?: number;
        scope?: string;
      };

      const sid = crypto.randomBytes(24).toString('hex');
      const accountLabel = await fetchCanvaUserLabel(tokenJson.access_token);
      canvaSessions.set(sid, {
        accessToken: tokenJson.access_token,
        refreshToken: tokenJson.refresh_token,
        expiresAt: Date.now() + Math.max(300, tokenJson.expires_in || 14400) * 1000,
        scope: tokenJson.scope,
        accountLabel,
      });

      res.cookie('allura_canva_sid', sid, {
        httpOnly: true,
        secure: true,
        sameSite: 'none',
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: '/',
      });

      res.send(`<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;">
        <script>
          if (window.opener) {
            window.opener.postMessage({ type: 'CANVA_OAUTH_SUCCESS', accountLabel: ${JSON.stringify(accountLabel)} }, '*');
            window.close();
          } else {
            window.location.href = '/';
          }
        </script>
        <p>Canva account connected cleanly. You may close this window.</p>
      </body></html>`);
    } catch (err) {
      const msg = escapeHtml(err instanceof Error ? err.message : 'Canva token exchange failed');
      res.status(500).send(`<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;">
        <script>
          if (window.opener) {
            window.opener.postMessage({ type: 'CANVA_OAUTH_ERROR', error: '${msg}' }, '*');
            window.close();
          }
        </script>
        <p>Canva OAuth failed: ${msg}</p>
      </body></html>`);
    }
  });

  app.post('/api/canva/disconnect', (req: Request, res: Response) => {
    const cookies = parseCookies(req);
    const sid = cookies['allura_canva_sid'];
    if (sid) canvaSessions.delete(sid);
    res.clearCookie('allura_canva_sid', {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: '/',
    });
    res.json({ disconnected: true });
  });

  app.get('/api/canva/templates', async (req: Request, res: Response) => {
    const active = getActiveCanvaToken(req);
    if (!active.token) {
      res.status(401).json({
        error:
          'Canva account not connected. Connect via OAuth or set CANVA_API_TOKEN in server environment variables.',
      });
      return;
    }

    const query = typeof req.query.query === 'string' ? req.query.query.trim() : '';
    const source =
      req.query.source === 'brand-templates' || req.query.source === 'designs'
        ? req.query.source
        : 'all';

    const collected: Array<ReturnType<typeof normalizeCanvaDesign>> = [];
    const warnings: string[] = [];

    const headers = {
      Authorization: `Bearer ${active.token}`,
      Accept: 'application/json',
    };

    if (source === 'all' || source === 'brand-templates') {
      const params = new URLSearchParams();
      if (query) params.set('query', query);
      const url = `${CANVA_API_BASE}/brand-templates${params.toString() ? `?${params}` : ''}`;
      try {
        const btRes = await fetch(url, { headers });
        if (btRes.ok) {
          const data = (await btRes.json()) as { items?: Array<Record<string, unknown>> };
          (data.items || []).forEach((it) => collected.push(normalizeCanvaDesign(it, 'brand-template')));
        } else {
          const msg = await btRes.text();
          warnings.push(`Brand Templates API (${btRes.status}): ${msg.slice(0, 120)}`);
        }
      } catch (err) {
        warnings.push(
          `Brand Templates fetch error: ${err instanceof Error ? err.message : 'Unknown error'}`
        );
      }
    }

    if (source === 'all' || source === 'designs') {
      const params = new URLSearchParams({ ownership: 'any', sort_by: 'modified_descending' });
      if (query) params.set('query', query);
      const url = `${CANVA_API_BASE}/designs?${params.toString()}`;
      try {
        const dRes = await fetch(url, { headers });
        if (dRes.ok) {
          const data = (await dRes.json()) as { items?: Array<Record<string, unknown>> };
          (data.items || []).forEach((it) => collected.push(normalizeCanvaDesign(it, 'design')));
        } else {
          const msg = await dRes.text();
          warnings.push(`Designs API (${dRes.status}): ${msg.slice(0, 120)}`);
        }
      } catch (err) {
        warnings.push(`Designs fetch error: ${err instanceof Error ? err.message : 'Unknown error'}`);
      }
    }

    if (collected.length === 0 && warnings.length > 0 && warnings.every((w) => w.includes('(401)'))) {
      res.status(401).json({
        error: 'Canva API token expired or unauthorized. Please reconnect your Canva account.',
        warnings,
      });
      return;
    }

    res.json({
      items: collected,
      warnings,
      authMode: active.authMode,
    });
  });

  app.get('/api/canva/thumbnail', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    try {
      const parsed = new URL(rawUrl);
      const host = parsed.hostname.toLowerCase();
      if (
        parsed.protocol !== 'https:' ||
        (!host.endsWith('.canva.com') && !host.endsWith('.canvacdn.com'))
      ) {
        res.status(400).send('Invalid Canva thumbnail URL');
        return;
      }

      const upstream = await fetch(parsed.toString());
      if (!upstream.ok) {
        res.status(upstream.status).send('Thumbnail fetch failed');
        return;
      }
      const ct = upstream.headers.get('content-type') || 'image/png';
      const arrBuf = await upstream.arrayBuffer();
      res.setHeader('Content-Type', ct);
      res.setHeader('Cache-Control', 'private, max-age=600');
      res.send(Buffer.from(arrBuf));
    } catch {
      res.status(400).send('Malformed thumbnail URL');
    }
  });

  app.post('/api/canva/link-preview', async (req: Request, res: Response) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    try {
      const parsed = new URL(rawUrl);
      const host = parsed.hostname.toLowerCase();
      if (parsed.protocol !== 'https:' || (host !== 'canva.com' && !host.endsWith('.canva.com'))) {
        res.status(400).json({ error: 'Only https://*.canva.com URLs are supported.' });
        return;
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const upstream = await fetch(parsed.toString(), {
          signal: controller.signal,
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; AlluraCreativeStudio/1.0)',
            Accept: 'text/html',
          },
        });
        clearTimeout(timer);
        if (!upstream.ok) {
          res.json({
            publicPreviewAvailable: false,
            title: 'Canva Design Link',
            thumbnailUrl: null,
            url: parsed.toString(),
          });
          return;
        }
        const html = await upstream.text();
        const titleMatch =
          html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
          html.match(/<title>([^<]+)<\/title>/i);
        const imageMatch = html.match(
          /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i
        );
        res.json({
          publicPreviewAvailable: Boolean(titleMatch || imageMatch),
          title: titleMatch ? titleMatch[1].trim() : 'Canva Design Link',
          thumbnailUrl: imageMatch ? imageMatch[1].trim() : null,
          url: parsed.toString(),
        });
      } catch {
        clearTimeout(timer);
        res.json({
          publicPreviewAvailable: false,
          title: 'Canva Design Link',
          thumbnailUrl: null,
          url: parsed.toString(),
        });
      }
    } catch {
      res.status(400).json({ error: 'Invalid Canva URL.' });
    }
  });

  app.use((req: Request, res: Response, next) => {
    const cleanPath = (req.path || '').toLowerCase();
    if (
      cleanPath === '/alluracart-image-studio-source.zip' ||
      cleanPath === '/alluracart-netlify-deploy.zip' ||
      cleanPath.endsWith('.zip')
    ) {
      res.status(403).json({
        error: 'Code & deploy archives are locked. Only Super-Admin can export ZIPs from Administration.',
      });
      return;
    }
    next();
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.get(['/admin', '/admin/'], (req: Request, res: Response, next) => {
    if (req.path === '/admin/' || req.path === '/admin') {
      const qs = req.url.includes('?') ? `&${req.url.split('?')[1]}` : '';
      res.redirect(302, `/?portal=admin${qs}`);
      return;
    }
    next();
  });

  app.get(['/user', '/user/'], (req: Request, res: Response, next) => {
    if (req.path === '/user/' || req.path === '/user') {
      const qs = req.url.includes('?') ? `&${req.url.split('?')[1]}` : '';
      res.redirect(302, `/?portal=user${qs}`);
      return;
    }
    next();
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        ...(process.env.DISABLE_HMR === 'true' ? { hmr: false } : {}),
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Allura Creative Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Express server:', err);
  process.exit(1);
});
