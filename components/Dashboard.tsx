
import React, { useState } from 'react';
import { AnalysisResult, StaffingRecommendation, BottleneckDetail, MicroInefficiency } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend, LineChart, Line, AreaChart, Area
} from 'recharts';
import { 
  TrendingUp, Activity, DollarSign, ShieldAlert, 
  Target, Zap, Clock, AlertTriangle, CheckCircle, 
  BrainCircuit, History, ArrowLeftRight, Users, 
  ChevronRight, Download, Info, BarChart3, InfoIcon,
  ArrowUpRight, ArrowDownRight, Layers, LayoutDashboard,
  CheckCircle2, Gauge, FileSpreadsheet, ListFilter,
  Eye, MousePointer2, Timer, Link2
} from 'lucide-react';

interface DashboardProps {
  data: AnalysisResult;
  onReset: () => void;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TIME_BLOCKS = ['00-04', '04-08', '08-12', '12-16', '16-20', '20-24'];

const exportToCSV = (data: any[], filename: string) => {
  if (!data || data.length === 0) return;
  const headers = Object.keys(data[0]);
  const csvRows = [];
  csvRows.push(headers.join(','));
  for (const row of data) {
    const values = headers.map(header => {
      const val = row[header];
      const escaped = ('' + val).replace(/"/g, '""');
      return `"${escaped}"`;
    });
    csvRows.push(values.join('\n'));
  }
  const csvString = csvRows.join('\n');
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const Card: React.FC<{ 
  title: string; 
  icon: React.ReactNode; 
  children: React.ReactNode; 
  className?: string;
  insight?: string; 
  headerAction?: React.ReactNode;
}> = ({ title, icon, children, className = "", insight, headerAction }) => (
  <div className={`bg-slate-800/40 border border-slate-700/60 rounded-2xl p-6 shadow-xl backdrop-blur-sm flex flex-col ${className}`}>
    <div className="flex items-center justify-between mb-6">
      <div className="flex items-center gap-2.5">
        <div className="p-2 bg-slate-700/50 rounded-xl text-blue-400">
          {icon}
        </div>
        <h3 className="text-sm font-bold text-slate-200 tracking-tight uppercase">{title}</h3>
      </div>
      {headerAction && <div>{headerAction}</div>}
    </div>
    <div className="flex-grow">
      {children}
    </div>
    {insight && (
      <div className="mt-6 pt-4 border-t border-slate-700/30">
        <div className="flex items-start gap-2">
          <Info className="w-3.5 h-3.5 text-blue-400 mt-0.5" />
          <p className="text-[11px] text-slate-400 leading-relaxed italic">
            <span className="font-bold text-slate-300 not-italic">Diagnostic Context:</span> {insight}
          </p>
        </div>
      </div>
    )}
  </div>
);

const Metric: React.FC<{ 
  label: string; 
  value: string | number; 
  baseline?: string | number;
  subtext?: string; 
  color?: string;
  tooltip: string;
  delta?: number;
  isImprovement?: boolean;
}> = ({ label, value, baseline, subtext, color = "text-slate-100", tooltip, delta, isImprovement }) => (
  <div className="group relative bg-slate-800/60 rounded-2xl p-6 border border-slate-700/50 transition-all hover:bg-slate-800 hover:border-slate-600">
    <div className="flex items-center justify-between mb-2">
      <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">{label}</p>
      <InfoIcon className="w-4 h-4 text-slate-600 cursor-help hover:text-blue-400 transition-colors" />
    </div>
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline gap-3">
        <p className={`text-3xl font-black ${color}`}>{value}</p>
        {delta !== undefined && (
          <div className={`flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full ${
            isImprovement ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
          }`}>
            {isImprovement ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
            {Math.abs(delta)}%
          </div>
        )}
      </div>
      {baseline !== undefined && <p className="text-[10px] text-slate-500 font-medium tracking-tight">Baseline: <span className="text-slate-400">{baseline}</span></p>}
    </div>
    {subtext && <p className="text-[10px] text-slate-500 mt-2 font-medium tracking-wide uppercase">{subtext}</p>}
  </div>
);

const Dashboard: React.FC<DashboardProps> = ({ data, onReset }) => {
  const [viewMode, setViewMode] = useState<'capacity' | 'staffing' | 'comparison' | 'bottlenecks'>('capacity');

  const getHeatmapColor = (intensity: number) => {
    if (intensity === 0) return 'bg-slate-800';
    if (intensity < 3) return 'bg-emerald-500/30';
    if (intensity < 6) return 'bg-amber-500/50';
    if (intensity < 8) return 'bg-orange-500/70';
    return 'bg-red-500/90';
  };

  const getHeatmapValue = (day: string, time: string) => {
    const point = data.temporal_heatmap?.find(p => 
      p.day.substring(0, 3).toLowerCase() === day.substring(0, 3).toLowerCase() && 
      p.time_block === time
    );
    return point ? point.intensity : 0;
  };

  const comp = data.historical_comparison;
  const base = data.baseline_metrics;

  const ExportButton = ({ dataToExport, filename }: { dataToExport: any[], filename: string }) => (
    <button 
      onClick={(e) => {
        e.stopPropagation();
        exportToCSV(dataToExport, filename);
      }}
      className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600 border border-blue-500/30 rounded-lg text-[10px] font-bold text-blue-400 transition-all uppercase tracking-widest hover:text-white group"
      title="Export to CSV"
    >
      <FileSpreadsheet className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
      <span>Export CSV</span>
    </button>
  );

  return (
    <div className="space-y-8 pb-10">
      
      {/* HEADER SECTION */}
      <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 border border-blue-500/20 rounded-3xl p-8 relative overflow-hidden shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row gap-8 items-start">
          <div className="shrink-0 p-4 bg-blue-500/10 rounded-2xl border border-blue-500/20 relative">
             <BrainCircuit className="w-10 h-10 text-blue-400" />
             <div className="absolute -top-1 -right-1 bg-emerald-500 text-[8px] font-black text-white px-1.5 py-0.5 rounded-full shadow-lg uppercase tracking-tighter">Pro 3.0</div>
          </div>
          <div className="flex-1">
            <h3 className="text-blue-400 text-xs font-black uppercase tracking-[0.2em] mb-3">Enterprise Operational Intelligence</h3>
            <p className="text-slate-100 text-xl font-medium leading-relaxed max-w-4xl">
              {data.executive_summary}
            </p>
            <div className="mt-4 flex items-center gap-2">
               <div className="h-1.5 w-32 bg-slate-700 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500" style={{ width: `${data.confidence_score}%` }} />
               </div>
               <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Confidence: {data.confidence_score}%</span>
            </div>
          </div>
          <div className="shrink-0 w-full md:w-auto flex flex-col gap-2">
             <div className="flex flex-wrap gap-2">
                <button onClick={() => setViewMode('capacity')} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-wider border ${viewMode === 'capacity' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400'}`}>
                  <LayoutDashboard className="w-3.5 h-3.5" /> Overview
                </button>
                <button onClick={() => setViewMode('bottlenecks')} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-wider border ${viewMode === 'bottlenecks' ? 'bg-rose-600 border-rose-500 text-white shadow-[0_0_15px_rgba(239,68,68,0.2)]' : 'bg-slate-800 border-slate-700 text-slate-400'}`}>
                  <MousePointer2 className="w-3.5 h-3.5" /> Bottlenecks
                </button>
                <button onClick={() => setViewMode('staffing')} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-wider border ${viewMode === 'staffing' ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400'}`}>
                  <Users className="w-3.5 h-3.5" /> Staffing
                </button>
                <button onClick={() => setViewMode('comparison')} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-wider border ${viewMode === 'comparison' ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400'}`}>
                  <History className="w-3.5 h-3.5" /> Trends
                </button>
             </div>
             <button onClick={onReset} className="w-full text-[10px] font-bold uppercase tracking-widest text-slate-500 hover:text-white transition-colors py-2.5 px-4 bg-slate-900/50 border border-slate-800 rounded-xl">
               New Analysis
             </button>
          </div>
        </div>
      </div>

      {/* KPI GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Metric label="SLA Breach Rate" value={`${data.summary_metrics.sla_breach_rate_percent}%`} baseline={`${base.sla_breach_rate_percent}%`} color={data.summary_metrics.sla_breach_rate_percent > 15 ? "text-red-400" : "text-emerald-400"} tooltip="SLA health vs baseline." delta={comp.breach_rate_change_percent} isImprovement={comp.is_improvement.breach_rate} />
        <Metric label="Est. Monthly Loss" value={`$${(data.financial_impact.estimated_monthly_loss / 1000).toFixed(1)}k`} baseline={`$${(base.estimated_monthly_loss / 1000).toFixed(1)}k`} color="text-rose-400" subtext="Revenue Leakage" tooltip="Quantified financial friction." delta={comp.loss_change_percent} isImprovement={comp.is_improvement.loss} />
        <Metric label="Resolution Time" value={`${data.summary_metrics.avg_resolution_time_hours.toFixed(1)}h`} baseline={`${base.avg_resolution_time_hours.toFixed(1)}h`} color="text-blue-400" subtext="Cycle Efficiency" tooltip="Average time to resolve." delta={comp.resolution_time_change_percent} isImprovement={comp.is_improvement.resolution_time} />
        <Metric label="Friction Events" value={data.micro_inefficiencies?.length || 0} baseline="0" subtext="Detected Inefficiencies" tooltip="Specific process frictions detected." />
      </div>

      {/* VIEW MODES */}
      {viewMode === 'bottlenecks' ? (
        <div className="space-y-8 animate-fade-in">
           <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card title="Operational Bottleneck Explorer" icon={<Timer className="w-4 h-4" />} insight="Analysis of the most significant delays within the service lifecycle.">
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart layout="vertical" data={data.bottleneck_details} margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={true} vertical={false} />
                      <XAxis type="number" stroke="#64748b" fontSize={10} />
                      <YAxis type="category" dataKey="process_step" stroke="#64748b" fontSize={10} width={80} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #1e293b' }} />
                      <Bar dataKey="avg_delay_hours" name="Avg Delay (h)" fill="#ef4444" radius={[0, 4, 4, 0]} barSize={20} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card title="Micro-Inefficiency Radar" icon={<Eye className="w-4 h-4" />} insight="Granular frictions identified by Pro 3.0 intelligence that usually evade standard reporting.">
                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                  {data.micro_inefficiencies.map((item, i) => (
                    <div key={i} className="p-4 bg-slate-900/40 border border-slate-700/50 rounded-xl hover:border-blue-500/30 transition-all flex items-start gap-4">
                        <div className={`p-2 rounded-lg shrink-0 ${
                          item.impact_score > 7 ? 'bg-red-500/10 text-red-400' : 'bg-amber-500/10 text-amber-400'
                        }`}>
                          <Link2 className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[10px] text-blue-400 font-black uppercase tracking-widest">{item.category} @ {item.stage}</span>
                            <span className="text-[10px] text-slate-500 font-bold">Impact: {item.impact_score}/10</span>
                          </div>
                          <p className="text-xs text-slate-200 leading-relaxed">{item.description}</p>
                        </div>
                    </div>
                  ))}
                </div>
              </Card>
           </div>
           
           <Card title="Strategic Correction Engine" icon={<Zap className="w-4 h-4" />} insight="AI-prioritized roadmap for bottleneck resolution.">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {data.bottleneck_details.map((b, idx) => (
                  <div key={idx} className="p-5 bg-slate-900/60 border border-slate-700 rounded-2xl flex flex-col gap-4 group hover:bg-slate-800 transition-all">
                     <div className="flex items-center justify-between">
                        <h4 className="text-xs font-black text-slate-100 uppercase truncate pr-2">{b.process_step}</h4>
                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${
                          b.frequency === 'High' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-slate-700 text-slate-400'
                        }`}>{b.frequency} Frequency</span>
                     </div>
                     <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-rose-500/10 rounded-lg"><Clock className="w-3 h-3 text-rose-400" /></div>
                        <span className="text-lg font-black text-white">{b.avg_delay_hours}h <span className="text-[10px] text-slate-500 font-normal">avg delay</span></span>
                     </div>
                     <div className="mt-2 pt-4 border-t border-slate-700/50">
                        <p className="text-[10px] text-blue-400 font-bold uppercase mb-1 tracking-widest">Recommended Action</p>
                        <p className="text-xs text-slate-400 leading-relaxed italic">"{b.recommendation}"</p>
                     </div>
                  </div>
                ))}
              </div>
           </Card>
        </div>
      ) : viewMode === 'comparison' ? (
        <div className="space-y-8">
           <Card title="Benchmark Comparison Matrix" icon={<History className="w-4 h-4" />} insight={`Comparison of current execution against ${comp.period_label} historical benchmarks.`}>
             <div className="overflow-x-auto">
               <table className="w-full text-left text-sm">
                 <thead>
                    <tr className="border-b border-slate-700 text-slate-500 font-bold uppercase text-[10px] tracking-widest">
                      <th className="px-6 py-4">Metric Segment</th>
                      <th className="px-6 py-4">Current Period</th>
                      <th className="px-6 py-4">Baseline ({comp.period_label})</th>
                      <th className="px-6 py-4">Variance</th>
                      <th className="px-6 py-4">Status</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-700/50">
                    <tr className="hover:bg-slate-700/20 transition-colors">
                      <td className="px-6 py-5 font-bold text-slate-200">SLA Breach Rate</td>
                      <td className="px-6 py-5 text-slate-100 font-black">{data.summary_metrics.sla_breach_rate_percent}%</td>
                      <td className="px-6 py-5 text-slate-400">{base.sla_breach_rate_percent}%</td>
                      <td className={`px-6 py-5 font-black ${comp.is_improvement.breach_rate ? 'text-emerald-400' : 'text-red-400'}`}>{comp.breach_rate_change_percent > 0 ? '+' : ''}{comp.breach_rate_change_percent}%</td>
                      <td className="px-6 py-5">
                         <div className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border ${comp.is_improvement.breach_rate ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                            {comp.is_improvement.breach_rate ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />} {comp.is_improvement.breach_rate ? 'Target Met' : 'Check Process'}
                         </div>
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-700/20 transition-colors">
                      <td className="px-6 py-5 font-bold text-slate-200">Resolution velocity</td>
                      <td className="px-6 py-5 text-slate-100 font-black">{data.summary_metrics.avg_resolution_time_hours}h</td>
                      <td className="px-6 py-5 text-slate-400">{base.avg_resolution_time_hours}h</td>
                      <td className={`px-6 py-5 font-black ${comp.is_improvement.resolution_time ? 'text-emerald-400' : 'text-red-400'}`}>{comp.resolution_time_change_percent > 0 ? '+' : ''}{comp.resolution_time_change_percent}%</td>
                      <td className="px-6 py-5">
                        <div className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border ${comp.is_improvement.resolution_time ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                          {comp.is_improvement.resolution_time ? <Zap className="w-3 h-3" /> : <Clock className="w-3 h-3" />} {comp.is_improvement.resolution_time ? 'Optimized' : 'Friction'}
                        </div>
                      </td>
                    </tr>
                 </tbody>
               </table>
             </div>
           </Card>
        </div>
      ) : viewMode === 'staffing' ? (
        <div className="space-y-8 animate-fade-in">
           <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <Card title="Staffing Optimization ROI" icon={<Target className="w-4 h-4" />} className="lg:col-span-1">
                <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-slate-900/60 rounded-2xl border border-slate-700/50">
                          <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Delay Cut</span>
                          <p className="text-xl font-black text-emerald-400">-{data.staffing_roi.estimated_delay_reduction_percent}%</p>
                      </div>
                      <div className="p-4 bg-slate-900/60 rounded-2xl border border-slate-700/50">
                          <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">SLA Gain</span>
                          <p className="text-xl font-black text-blue-400">+{data.staffing_roi.sla_adherence_improvement_percent}%</p>
                      </div>
                    </div>
                    <div className="p-5 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl text-center">
                      <p className="text-xs font-bold text-slate-400 mb-1 uppercase tracking-widest">Revenue Recovery</p>
                      <p className="text-3xl font-black text-white">${data.staffing_roi.total_optimized_value.toLocaleString()}</p>
                    </div>
                </div>
              </Card>

              <Card title="Workforce Recommendation" icon={<Users className="w-4 h-4" />} className="lg:col-span-2">
                <div className="overflow-x-auto">
                   <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-700 text-slate-500 font-bold uppercase text-[10px] tracking-widest">
                          <th className="px-4 py-3">Shift</th>
                          <th className="px-4 py-3">Current</th>
                          <th className="px-4 py-3">Optimal</th>
                          <th className="px-4 py-3">Gap</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700/50">
                        {data.staffing_recommendations.map((rec, idx) => (
                          <tr key={idx} className="hover:bg-slate-700/20 transition-colors">
                            <td className="px-4 py-4 font-bold text-slate-200">{rec.shift_name}</td>
                            <td className="px-4 py-4 text-slate-400 font-bold">{rec.current_estimated_agents}</td>
                            <td className="px-4 py-4 text-slate-100 font-black">{rec.recommended_agents}</td>
                            <td className="px-4 py-4">
                              <span className={`font-bold px-2 py-0.5 rounded text-[11px] ${rec.gap > 0 ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                                {rec.gap > 0 ? `+${rec.gap} Need` : 'Balanced'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                   </table>
                </div>
              </Card>
           </div>
        </div>
      ) : (
        <div className="space-y-8 animate-fade-in">
           <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <Card title="Shift Volume Dynamics" icon={<Clock className="w-4 h-4" />} className="lg:col-span-2">
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.shift_analysis} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis dataKey="shift_name" stroke="#64748b" fontSize={11} fontWeight="bold" />
                      <YAxis stroke="#64748b" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #1e293b' }} />
                      <Bar dataKey="ticket_volume" name="Tickets" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="breach_rate_percent" name="Breach %" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card title="Agent Stress Radar" icon={<ShieldAlert className="w-4 h-4" />}>
                <div className="space-y-4">
                  {data.shift_analysis.map((s, i) => (
                    <div key={i} className="p-4 bg-slate-900/40 border border-slate-700 rounded-xl">
                       <div className="flex justify-between items-center mb-2">
                          <span className="text-xs font-bold text-slate-200">{s.shift_name}</span>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded ${s.stress_score > 7 ? 'bg-red-500/10 text-red-400' : 'bg-blue-500/10 text-blue-400'}`}>Stress: {s.stress_score}/10</span>
                       </div>
                       <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                          <div className={`h-full ${s.stress_score > 7 ? 'bg-red-500' : 'bg-blue-500'}`} style={{ width: `${s.stress_score * 10}%` }} />
                       </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card title="Workflow Temporal Heatmap" icon={<Activity className="w-4 h-4" />} className="lg:col-span-3">
                <div className="h-[280px] flex flex-col pt-2">
                   <div className="flex-1 grid grid-cols-7 gap-1.5">
                      <div className="col-span-1"></div> 
                      {TIME_BLOCKS.map(time => (<div key={time} className="text-center text-[9px] text-slate-500 font-black uppercase">{time}</div>))}
                      {DAYS.map(day => (
                        <React.Fragment key={day}>
                           <div className="flex items-center justify-end pr-3 text-[9px] text-slate-400 font-black uppercase">{day}</div>
                           {TIME_BLOCKS.map(time => {
                             const intensity = getHeatmapValue(day, time);
                             return (
                               <div key={`${day}-${time}`} title={`${day} ${time}: Stress ${intensity}/10`} className={`rounded-md min-h-[24px] transition-all hover:ring-2 hover:ring-blue-400 cursor-pointer ${getHeatmapColor(intensity)}`} />
                             );
                           })}
                        </React.Fragment>
                      ))}
                   </div>
                </div>
              </Card>
           </div>
        </div>
      )}

      {/* FOOTER */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
         <Card title="Revenue Leakage Trend" icon={<DollarSign className="w-4 h-4" />}>
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.loss_trend} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorLoss" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="#64748b" fontSize={10} />
                  <YAxis stroke="#64748b" fontSize={10} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #1e293b' }} />
                  <Area type="monotone" dataKey="loss_value" name="Loss Intensity" stroke="#ef4444" fillOpacity={1} fill="url(#colorLoss)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
         </Card>

         <Card title="Immediate Corrective Actions" icon={<Zap className="w-4 h-4" />}>
            <div className="space-y-3 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
               {data.recommended_actions.map((rec, i) => (
                 <div key={i} className="p-4 bg-slate-900/40 border border-slate-700 rounded-xl hover:border-emerald-500/30 transition-all flex items-center justify-between">
                    <div>
                       <p className="text-[10px] text-emerald-400 font-black uppercase mb-1">{rec.expected_impact}</p>
                       <p className="text-xs text-slate-200 font-semibold">{rec.action}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-700" />
                 </div>
               ))}
            </div>
         </Card>
      </div>
    </div>
  );
};

export default Dashboard;
