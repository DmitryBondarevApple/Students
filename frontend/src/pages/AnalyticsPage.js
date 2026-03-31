import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Card } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import { ChartBar } from '@phosphor-icons/react';

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/analytics').then(r => {
      setData(r.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="h-64 bg-muted animate-pulse rounded-md" />;
  if (!data) return null;

  return (
    <div className="space-y-6 animate-fade-in" data-testid="analytics-page">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">Аналитика</h1>
        <p className="text-sm text-muted-foreground">Динамика за последние 8 недель</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 border border-border" data-testid="vaccination-chart">
          <h3 className="font-heading font-semibold mb-4">Вакцинации и лечения</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.weekly_trends} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(75 8% 82%)" />
              <XAxis dataKey="week" tick={{ fontSize: 12 }} stroke="hsl(90 8% 37%)" />
              <YAxis tick={{ fontSize: 12 }} stroke="hsl(90 8% 37%)" />
              <Tooltip
                contentStyle={{ border: '1px solid hsl(75 8% 82%)', borderRadius: '6px', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="vaccinations" name="Вакцинации" fill="#2D4739" radius={[3,3,0,0]} />
              <Bar dataKey="treatments" name="Лечения" fill="#638C70" radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-6 border border-border" data-testid="disease-chart">
          <h3 className="font-heading font-semibold mb-4">Заболевания и падёж</h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={data.weekly_trends} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(75 8% 82%)" />
              <XAxis dataKey="week" tick={{ fontSize: 12 }} stroke="hsl(90 8% 37%)" />
              <YAxis tick={{ fontSize: 12 }} stroke="hsl(90 8% 37%)" />
              <Tooltip
                contentStyle={{ border: '1px solid hsl(75 8% 82%)', borderRadius: '6px', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Line type="monotone" dataKey="disease_cases" name="Заболевания" stroke="#D09C3C" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="mortality" name="Падёж" stroke="#B4433A" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}
