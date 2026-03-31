import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { ArrowLeft, FirstAid, Syringe, Warning } from '@phosphor-icons/react';
import { useAuth } from '@/contexts/AuthContext';

const SEVERITY_MAP = {
  low: { label: 'Низкая', class: 'bg-blue-50 text-blue-700' },
  medium: { label: 'Средняя', class: 'bg-yellow-50 text-yellow-700' },
  high: { label: 'Высокая', class: 'bg-red-50 text-red-700' }
};
const STATUS_MAP = {
  suspected: { label: 'Подозрение', class: 'bg-yellow-50 text-yellow-700' },
  confirmed: { label: 'Подтверждено', class: 'bg-red-50 text-red-700' },
  closed: { label: 'Закрыто', class: 'bg-green-50 text-green-700' }
};

export default function DiseaseCasePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [caseData, setCaseData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    api.get(`/disease-cases/${id}`).then(r => setCaseData(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  const updateStatus = async (newStatus) => {
    setUpdating(true);
    try {
      const { data } = await api.put(`/disease-cases/${id}`, { status: newStatus });
      setCaseData(prev => ({ ...prev, ...data }));
    } catch {}
    setUpdating(false);
  };

  if (loading) return <div className="h-64 bg-muted animate-pulse rounded-md" />;
  if (!caseData) return <div className="text-center py-12 text-muted-foreground">Случай не найден</div>;

  const sev = SEVERITY_MAP[caseData.severity] || SEVERITY_MAP.medium;
  const cs = STATUS_MAP[caseData.status] || STATUS_MAP.suspected;
  const canEdit = ['admin', 'chief_vet'].includes(user?.role);

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in" data-testid="disease-case-page">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate('/disease-cases')} data-testid="back-btn">
          <ArrowLeft size={16} className="mr-1" /> Назад
        </Button>
      </div>

      <Card className="p-6 border border-border" data-testid="case-header">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-destructive/10 rounded-lg flex items-center justify-center shrink-0">
            <FirstAid size={24} className="text-destructive" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="font-heading text-xl font-bold">{caseData.disease || 'Случай заболевания'}</h1>
              <Badge variant="outline" className={sev.class}>{sev.label}</Badge>
              <Badge variant="outline" className={cs.class}>{cs.label}</Badge>
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
              <div><span className="text-muted-foreground">Животное:</span>
                <button onClick={() => caseData.animal_id && navigate(`/animals/${caseData.animal_id}`)} className="ml-1 font-medium text-primary hover:underline">
                  {caseData.animal_number || '—'}
                </button>
              </div>
              <div><span className="text-muted-foreground">Дата выявления:</span> <span className="font-medium ml-1">{caseData.date_detected ? new Date(caseData.date_detected).toLocaleDateString('ru-RU') : '—'}</span></div>
              <div><span className="text-muted-foreground">Создал:</span> <span className="font-medium ml-1">{caseData.created_by_name || '—'}</span></div>
            </div>
          </div>
        </div>
      </Card>

      {/* Symptoms */}
      <Card className="p-6 border border-border" data-testid="case-symptoms">
        <h3 className="font-heading font-semibold mb-3">Симптомы</h3>
        {caseData.symptoms?.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {caseData.symptoms.map((s, i) => (
              <Badge key={i} variant="outline" className="bg-muted/50">{s}</Badge>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Не указаны</p>
        )}
      </Card>

      {/* Status change */}
      {canEdit && caseData.status !== 'closed' && (
        <Card className="p-6 border border-border" data-testid="case-actions">
          <h3 className="font-heading font-semibold mb-3">Действия</h3>
          <div className="flex gap-3">
            {caseData.status === 'suspected' && (
              <Button onClick={() => updateStatus('confirmed')} disabled={updating} variant="destructive" data-testid="confirm-case-btn">
                <Warning size={16} className="mr-2" /> Подтвердить
              </Button>
            )}
            <Button onClick={() => updateStatus('closed')} disabled={updating} className="bg-green-600 hover:bg-green-700 text-white" data-testid="close-case-btn">
              Закрыть случай
            </Button>
            <Button onClick={() => navigate(`/events/new?animal_id=${caseData.animal_id}`)} variant="outline" data-testid="add-treatment-btn">
              <Syringe size={16} className="mr-2" /> Назначить лечение
            </Button>
          </div>
        </Card>
      )}

      {/* Related events */}
      <Card className="border border-border" data-testid="related-events">
        <div className="p-4 border-b border-border">
          <h3 className="font-heading font-semibold">Связанные мероприятия</h3>
        </div>
        <div className="divide-y divide-border">
          {(caseData.related_events || []).length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">Нет связанных мероприятий</p>
          ) : caseData.related_events.map((e, idx) => (
            <div key={e.id} className="p-3 flex items-center gap-3" data-testid={`related-event-${idx}`}>
              <Syringe size={16} className="text-primary" />
              <div className="flex-1">
                <p className="text-sm font-medium">{e.type === 'treatment' ? 'Лечение' : 'Осмотр'}</p>
                <p className="text-xs text-muted-foreground">{new Date(e.date).toLocaleDateString('ru-RU')}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
