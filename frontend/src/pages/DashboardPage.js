import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useNavigate } from 'react-router-dom';
import {
  Cow, Syringe, FirstAid, Skull, Warning, ArrowRight, TrendUp, CalendarCheck
} from '@phosphor-icons/react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const SEVERITY_COLORS = {
  high: 'bg-destructive/10 text-destructive border-destructive/20',
  medium: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  low: 'bg-blue-50 text-blue-700 border-blue-200'
};

const LEVEL_LABELS = { high: 'Высокий', medium: 'Средний', low: 'Низкий' };

const EVENT_TYPE_LABELS = {
  vaccination: 'Вакцинация',
  treatment: 'Лечение',
  inspection: 'Осмотр',
  prevention: 'Профилактика',
  mortality: 'Падёж'
};

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/dashboard').then(r => {
      setData(r.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="h-24 bg-muted animate-pulse rounded-md" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) return null;
  const { kpi, alerts, recent_events, sites_summary } = data;

  const kpiCards = [
    { label: 'Всего животных', value: kpi.total_animals, icon: Cow, color: 'text-primary' },
    { label: 'Больных', value: kpi.sick_animals, icon: FirstAid, color: kpi.sick_animals > 0 ? 'text-destructive' : 'text-muted-foreground' },
    { label: 'Вакцинаций/мес', value: kpi.vaccinations_month, icon: Syringe, color: 'text-chart-2' },
    { label: 'Лечений/мес', value: kpi.treatments_month, icon: CalendarCheck, color: 'text-chart-3' },
    { label: 'Падёж/мес', value: kpi.mortality_month, icon: Skull, color: kpi.mortality_month > 0 ? 'text-destructive' : 'text-muted-foreground' },
    { label: 'Открытых случаев', value: kpi.open_cases, icon: Warning, color: kpi.open_cases > 0 ? 'text-yellow-600' : 'text-muted-foreground' },
    { label: 'Высокий риск', value: kpi.high_risk_cases, icon: TrendUp, color: kpi.high_risk_cases > 0 ? 'text-destructive' : 'text-muted-foreground' },
  ];

  return (
    <div className="space-y-6 animate-fade-in" data-testid="dashboard-page">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">Сводка по хозяйству</h1>
        <p className="text-sm text-muted-foreground mt-1">Обзор текущей ситуации</p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3" data-testid="kpi-grid">
        {kpiCards.map((item, idx) => (
          <Card key={idx} className="p-4 border border-border hover:-translate-y-[1px] transition-transform cursor-default" data-testid={`kpi-${idx}`}>
            <div className="flex items-center gap-2 mb-2">
              <item.icon size={18} className={item.color} weight="bold" />
              <span className="text-xs text-muted-foreground font-medium">{item.label}</span>
            </div>
            <p className={`text-2xl font-heading font-bold ${item.color}`}>{item.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alerts */}
        <Card className="border border-border" data-testid="alerts-section">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h3 className="font-heading font-semibold text-base">Предупреждения</h3>
            <Badge variant="destructive" className="text-xs">{alerts.length}</Badge>
          </div>
          <div className="divide-y divide-border max-h-80 overflow-y-auto">
            {alerts.length === 0 && (
              <p className="p-4 text-sm text-muted-foreground">Нет активных предупреждений</p>
            )}
            {alerts.map((alert, idx) => (
              <div key={alert.id || idx} className={`p-3 flex gap-3 ${SEVERITY_COLORS[alert.level] || ''}`} data-testid={`alert-${idx}`}>
                <Warning size={18} weight="bold" className="shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium leading-snug">{alert.message}</p>
                  <p className="text-xs mt-1 opacity-70">{alert.reason}</p>
                </div>
                <Badge variant="outline" className="shrink-0 text-xs self-start">
                  {LEVEL_LABELS[alert.level]}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        {/* Sites Summary */}
        <Card className="border border-border" data-testid="sites-summary">
          <div className="p-4 border-b border-border">
            <h3 className="font-heading font-semibold text-base">Площадки</h3>
          </div>
          <div className="divide-y divide-border max-h-80 overflow-y-auto">
            {sites_summary.map((site, idx) => (
              <div key={site.id} className="p-3 flex items-center gap-4" data-testid={`site-${idx}`}>
                <div className="flex-1">
                  <p className="text-sm font-medium">{site.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {site.total_animals} гол. | Больных: {site.sick_animals} | Случаев: {site.open_cases}
                  </p>
                </div>
                {site.sick_animals > 0 && (
                  <Badge variant="destructive" className="text-xs">{site.sick_animals} больн.</Badge>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent Events */}
      <Card className="border border-border" data-testid="recent-events">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h3 className="font-heading font-semibold text-base">Последние события</h3>
          <Button variant="ghost" size="sm" onClick={() => navigate('/events')} className="text-primary text-sm" data-testid="view-all-events-btn">
            Все события <ArrowRight size={14} className="ml-1" />
          </Button>
        </div>
        <div className="divide-y divide-border">
          {recent_events.map((event, idx) => (
            <div key={event.id} className="p-3 flex items-center gap-4" data-testid={`recent-event-${idx}`}>
              <div className="w-8 h-8 bg-primary/10 rounded-md flex items-center justify-center">
                <Syringe size={16} className="text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{EVENT_TYPE_LABELS[event.type] || event.type}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {event.animal_number} {event.date ? `| ${new Date(event.date).toLocaleDateString('ru-RU')}` : ''}
                </p>
              </div>
              <Badge variant="outline" className="text-xs shrink-0">{event.status}</Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
