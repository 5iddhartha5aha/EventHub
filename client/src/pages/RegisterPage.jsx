import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthLayout from './AuthForm.jsx';
import { Field } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Enter a valid email address';
    if (form.password.length < 8) e.password = 'Password must be at least 8 characters';
    if (form.confirm !== form.password) e.confirm = 'Passwords do not match';
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      navigate('/', { replace: true });
    } catch (err) {
      setErrors(err.status === 409 ? { email: err.message } : { ...err.details, form: Object.keys(err.details).length ? '' : err.message });
    } finally {
      setBusy(false);
    }
  };

  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }), 'aria-invalid': Boolean(errors[key]) });

  return (
    <AuthLayout title="Create your account" subtitle="Join EventHub and get tickets in seconds." footer={<>Already registered? <Link to="/login" className="font-semibold text-violet-600 hover:underline dark:text-violet-400">Log in</Link></>}>
      <form onSubmit={submit} noValidate className="space-y-4">
        {errors.form && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{errors.form}</p>}
        <Field label="Full name" htmlFor="name" error={errors.name}><input id="name" autoComplete="name" className="input" {...bind('name')} /></Field>
        <Field label="Email" htmlFor="email" error={errors.email}><input id="email" type="email" autoComplete="email" className="input" {...bind('email')} /></Field>
        <Field label="Password" htmlFor="password" error={errors.password}><input id="password" type="password" autoComplete="new-password" className="input" {...bind('password')} /></Field>
        <Field label="Confirm password" htmlFor="confirm" error={errors.confirm}><input id="confirm" type="password" autoComplete="new-password" className="input" {...bind('confirm')} /></Field>
        <button type="submit" className="btn-primary w-full" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
    </AuthLayout>
  );
}
