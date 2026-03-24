import React from 'react';
import { useAlerts } from '../contexts/AlertContext';

const ALERT_CONFIG = {
  critical: { bg: 'bg-red-50 border-red-200', icon: '🔴', badge: 'bg-red-100 text-red-700', titleClass: 'text-red-800', msgClass: 'text-red-700', btn: 'text-red-400 hover:text-red-700 hover:bg-red-100' },
  warning:  { bg: 'bg-amber-50 border-amber-200', icon: '🟡', badge: 'bg-amber-100 text-amber-700', titleClass: 'text-amber-800', msgClass: 'text-amber-700', btn: 'text-amber-400 hover:text-amber-700 hover:bg-amber-100' },
  info:     { bg: 'bg-green-50 border-green-200', icon: '🟢', badge: 'bg-green-100 text-green-700', titleClass: 'text-green-800', msgClass: 'text-green-700', btn: 'text-green-400 hover:text-green-700 hover:bg-green-100' },
  tip:      { bg: 'bg-blue-50 border-blue-200',  icon: '🔵', badge: 'bg-blue-100 text-blue-700',  titleClass: 'text-blue-800',  msgClass: 'text-blue-700',  btn: 'text-blue-400 hover:text-blue-700 hover:bg-blue-100'  }
};

export default function SmartAlerts() {
  const { alerts, loading, dismissAlert } = useAlerts();

  if (loading) {
    return (
      <div className="mb-6 p-4 rounded-xl border border-slate-200 bg-white/60 animate-pulse flex items-center gap-3">
        <div className="w-5 h-5 rounded-full bg-slate-200 shrink-0"></div>
        <div className="space-y-1.5 flex-1">
          <div className="h-3 bg-slate-200 rounded w-1/3"></div>
          <div className="h-2.5 bg-slate-100 rounded w-2/3"></div>
        </div>
      </div>
    );
  }

  if (alerts.length === 0) return null;

  const isAllGood = alerts.length === 1 && alerts[0].title === 'All Good';

  if (isAllGood) {
    return (
      <div className="mb-6 flex items-center gap-3 p-4 rounded-xl border border-green-200 bg-green-50 text-green-800 font-medium text-sm">
        <span className="text-xl">✅</span>
        Everything looks great! No alerts for today.
      </div>
    );
  }

  return (
    <section className="mb-6 space-y-2">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-base font-bold text-slate-800">🤖 Smart Alerts</span>
        <span className="text-xs font-semibold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">
          {alerts.length} insight{alerts.length !== 1 ? 's' : ''} for today
        </span>
      </div>

      <div className="space-y-2">
        {alerts.map(alert => {
          const config = ALERT_CONFIG[alert.type] || ALERT_CONFIG.info;
          return (
            <div
              key={alert.id}
              className={`flex items-start gap-3 p-3.5 rounded-xl border ${config.bg} transition-all duration-200`}
            >
              <span className="text-lg mt-0.5 shrink-0">{config.icon}</span>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-bold leading-snug ${config.titleClass}`}>{alert.title}</p>
                <p className={`text-sm mt-0.5 leading-snug ${config.msgClass}`}>{alert.message}</p>
              </div>
              <button
                onClick={() => dismissAlert(alert.id)}
                className={`shrink-0 mt-0.5 p-1.5 rounded-lg text-xs font-bold transition-colors ${config.btn}`}
                title="Dismiss"
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
