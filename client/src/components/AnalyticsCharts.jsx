import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTheme } from '../context/ThemeContext.jsx';
import { formatPrice } from '../utils/format.js';

const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });
const shortDay = (day) => new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

/** One hue per theme (each chart has a single series, so no legend is needed). */
function useChartColors() {
  const dark = useTheme().theme === 'dark';
  return { series: dark ? '#8b5cf6' : '#7c3aed', grid: dark ? '#1e293b' : '#e2e8f0', text: dark ? '#94a3b8' : '#64748b' };
}

function ChartTooltip({ active, payload, label, title }) {
  if (!active || !payload?.length) return null;
  const { revenue, tickets } = payload[0].payload;
  return (
    <div className="card px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold">{title(label)}</p>
      <p>{formatPrice(revenue)}</p>
      <p className="text-slate-500">{tickets} ticket{tickets === 1 ? '' : 's'}</p>
    </div>
  );
}

const axes = (color) => ({ tick: { fill: color, fontSize: 12 }, tickLine: false, axisLine: false });

export function RevenueChart({ data }) {
  const c = useChartColors();
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={c.grid} vertical={false} />
        <XAxis dataKey="date" tickFormatter={shortDay} minTickGap={24} {...axes(c.text)} />
        <YAxis tickFormatter={(v) => `₹${compact.format(v)}`} width={56} {...axes(c.text)} />
        <Tooltip content={<ChartTooltip title={shortDay} />} />
        {/* Straight segments: a smoothed curve would invent values between days. */}
        <Area dataKey="revenue" type="linear" stroke={c.series} strokeWidth={2} fill={c.series} fillOpacity={0.12} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function CategoryChart({ data }) {
  const c = useChartColors();
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={c.grid} horizontal={false} />
        <XAxis type="number" tickFormatter={(v) => `₹${compact.format(v)}`} {...axes(c.text)} />
        <YAxis type="category" dataKey="label" width={92} {...axes(c.text)} />
        <Tooltip cursor={{ fill: c.grid, opacity: 0.4 }} content={<ChartTooltip title={(l) => l} />} />
        <Bar dataKey="revenue" fill={c.series} radius={[0, 4, 4, 0]} maxBarSize={28} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}
