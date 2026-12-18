
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Mail,
  ShieldCheck,
  ArrowRight,
  Loader2,
  RefreshCw,
  ArrowLeft,
} from "lucide-react";

import AuthLayout from "../Components/AuthLayout.jsx";
import { verifyEmail, resendOTP } from "../Services/AuthServices.js";

const OTP_LENGTH = 6;

const VerifyEmail = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email || "";

  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(""));
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [timer, setTimer] = useState(60);

  const inputRefs = useRef([]);

  useEffect(() => {
    if (timer <= 0) return;

    const interval = setInterval(() => {
      setTimer((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [timer]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;

    setError("");
    setSuccess("");

    if (value.length > 1) {
      const digits = value.slice(0, OTP_LENGTH).split("");
      const updatedOtp = Array(OTP_LENGTH).fill("");

      digits.forEach((digit, i) => {
        updatedOtp[i] = digit;
      });

      setOtp(updatedOtp);
      inputRefs.current[Math.min(digits.length, OTP_LENGTH - 1)]?.focus();
      return;
    }

    const updatedOtp = [...otp];
    updatedOtp[index] = value;
    setOtp(updatedOtp);

    if (value && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }

    if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }

    if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const enteredOtp = otp.join("");

    if (enteredOtp.length !== OTP_LENGTH) {
      setError("Please enter the complete 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);

      await verifyEmail({
        email,
        otp: enteredOtp,
      });

      setSuccess("Email verified successfully!");

      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1200);
    } catch (err) {
      setError(
        err.response?.data?.message || "OTP verification failed."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError("");
    setSuccess("");

    try {
      setResending(true);

      await resendOTP(email);

      setOtp(Array(OTP_LENGTH).fill(""));
      setTimer(60);
      setSuccess("A new verification code has been sent.");

      inputRefs.current[0]?.focus();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to resend OTP. Please try again."
      );
    } finally {
      setResending(false);
    }
  };

  if (!email) {
    return (
      <AuthLayout
        title="Email verification"
        subtitle="Please register or request verification again."
      >
        <div className="space-y-5 text-center">
          <p className="text-sm text-slate-500">
            We couldn't find your email address.
          </p>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 font-semibold text-blue-600"
          >
            <ArrowLeft size={17} />
            Back to registration
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Verify your email"
      subtitle="Enter the 6-digit verification code sent to your email."
    >
      <div className="space-y-6">
        <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
          <div className="rounded-lg bg-white p-2.5 text-blue-600 shadow-sm">
            <Mail size={21} />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-500">Verification code sent to</p>
            <p className="truncate text-sm font-semibold text-slate-800">
              {email}
            </p>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {success && (
          <div role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-6">
          <div>
            <label className="mb-3 block text-sm font-semibold text-slate-700">
              Enter 6-digit verification code
            </label>

            <div className="flex justify-between gap-2 sm:gap-3">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(element) => {
                    inputRefs.current[index] = element;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={index === 0 ? OTP_LENGTH : 1}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  disabled={loading}
                  aria-label={`OTP digit ${index + 1}`}
                  className="h-12 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white text-center text-xl font-bold text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:bg-slate-100 sm:h-14"
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || otp.join("").length !== OTP_LENGTH}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Verifying...
              </>
            ) : (
              <>
                Verify email
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <div className="text-center">
          <p className="text-sm text-slate-500">Didn't receive the code?</p>

          {timer > 0 ? (
            <p className="mt-2 text-sm text-slate-400">
              Resend code in{" "}
              <span className="font-semibold text-blue-600">{timer}s</span>
            </p>
          ) : (
            <button
              type="button"
              onClick={handleResendOtp}
              disabled={resending}
              className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 disabled:opacity-60"
            >
              {resending ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <RefreshCw size={16} />
              )}
              {resending ? "Sending..." : "Resend verification code"}
            </button>
          )}
        </div>

        <div className="flex items-center justify-center gap-2 border-t border-slate-100 pt-5 text-xs text-slate-400">
          <ShieldCheck size={16} className="text-green-600" />
          Your account verification is secure.
        </div>

        <p className="text-center text-sm">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 font-semibold text-slate-500 hover:text-blue-600"
          >
            <ArrowLeft size={16} />
            Back to registration
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default VerifyEmail;
