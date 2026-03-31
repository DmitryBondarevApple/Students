import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { FirstAid, FunnelSimple, Plus } from '@phosphor-icons/react';

const SEVERITY_MAP = {
  low: { label: 'Низкая', class: 'bg-blue-50 text-blue-700 border-blue-200' },
  medium: { label: 'Средняя', class: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
  high: { label: 'Высокая', class: 'bg-red-50 text-red-700 border-red-200' }
};

const STATUS_MAP = {
  suspected: { label: 'Подозрение', class: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
  confirmed: { label: 'Подтверждено', class: 'bg-red-50 text-red-700 border-red-200' },
  closed: { label: 'Закрыто', class: 'bg-green-50 text-green-700 border-green-200' }
};

export default function DiseaseCasesPage() {
  const [cases, setCases] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const navigate = useNavigate();

  const fetchCases = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (statusFilter) params.status = statusFilter;
      if (severityFilter) params.severity = severityFilter;
      const { data } = await api.get('/disease-cases', { params });
      setCases(data.items);
      setTotal(data.total);
      setPages(data.pages);
    } catch {}
    setLoading(false);
  }, [page, statusFilter, severityFilter]);

  useEffect(() => { fetchCases(); }, [fetchCases]);

  return (
    <div className="space-y-4 animate-fade-in" data-testid="disease-cases-page">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Случаи заболеваний</h1>
          <p className="text-sm text-muted-foreground">Всего: {total}</p>
        </div>
        <Button onClick={() => navigate('/disease-cases/new')} className="bg-primary text-primary-foreground hover:bg-[#1A2D23]" data-testid="add-case-btn">
          <Plus size={16} className="mr-2" /> Новый случай
        </Button>
      </div>

      <Card className="p-3 border border-border">
        <div className="flex flex-wrap gap-3">
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === 'all' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-44 h-9" data-testid="case-status-filter">
              <FunnelSimple size={14} className="mr-2" />
              <SelectValue placeholder="Статус" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все статусы</SelectItem>
              <SelectItem value="suspected">Подозрение</SelectItem>
              <SelectItem value="confirmed">Подтверждено</SelectItem>
              <SelectItem value="closed">Закрыто</SelectItem>
            </SelectContent>
          </Select>
          <Select value={severityFilter} onValueChange={(v) => { setSeverityFilter(v === 'all' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-40 h-9" data-testid="case-severity-filter">
              <SelectValue placeholder="Тяжесть" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Любая</SelectItem>
              <SelectItem value="low">Низкая</SelectItem>
              <SelectItem value="medium">Средняя</SelectItem>
              <SelectItem value="high">Высокая</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card className="border border-border overflow-hidden" data-testid="cases-table">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Заболевание</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Животное</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Дата</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Симптомы</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Тяжесть</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Статус</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    <td colSpan={6} className="px-4 py-3"><div className="h-5 bg-muted animate-pulse rounded" /></td>
                  </tr>
                ))
              ) : cases.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  <FirstAid size={32} className="mx-auto mb-2 opacity-30" />
                  Случаев не найдено
                </td></tr>
              ) : cases.map((c, idx) => {
                const sev = SEVERITY_MAP[c.severity] || SEVERITY_MAP.medium;
                const cs = STATUS_MAP[c.status] || STATUS_MAP.suspected;
                return (
                  <tr
                    key={c.id}
                    onClick={() => navigate(`/disease-cases/${c.id}`)}
                    className="border-b border-border hover:bg-muted/30 cursor-pointer transition-colors"
                    data-testid={`case-row-${idx}`}
                  >
                    <td className="px-4 py-3 font-medium">{c.disease || 'Не указано'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{c.animal_number || '—'}</td>
                    <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">
                      {c.date_detected ? new Date(c.date_detected).toLocaleDateString('ru-RU') : '—'}
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground text-xs truncate max-w-[200px]">
                      {c.symptoms?.join(', ') || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className={`text-xs ${sev.class}`}>{sev.label}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className={`text-xs ${cs.class}`}>{cs.label}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Назад</Button>
            <span className="text-sm text-muted-foreground">Стр. {page} из {pages}</span>
            <Button variant="ghost" size="sm" disabled={page >= pages} onClick={() => setPage(p => p + 1)}>Далее</Button>
          </div>
        )}
      </Card>
    </div>
  );
}
