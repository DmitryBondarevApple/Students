import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '@/lib/api';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { MagnifyingGlass, Plus, Cow, FunnelSimple } from '@phosphor-icons/react';

const STATUS_MAP = {
  active: { label: 'Активное', class: 'bg-green-50 text-green-700 border-green-200' },
  sick: { label: 'Больное', class: 'bg-red-50 text-red-700 border-red-200' },
  dead: { label: 'Падёж', class: 'bg-gray-100 text-gray-600 border-gray-200' },
  archived: { label: 'Архив', class: 'bg-gray-50 text-gray-500 border-gray-200' }
};

export default function AnimalsPage() {
  const [animals, setAnimals] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sites, setSites] = useState([]);
  const [siteFilter, setSiteFilter] = useState('');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const q = searchParams.get('search');
    if (q) setSearch(q);
  }, [searchParams]);

  useEffect(() => {
    api.get('/sites').then(r => setSites(r.data)).catch(() => {});
  }, []);

  const fetchAnimals = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (siteFilter) params.site_id = siteFilter;
      const { data } = await api.get('/animals', { params });
      setAnimals(data.items);
      setTotal(data.total);
      setPages(data.pages);
    } catch {}
    setLoading(false);
  }, [page, search, statusFilter, siteFilter]);

  useEffect(() => { fetchAnimals(); }, [fetchAnimals]);

  return (
    <div className="space-y-4 animate-fade-in" data-testid="animals-page">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Животные</h1>
          <p className="text-sm text-muted-foreground">Всего: {total}</p>
        </div>
        <Button onClick={() => navigate('/animals/new')} className="bg-primary text-primary-foreground hover:bg-[#1A2D23]" data-testid="add-animal-btn">
          <Plus size={16} className="mr-2" /> Добавить
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-3 border border-border">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              data-testid="animals-search-input"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Номер, бирка, порода..."
              className="pl-9 h-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === 'all' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-40 h-9" data-testid="status-filter">
              <FunnelSimple size={14} className="mr-2" />
              <SelectValue placeholder="Статус" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все статусы</SelectItem>
              <SelectItem value="active">Активные</SelectItem>
              <SelectItem value="sick">Больные</SelectItem>
              <SelectItem value="dead">Падёж</SelectItem>
            </SelectContent>
          </Select>
          <Select value={siteFilter} onValueChange={(v) => { setSiteFilter(v === 'all' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-44 h-9" data-testid="site-filter">
              <SelectValue placeholder="Площадка" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все площадки</SelectItem>
              {sites.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Table */}
      <Card className="border border-border overflow-hidden" data-testid="animals-table">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Номер</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Бирка</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Порода</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Площадка</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Статус</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden sm:table-cell">Пол</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    <td colSpan={6} className="px-4 py-3"><div className="h-5 bg-muted animate-pulse rounded" /></td>
                  </tr>
                ))
              ) : animals.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  <Cow size={32} className="mx-auto mb-2 opacity-30" />
                  Животные не найдены
                </td></tr>
              ) : animals.map(a => {
                const st = STATUS_MAP[a.status] || STATUS_MAP.active;
                return (
                  <tr
                    key={a.id}
                    onClick={() => navigate(`/animals/${a.id}`)}
                    className="border-b border-border hover:bg-muted/30 cursor-pointer transition-colors"
                    data-testid={`animal-row-${a.id}`}
                  >
                    <td className="px-4 py-3 font-medium">{a.number}</td>
                    <td className="px-4 py-3 text-muted-foreground">{a.tag || '—'}</td>
                    <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">{a.breed || '—'}</td>
                    <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">{a.site_name || '—'}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className={`text-xs ${st.class}`}>{st.label}</Badge>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground">
                      {a.sex === 'male' ? 'М' : 'Ж'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {/* Pagination */}
        {pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)} data-testid="prev-page-btn">Назад</Button>
            <span className="text-sm text-muted-foreground">Стр. {page} из {pages}</span>
            <Button variant="ghost" size="sm" disabled={page >= pages} onClick={() => setPage(p => p + 1)} data-testid="next-page-btn">Далее</Button>
          </div>
        )}
      </Card>
    </div>
  );
}
