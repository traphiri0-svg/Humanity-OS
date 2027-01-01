import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  HeartHandshake, Building2, Globe, Users, LogOut,
  Plus, RefreshCw, ShieldCheck, AlertCircle, CheckCircle2
} from 'lucide-react';
import { supabase } from './supabase';
import './styles.css';

function App() {
  const [session, setSession] = useState(null);
  const [organisations, setOrganisations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState('login');

  const [name, setName] = useState('');
  const [type, setType] = useState('NGO');
  const [country, setCountry] = useState('South Africa');

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setError(error.message);
      setSession(data?.session ?? null);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user) {
      loadOrganisations();
    } else {
      setOrganisations([]);
    }
  }, [session?.user?.id]);

  async function loadOrganisations() {
    if (!session?.user) return;

    setLoading(true);
    setError('');

    try {
      const { data: memberships, error: memberError } =
        await supabase
          .from('organisation_members')
          .select('organisation_id, role')
          .eq('user_id', session.user.id);

      if (memberError) throw memberError;

      if (!memberships?.length) {
        setOrganisations([]);
        return;
      }

      const ids = memberships.map(item => item.organisation_id);

      const { data, error: orgError } = await supabase
        .from('organisations')
        .select('id, name, organisation_type, country, created_at')
        .in('id', ids);

      if (orgError) throw orgError;

      const results = (data || []).map(org => ({
        ...org,
        role: memberships.find(
          item => item.organisation_id === org.id
        )?.role
      }));

      setOrganisations(results);
    } catch (err) {
      setError(err.message || 'Could not load organisations.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAuth(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);

    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password
        });

        if (error) throw error;

        if (!data.session) {
          setMessage(
            'Registration successful. Check your email to confirm your account, then sign in.'
          );
          setAuthMode('login');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

        if (error) throw error;
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSaving(false);
    }
  }

  async function createOrganisation(e) {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!session?.user) {
      setError('Please sign in first.');
      return;
    }

    if (!name.trim()) {
      setError('Enter an organisation name.');
      return;
    }

    setSaving(true);

    try {
      const { data, error } = await supabase.rpc(
        'create_organisation_with_owner',
        {
          p_name: name.trim(),
          p_region: country,
          p_type: type
        }
      );

      if (error) throw error;

      if (!data) {
        throw new Error('The database did not return an organisation ID.');
      }

      setMessage('Organisation created successfully. You are the owner.');
      setName('');
      await loadOrganisations();
    } catch (err) {
      setError(err.message || 'Organisation creation failed.');
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) setError(error.message);
  }

  if (loading && !session) {
    return <div className="loading-screen">Loading HUMANITY OS...</div>;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <HeartHandshake size={25} />
          </div>
          <div>
            <strong>HUMANITY OS</strong>
            <span>IMPACTLINK ONE</span>
          </div>
        </div>

        {session && (
          <button className="secondary-btn" onClick={signOut}>
            <LogOut size={16} /> Sign out
          </button>
        )}
      </header>

      <main className="main-content">
        {!session ? (
          <section className="auth-card">
            <div className="eyebrow">GLOBAL IMPACT COORDINATION</div>
            <h1>{authMode === 'login' ? 'Welcome back.' : 'Create your account.'}</h1>
            <p>Sign in to access your HUMANITY OS workspace.</p>

            <form onSubmit={handleAuth}>
              <label>Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
              />

              <label>Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="At least 6 characters"
              />

              <button className="primary-btn" disabled={saving}>
                {saving ? 'Please wait...' :
                  authMode === 'login' ? 'Sign in' : 'Create account'}
              </button>
            </form>

            <p className="switch-auth">
              {authMode === 'login'
                ? "Don't have an account? "
                : 'Already registered? '}
              <button
                type="button"
                onClick={() =>
                  setAuthMode(authMode === 'login' ? 'signup' : 'login')
                }
              >
                {authMode === 'login' ? 'Register' : 'Sign in'}
              </button>
            </p>
          </section>
        ) : (
          <>
            <section className="welcome">
              <div>
                <div className="eyebrow">YOUR WORKSPACE</div>
                <h1>Make action count.</h1>
                <p>
                  Coordinate organisations, resources and measurable impact.
                </p>
              </div>
              <ShieldCheck size={42} />
            </section>

            <section className="user-card">
              <Users size={20} />
              <div>
                <strong>Signed in</strong>
                <span>{session.user.email}</span>
              </div>
            </section>

            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2><Building2 size={20} /> Create organisation</h2>
                  <p>Register an organisation in the impact network.</p>
                </div>
              </div>

              <form onSubmit={createOrganisation}>
                <label>Organisation name</label>
                <input
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. Raphiri Foundation"
                />

                <label>Organisation type</label>
                <select
                  value={type}
                  onChange={e => setType(e.target.value)}
                >
                  <option value="NGO">NGO</option>
                  <option value="Non-profit">Non-profit</option>
                  <option value="Government">Government</option>
                  <option value="Business">Business</option>
                  <option value="Community organisation">Community organisation</option>
                  <option value="Other">Other</option>
                </select>

                <label>Country</label>
                <select
                  value={country}
                  onChange={e => setCountry(e.target.value)}
                >
                  <option>South Africa</option>
                  <option>Botswana</option>
                  <option>Namibia</option>
                  <option>Lesotho</option>
                  <option>Eswatini</option>
                  <option>Zimbabwe</option>
                  <option>Other</option>
                </select>

                <button className="primary-btn" disabled={saving}>
                  <Plus size={17} />
                  {saving ? 'Creating...' : 'Create organisation'}
                </button>
              </form>
            </section>

            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2><Globe size={20} /> Your organisations</h2>
                  <p>Organisations connected to your account.</p>
                </div>
                <button
                  className="refresh-btn"
                  onClick={loadOrganisations}
                  disabled={loading}
                >
                  <RefreshCw size={16} /> Refresh
                </button>
              </div>

              {loading ? (
                <p>Loading organisations...</p>
              ) : organisations.length === 0 ? (
                <div className="empty-state">
                  <Building2 size={30} />
                  <p>You have not registered an organisation yet.</p>
                </div>
              ) : (
                <div className="organisation-list">
                  {organisations.map(org => (
                    <div className="organisation-card" key={org.id}>
                      <div className="organisation-icon">
                        <Building2 size={22} />
                      </div>
                      <div className="organisation-info">
                        <strong>{org.name}</strong>
                        <span>{org.organisation_type} · {org.country}</span>
                        <small>Role: {org.role || 'Member'}</small>
                      </div>
                      <CheckCircle2 size={20} className="success-icon" />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {message && (
          <div className="notice success-message">
            <CheckCircle2 size={18} /> {message}
          </div>
        )}

        {error && (
          <div className="notice error-message">
            <AlertCircle size={18} /> {error}
          </div>
        )}

        <footer>
          HUMANITY OS · IMPACTLINK ONE
          <span>Prototype · Responsible impact coordination</span>
        </footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
