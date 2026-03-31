import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ArrowLeft, Cow, Syringe, FirstAid, Calendar, Plus
} from '@phosphor-icons/react';

const STATUS_MAP = {
  active: { label: 'Активное', class: 'bg-green-50 text-green-700' },
  sick: { label: 'Больное', class: 'bg-red-50 text-red-700' },
  dead: { label: 'Падёж', class: 'bg-gray-100 text-gray-600' },
  archived: { label: 'Архив', class: 'bg-gray-50 text-gray-500' }
};

const EVENT_TYPE_LABELS = {
  vaccination: 'Вакцинация', treatment: 'Лечение', inspection: 'Осмотр',
  prevention: 'Профилактика', mortality: 'Падёж'
};

const SEVERITY_MAP = {
  low: { label: 'Низкая', class: 'bg-blue-50 text-blue-700' },
  medium: { label: 'Средняя', class: 'bg-yellow-50 text-yellow-700' },
  high: { label: 'Высокая', class: 'bg-red-50 text-red-700' }
};

const CASE_STATUS_MAP = {
  suspected: { label: 'Подозрение', class: 'bg-yellow-50 text-yellow-700' },
  confirmed: { label: 'Подтверждено', class: 'bg-red-50 text-red-700' },
  closed: { label: 'Закрыто', class: 'bg-green-50 text-green-700' }
};

export default function AnimalCardPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [animal, setAnimal] = useState(null);
  const [events, setEvents] = useState([]);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get(`/animals/${id}`),
      api.get(`/animals/${id}/events`),
      api.get(`/animals/${id}/disease-cases`)
    ]).then(([a, e, c]) => {
      setAnimal(a.data);
      setEvents(e.data);
      setCases(c.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="h-64 bg-muted animate-pulse rounded-md" />;
  if (!animal) return <div className="text-center py-12 text-muted-foreground">Животное не найдено</div>;

  const st = STATUS_MAP[animal.status] || STATUS_MAP.active;

  return (
    <div className="space-y-6 animate-fade-in" data-testid="animal-card-page">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate('/animals')} data-testid="back-to-animals-btn">
          <ArrowLeft size={16} className="mr-1" /> Назад
        </Button>
      </div>

      {/* Header */}
      <Card className="p-6 border border-border" data-testid="animal-header">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div className="w-14 h-14 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
            <Cow size={28} className="text-primary" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="font-heading text-xl font-bold">{animal.number}</h1>
              <Badge variant="outline" className={st.class}>{st.label}</Badge>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-2 mt-3 text-sm">
              <div><span className="text-muted-foreground">Бирка:</span> <span className="font-medium">{animal.tag || '—'}</span></div>
              <div><span className="text-muted-foreground">Порода:</span> <span className="font-medium">{animal.breed || '—'}</span></div>
              <div><span className="text-muted-foreground">Пол:</span> <span className="font-medium">{animal.sex === 'male' ? 'Бычок' : 'Корова'}</span></div>
              <div><span className="text-muted-foreground">Дата рождения:</span> <span className="font-medium">{animal.birth_date || '—'}</span></div>
              <div><span className="text-muted-foreground">Площадка:</span> <span className="font-medium">{animal.site_name || '—'}</span></div>
              <div><span className="text-muted-foreground">Группа:</span> <span className="font-medium">{animal.group_name || '—'}</span></div>
            </div>
          </div>
          <Button onClick={() => navigate(`/events/new?animal_id=${id}`)} className="bg-primary text-primary-foreground hover:bg-[#1A2D23] shrink-0" data-testid="add-event-for-animal-btn">
            <Plus size={16} className="mr-2" /> Событие
          </Button>
        </div>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="events" data-testid="animal-tabs">
        <TabsList className="bg-muted/50 border border-border">
          <TabsTrigger value="events" className="text-sm" data-testid="tab-events">
            <Calendar size={14} className="mr-1.5" /> Мероприятия ({events.length})
          </TabsTrigger>
          <TabsTrigger value="cases" className="text-sm" data-testid="tab-cases">
            <FirstAid size={14} className="mr-1.5" /> Заболевания ({cases.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="events">
          <Card className="border border-border overflow-hidden">
            {events.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                <Syringe size={32} className="mx-auto mb-2 opacity-30" />
                <p>Нет записей о мероприятиях</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {events.map((e, idx) => (
                  <div key={e.id} className="p-3 flex items-center gap-4 hover:bg-muted/30 transition-colors" data-testid={`event-${idx}`}>
                    <div className="w-8 h-8 bg-primary/10 rounded flex items-center justify-center">
                      <Syringe size={14} className="text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{EVENT_TYPE_LABELS[e.type] || e.type}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(e.date).toLocaleDateString('ru-RU')} | {e.performer_name || ''}
                        {e.details?.vaccine && ` | ${e.details.vaccine}`}
                        {e.details?.drug && ` | ${e.details.drug}`}
                        {e.details?.result && ` | ${e.details.result}`}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs">{e.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="cases">
          <Card className="border border-border overflow-hidden">
            {cases.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                <FirstAid size={32} className="mx-auto mb-2 opacity-30" />
                <p>Нет случаев заболеваний</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {cases.map((c, idx) => {
                  const sev = SEVERITY_MAP[c.severity] || SEVERITY_MAP.medium;
                  const cs = CASE_STATUS_MAP[c.status] || CASE_STATUS_MAP.suspected;
                  return (
                    <div
                      key={c.id}
                      className="p-3 flex items-center gap-4 hover:bg-muted/30 cursor-pointer transition-colors"
                      onClick={() => navigate(`/disease-cases/${c.id}`)}
                      data-testid={`case-${idx}`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{c.disease || 'Не указано'}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(c.date_detected).toLocaleDateString('ru-RU')} | {c.symptoms?.join(', ') || ''}
                        </p>
                      </div>
                      <Badge variant="outline" className={`text-xs ${sev.class}`}>{sev.label}</Badge>
                      <Badge variant="outline" className={`text-xs ${cs.class}`}>{cs.label}</Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
