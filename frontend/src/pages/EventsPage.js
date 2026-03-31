import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { Calendar, Plus, FunnelSimple, Syringe } from '@phosphor-icons/react';

const EVENT_TYPE_LABELS = {
  vaccination: 'Вакцинация', treatment: 'Лечение', inspection: 'Осмотр',
  prevention: 'Профилактика', mortality: 'Падёж'
};

const TYPE_COLORS = {
  vaccination: 'bg-blue-50 text-blue-700 border-blue-200',
  treatment: 'bg-purple-50 text-purple-700 border-purple-200',
  inspection: 'bg-teal-50 text-teal-700 border-teal-200',
  prevention: 'bg-green-50 text-green-700 border-green-200',
  mortality: 'bg-red-50 text-red-700 border-red-200'
};

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');
  const navigate = useNavigate();

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (typeFilter) params.type = typeFilter;
      const { data } = await api.get('/events', { params });
      setEvents(data.items);
      setTotal(data.total);
      setPages(data.pages);
    } catch {}
    setLoading(false);
  }, [page, typeFilter]);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  return (
    <div className="space-y-4 animate-fade-in" data-testid="events-page">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Мероприятия</h1>
          <p className="text-sm text-muted-foreground">Всего: {total}</p>
        </div>
        <Button onClick={() => navigate('/events/new')} className="bg-primary text-primary-foreground hover:bg-[#1A2D23]" data-testid="add-event-btn">
          <Plus size={16} className="mr-2" /> Новое событие
        </Button>
      </div>

      <Card className="p-3 border border-border">
        <div className="flex gap-3">
          <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v === 'all' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-48 h-9" data-testid="event-type-filter">
              <FunnelSimple size={14} className="mr-2" />
              <SelectValue placeholder="Тип события" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все типы</SelectItem>
              {Object.entries(EVENT_TYPE_LABELS).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card className="border border-border overflow-hidden" data-testid="events-table">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Тип</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Животное</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Дата</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Исполнитель</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Детали</th>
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
              ) : events.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  <Calendar size={32} className="mx-auto mb-2 opacity-30" />
                  Событий не найдено
                </td></tr>
              ) : events.map((e, idx) => (
                <tr key={e.id} className="border-b border-border hover:bg-muted/30 transition-colors" data-testid={`event-row-${idx}`}>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className={`text-xs ${TYPE_COLORS[e.type] || ''}`}>
                      {EVENT_TYPE_LABELS[e.type] || e.type}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-medium">
                    <button onClick={() => e.animal_id && navigate(`/animals/${e.animal_id}`)} className="hover:text-primary transition-colors">
                      {e.animal_number || '—'}
                    </button>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">
                    {e.date ? new Date(e.date).toLocaleDateString('ru-RU') : '—'}
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">{e.performer_name || '—'}</td>
                  <td className="px-4 py-3 hidden md:table-cell text-muted-foreground text-xs">
                    {e.details?.vaccine || e.details?.drug || e.details?.result || e.details?.cause || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="text-xs">{e.status}</Badge>
                  </td>
                </tr>
              ))}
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
