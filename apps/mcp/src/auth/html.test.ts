import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vite-plus/test'
import { CONSENT_SCRIPT, CONSENT_SCRIPT_HASH, consentRedirectOrigins, securityHeaders } from './html.ts'

describe('同意画面のスクリプト', () => {
  it('CSP のハッシュが中身と一致する（違うとブラウザがスクリプトを止める）', () => {
    const hash = `sha256-${createHash('sha256').update(CONSENT_SCRIPT).digest('base64')}`
    expect(hash).toBe(CONSENT_SCRIPT_HASH)
  })
  it('CSP はそのハッシュのスクリプトだけを許す', () => {
    const csp = securityHeaders([]).get('Content-Security-Policy')!
    const scriptSrc = csp.split(';').find((d) => d.trim().startsWith('script-src'))!
    expect(scriptSrc.trim()).toBe(`script-src '${CONSENT_SCRIPT_HASH}'`)
  })
})

describe('同意フォームの送信後の転送', () => {
  const access = 'https://team.cloudflareaccess.com/cdn-cgi/access/sso/oidc/x/authorization'
  const formAction = (redirectUri: string) =>
    securityHeaders(consentRedirectOrigins(access, redirectUri))
      .get('Content-Security-Policy')!
      .split(';')
      .find((d) => d.trim().startsWith('form-action'))!
      .trim()

  it('Access とクライアントの戻り先を許す（無いと Access にログイン済みのとき claude.ai へ戻れない）', () => {
    expect(formAction('https://claude.ai/api/mcp/auth_callback')).toBe(
      "form-action 'self' https://team.cloudflareaccess.com https://claude.ai",
    )
  })
  it('ローカルのアプリはポートまで含めて許す', () => {
    expect(formAction('http://127.0.0.1:62621/callback')).toBe(
      "form-action 'self' https://team.cloudflareaccess.com http://127.0.0.1:62621",
    )
  })
})
