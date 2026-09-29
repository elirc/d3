interface UsageBarProps {
  consumed: number;
  max: number;
}

export function UsageBar({ consumed, max }: UsageBarProps) {
  const pct = Math.min(100, Math.round((consumed / Math.max(1, max)) * 100));
  return (
    <div>
      <div className="mb-2 text-sm">Usage this period</div>
      <div className="h-2 rounded-full bg-white/20">
        <div className="h-2 rounded-full bg-accent-500" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1 text-xs text-slate-400">
        {consumed.toLocaleString()} / {max.toLocaleString()}
      </div>
    </div>
  );
}
