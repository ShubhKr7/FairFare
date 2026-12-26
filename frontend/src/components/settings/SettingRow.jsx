import { ChevronRight } from "lucide-react";

// One polished settings row
const SettingRow = ({
  icon: Icon,
  iconClass,
  title,
  subtitle,
  onClick,
  right,
  danger,
  disabled,
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={`group w-full flex items-center gap-4 p-4 rounded-2xl border transition-all duration-300 text-left ${
      disabled
        ? "border-white/5 bg-white/[0.02] opacity-60 cursor-not-allowed"
        : danger
        ? "border-red-500/15 bg-red-500/[0.04] hover:bg-red-500/10 hover:border-red-500/30"
        : "border-white/5 bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/15"
    }`}
  >
    <div
      className={`shrink-0 w-11 h-11 rounded-xl flex items-center justify-center border ${iconClass}`}
    >
      <Icon className="w-5 h-5" />
    </div>
    <div className="flex-1 min-w-0">
      <p
        className={`text-sm font-semibold tracking-tight ${
          danger ? "text-red-300" : "text-white"
        }`}
      >
        {title}
      </p>
      {subtitle && <p className="text-xs text-zinc-500 mt-0.5 truncate">{subtitle}</p>}
    </div>
    {right}
    {!right && (
      <ChevronRight
        className={`w-4 h-4 shrink-0 transition-all duration-300 group-hover:translate-x-1 ${
          danger ? "text-red-400/50 group-hover:text-red-300" : "text-zinc-600 group-hover:text-zinc-300"
        }`}
      />
    )}
  </button>
);

export default SettingRow;