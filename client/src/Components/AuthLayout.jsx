
import { Package, Truck, ShieldCheck, MapPin, BarChart3 } from "lucide-react";

const AuthLayout = ({ children, title, subtitle }) => {
  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-2">
      {/* Left branding panel */}
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#101d3a] p-12 text-white lg:flex xl:p-16">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="rounded-xl bg-blue-500 p-2.5">
            <Package size={25} />
          </div>
          <span className="text-xl font-bold tracking-tight">
            Deliver<span className="text-blue-400">Flow</span>
          </span>
        </div>

        <div className="relative z-10 max-w-lg">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-blue-100">
            <ShieldCheck size={16} />
            Smart delivery management
          </div>

          <h1 className="text-4xl font-bold leading-tight xl:text-5xl">
            Manage every delivery.
            <span className="mt-2 block text-blue-400">
              From one place.
            </span>
          </h1>

          <p className="mt-6 max-w-md text-base leading-7 text-slate-300">
            Track orders, manage drivers, monitor deliveries and keep your
            operations running smoothly with one powerful dashboard.
          </p>

          <div className="mt-12 grid grid-cols-2 gap-4">
            {[
              { icon: Truck, label: "Driver management" },
              { icon: MapPin, label: "Live delivery tracking" },
              { icon: BarChart3, label: "Performance insights" },
              { icon: ShieldCheck, label: "Secure operations" },
            ].map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4"
              >
                <Icon size={19} className="shrink-0 text-blue-400" />
                <span className="text-sm text-slate-200">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-sm text-slate-400">
          © {new Date().getFullYear()} DeliverFlow. All rights reserved.
        </p>
      </section>

      {/* Right form panel */}
      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="rounded-xl bg-blue-600 p-2.5 text-white">
              <Package size={23} />
            </div>
            <span className="text-xl font-bold text-slate-900">
              Deliver<span className="text-blue-600">Flow</span>
            </span>
          </div>

          <div className="mb-8">
            <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-blue-600">
              Delivery Management Console
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              {subtitle}
            </p>
          </div>

          {children}
        </div>
      </section>
    </div>
  );
};

export default AuthLayout;
