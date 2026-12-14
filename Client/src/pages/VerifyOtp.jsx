import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import FormInput from '../components/FormInput';
import Button from '../components/Button';
import Alert from '../components/Alert';
import { useAuth } from '../context/AuthContext';

export default function VerifyOtp() {
  const navigate = useNavigate();
  const location = useLocation();
  const { verifyEmail, resendOtp, getPendingEmail } = useAuth();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    const fromState = location.state?.email;
    const fromSession = getPendingEmail();
    setEmail(fromState || fromSession || '');
    if (location.state?.devOtp) {
      setDevOtp(location.state.devOtp);
    }
  }, [location.state, getPendingEmail]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const data = await verifyEmail({ email, otp });
      setDevOtp('');
      setSuccess(data.message || 'Email verified successfully!');
      setTimeout(() => navigate('/login'), 1200);
    } catch (err) {
      setError(err.message || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!email.trim()) {
      setError('Please enter your email address first to resend OTP.');
      return;
    }

    setError('');
    setSuccess('');
    setResending(true);

    try {
      const data = await resendOtp({ email: email.trim() });
      setSuccess(data.message || 'A new OTP has been sent.');
      if (data.devOtp) {
        setDevOtp(data.devOtp);
      }
    } catch (err) {
      setError(err.message || 'Failed to resend OTP');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      title="Verify your email"
      subtitle="Enter the 6-digit OTP sent to your email address"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <Alert type="error" message={error} />
        <Alert type="success" message={success} />

        {devOtp && (
          <div className="alert-warning rounded-[var(--radius-md)] px-4 py-3 text-sm flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold">Development OTP</p>
              <p className="text-xs opacity-90">
                Gmail delivery is unavailable locally. Code:{' '}
                <strong className="tracking-widest text-base font-mono">
                  {devOtp}
                </strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOtp(devOtp)}
              className="px-3 py-1.5 rounded-[var(--radius-sm)] bg-amber-400/20 border border-amber-300/40 text-xs font-semibold hover:bg-amber-400/30 cursor-pointer shrink-0"
            >
              Fill OTP
            </button>
          </div>
        )}

        <FormInput
          label="Email"
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
          autoComplete="email"
        />

        <FormInput
          label="OTP Code"
          id="otp"
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
          placeholder="Enter 6-digit OTP"
          required
          maxLength={6}
          autoComplete="one-time-code"
        />

        <div className="space-y-3">
          <Button type="submit" disabled={loading || resending || otp.length < 6}>
            {loading ? 'Verifying...' : 'Verify Email'}
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={loading || resending}
            onClick={handleResendOtp}
          >
            {resending ? 'Sending new OTP...' : 'Resend OTP'}
          </Button>
        </div>

        <p className="text-center text-sm text-[var(--text-muted)]">
          Already verified?{' '}
          <Link to="/login" className="auth-link font-medium">
            Sign in
          </Link>
        </p>

        <p className="text-center text-sm text-[var(--text-muted)]">
          Need a new account?{' '}
          <Link to="/register" className="auth-link font-medium">
            Register
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
