'use client';
import { useState } from 'react';
import { palette } from '@/lib/theme';
import { useToast } from '../../components/Toast';
import { AuthShell } from '../../components/AuthShell';

interface SalesmanAuthFormProps {
  onLoginSuccess: (user: any) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  cardBg: string;
  borderColor: string;
  textColor: string;
  inputBg: string;
}

export default function SalesmanAuthForm({
  onLoginSuccess,
  theme,
  toggleTheme,
  cardBg,
  borderColor,
  textColor,
  inputBg,
}: SalesmanAuthFormProps) {
  const notify = useToast();
  const [isRegistering, setIsRegistering] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regInvite, setRegInvite] = useState('');
  const [regError, setRegError] = useState('');

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setLoginError('');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setLoginPassword('');
        onLoginSuccess(data.user);
      } else {
        setLoginError(data.error || 'Sign in failed. Please try again.');
      }
    } catch (err: any) {
      setLoginError('Connection error: ' + err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setRegError('');
    setBusy(true);
    try {
      const res = await fetch('/api/salesman', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: regName, email: regEmail, phone: regPhone, password: regPassword, inviteCode: regInvite }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Account created. You can sign in now.', 'success');
        setIsRegistering(false);
        setLoginEmail(regEmail);
        setRegName(''); setRegEmail(''); setRegPhone(''); setRegPassword(''); setRegInvite('');
      } else {
        setRegError(data.error || 'Registration failed.');
      }
    } catch (err: any) {
      setRegError('Server connection error: ' + err.message);
    } finally {
      setBusy(false);
    }
  }

  const field: React.CSSProperties = { width: '100%', minHeight: '48px', padding: '12px 14px', borderRadius: '12px', border: `1px solid ${borderColor}`, backgroundColor: inputBg, color: textColor, fontSize: '16px' };
  const label: React.CSSProperties = { display: 'block', fontSize: '14px', fontWeight: 600, color: palette.muted, marginBottom: '6px' };
  const errorBox: React.CSSProperties = { backgroundColor: 'var(--danger-soft)', border: '1px solid var(--danger-border)', color: 'var(--danger)', fontSize: '14px', fontWeight: 600, padding: '12px', borderRadius: '12px' };
  const primary = (color: string): React.CSSProperties => ({ width: '100%', minHeight: '50px', backgroundColor: color, color: '#fff', border: 'none', borderRadius: '12px', fontWeight: 700, fontSize: '16px', cursor: 'pointer', opacity: busy ? 0.7 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' });

  return (
    <AuthShell badge="Salesman" title={isRegistering ? 'Create your account' : 'Welcome back'} subtitle={isRegistering ? 'You will need the invite code from your admin.' : 'Book orders, collect dues and track your sales.'} theme={theme} toggleTheme={toggleTheme}>
      <div role="tablist" style={{ display: 'flex', backgroundColor: inputBg, borderRadius: 14, padding: 4, border: `1px solid ${borderColor}` }}>
        {[{ k: false, t: 'Sign in' }, { k: true, t: 'Register' }].map(({ k, t }) => (
          <button key={t} type="button" role="tab" aria-selected={isRegistering === k} onClick={() => setIsRegistering(k)}
            style={{ flex: 1, minHeight: 44, fontSize: 15, fontWeight: 700, borderRadius: 11, border: 'none', cursor: 'pointer', background: isRegistering === k ? 'var(--accent)' : 'transparent', color: isRegistering === k ? '#fff' : palette.muted }}>
            {t}
          </button>
        ))}
      </div>

      {!isRegistering ? (
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {loginError && <div role="alert" style={errorBox}>{loginError}</div>}
          <div>
            <label style={label} htmlFor="login-email">Email</label>
            <input id="login-email" type="email" autoComplete="username" autoFocus value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} required style={field} placeholder="you@company.com" />
          </div>
          <div>
            <label style={label} htmlFor="login-password">Password</label>
            <div style={{ position: 'relative' }}>
              <input id="login-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} required style={{ ...field, paddingRight: 76 }} />
              <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{ position: 'absolute', right: 6, top: 6, minHeight: 38, padding: '0 12px', borderRadius: 10, border: 'none', background: 'transparent', color: palette.muted, fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>
          <button type="submit" disabled={busy} style={primary('var(--accent-grad)')}>{busy && <span className="spinner" />}{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
      ) : (
        <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {regError && <div role="alert" style={errorBox}>{regError}</div>}
          <div><label style={label} htmlFor="reg-name">Full name</label><input id="reg-name" value={regName} onChange={(e) => setRegName(e.target.value)} required style={field} placeholder="Ali Raza" /></div>
          <div><label style={label} htmlFor="reg-email">Email</label><input id="reg-email" type="email" autoComplete="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} required style={field} placeholder="ali@company.com" /></div>
          <div><label style={label} htmlFor="reg-phone">Phone</label><input id="reg-phone" type="tel" inputMode="tel" value={regPhone} onChange={(e) => setRegPhone(e.target.value)} required style={field} placeholder="0300 1234567" /></div>
          <div><label style={label} htmlFor="reg-pass">Password (8+ characters)</label><input id="reg-pass" type="password" autoComplete="new-password" minLength={8} value={regPassword} onChange={(e) => setRegPassword(e.target.value)} required style={field} /></div>
          <div><label style={label} htmlFor="reg-invite">Invite code</label><input id="reg-invite" autoComplete="off" value={regInvite} onChange={(e) => setRegInvite(e.target.value)} required style={field} /></div>
          <button type="submit" disabled={busy} style={primary('var(--accent-grad)')}>{busy && <span className="spinner" />}{busy ? 'Creating…' : 'Create account'}</button>
        </form>
      )}
    </AuthShell>
  );
}
