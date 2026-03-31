import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Check, MagnifyingGlass } from '@phosphor-icons/react';

const EVENT_TYPES = [
  { value: 'vaccination', label: 'Вакцинация' },
  { value: 'treatment', label: 'Лечение' },
  { value: 'inspection', label: 'Осмотр' },
  { value: 'prevention', label: 'Профилактика' },
  { value: 'mortality', label: 'Падёж / Выбытие' },
];

export default function NewEventPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [type, setType] = useState('vaccination');
  const [animalId, setAnimalId] = useState(searchParams.get('animal_id') || '');
  const [animalSearch, setAnimalSearch] = useState('');
  const [animalResults, setAnimalResults] = useState([]);
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [comment, setComment] = useState('');
  const [details, setDetails] = useState({});
  const [references, setReferences] = useState({ vaccine: [], drug: [], disease: [], symptom: [] });
  const [sites, setSites] = useState([]);
  const [siteId, setSiteId] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/references'),
      api.get('/sites')
    ]).then(([refs, sitesRes]) => {
      const grouped = {};
      refs.data.forEach(r => {
        if (!grouped[r.type]) grouped[r.type] = [];
        grouped[r.type].push(r);
      });
      setReferences(grouped);
      setSites(sitesRes.data);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (animalId) {
      api.get(`/animals/${animalId}`).then(r => setSelectedAnimal(r.data)).catch(() => {});
    }
  }, [animalId]);

  const searchAnimals = async (q) => {
    setAnimalSearch(q);
    if (q.length < 2) { setAnimalResults([]); return; }
    try {
      const { data } = await api.get('/animals', { params: { search: q, limit: 5 } });
      setAnimalResults(data.items);
    } catch {}
  };

  const selectAnimal = (a) => {
    setAnimalId(a.id);
    setSelectedAnimal(a);
    setAnimalSearch('');
    setAnimalResults([]);
    if (a.site_id) setSiteId(a.site_id);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/events', {
        type,
        animal_id: animalId || undefined,
        site_id: siteId || undefined,
        date: new Date(date).toISOString(),
        comment,
        status: 'completed',
        details
      });
      setSuccess(true);
      setTimeout(() => navigate(-1), 1500);
    } catch (err) {
      alert(err.response?.data?.detail || 'Ошибка при создании');
    }
    setLoading(false);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in" data-testid="new-event-page">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} data-testid="back-btn">
          <ArrowLeft size={16} className="mr-1" /> Назад
        </Button>
        <h1 className="font-heading text-xl font-bold">Новое событие</h1>
      </div>

      {success ? (
        <Card className="p-8 border border-border text-center" data-testid="event-success">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check size={24} className="text-green-600" weight="bold" />
          </div>
          <h2 className="font-heading text-lg font-semibold mb-1">Событие создано</h2>
          <p className="text-sm text-muted-foreground">Перенаправление...</p>
        </Card>
      ) : (
        <form onSubmit={handleSubmit}>
          <Card className="p-6 border border-border space-y-5" data-testid="event-form">
            {/* Event Type */}
            <div>
              <Label className="mb-1.5 block font-medium">Тип события</Label>
              <div className="flex flex-wrap gap-2">
                {EVENT_TYPES.map(et => (
                  <button
                    key={et.value}
                    type="button"
                    onClick={() => { setType(et.value); setDetails({}); }}
                    className={`px-4 py-2 rounded-md text-sm font-medium border transition-colors ${
                      type === et.value ? 'bg-primary text-white border-primary' : 'bg-background border-border hover:bg-muted'
                    }`}
                    data-testid={`type-${et.value}`}
                  >
                    {et.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Animal Search */}
            <div>
              <Label className="mb-1.5 block font-medium">Животное</Label>
              {selectedAnimal ? (
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-md border border-border">
                  <div className="flex-1">
                    <p className="text-sm font-medium">{selectedAnimal.number}</p>
                    <p className="text-xs text-muted-foreground">{selectedAnimal.tag} | {selectedAnimal.breed}</p>
                  </div>
                  <Button type="button" variant="ghost" size="sm" onClick={() => { setSelectedAnimal(null); setAnimalId(''); }} data-testid="clear-animal-btn">
                    Изменить
                  </Button>
                </div>
              ) : (
                <div className="relative">
                  <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    data-testid="animal-search-input"
                    value={animalSearch}
                    onChange={(e) => searchAnimals(e.target.value)}
                    placeholder="Поиск по номеру или бирке..."
                    className="pl-9"
                  />
                  {animalResults.length > 0 && (
                    <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-white border border-border rounded-md shadow-lg max-h-48 overflow-y-auto">
                      {animalResults.map(a => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => selectAnimal(a)}
                          className="w-full text-left px-3 py-2 hover:bg-muted/50 text-sm"
                          data-testid={`search-result-${a.id}`}
                        >
                          <span className="font-medium">{a.number}</span>
                          <span className="text-muted-foreground ml-2">{a.tag} | {a.breed}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Date */}
            <div>
              <Label className="mb-1.5 block font-medium">Дата</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} data-testid="event-date-input" />
            </div>

            {/* Site */}
            <div>
              <Label className="mb-1.5 block font-medium">Площадка</Label>
              <Select value={siteId} onValueChange={setSiteId}>
                <SelectTrigger data-testid="event-site-select">
                  <SelectValue placeholder="Выберите площадку" />
                </SelectTrigger>
                <SelectContent>
                  {sites.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {/* Type-specific fields */}
            {type === 'vaccination' && (
              <div>
                <Label className="mb-1.5 block font-medium">Вакцина</Label>
                <Select value={details.vaccine || ''} onValueChange={(v) => setDetails({...details, vaccine: v})}>
                  <SelectTrigger data-testid="vaccine-select">
                    <SelectValue placeholder="Выберите вакцину" />
                  </SelectTrigger>
                  <SelectContent>
                    {(references.vaccine || []).map(r => <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}

            {type === 'treatment' && (
              <>
                <div>
                  <Label className="mb-1.5 block font-medium">Препарат</Label>
                  <Select value={details.drug || ''} onValueChange={(v) => setDetails({...details, drug: v})}>
                    <SelectTrigger data-testid="drug-select">
                      <SelectValue placeholder="Выберите препарат" />
                    </SelectTrigger>
                    <SelectContent>
                      {(references.drug || []).map(r => <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="mb-1.5 block font-medium">Диагноз</Label>
                  <Select value={details.diagnosis || ''} onValueChange={(v) => setDetails({...details, diagnosis: v})}>
                    <SelectTrigger data-testid="diagnosis-select">
                      <SelectValue placeholder="Выберите диагноз" />
                    </SelectTrigger>
                    <SelectContent>
                      {(references.disease || []).map(r => <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {type === 'inspection' && (
              <div>
                <Label className="mb-1.5 block font-medium">Результат осмотра</Label>
                <Select value={details.result || ''} onValueChange={(v) => setDetails({...details, result: v})}>
                  <SelectTrigger data-testid="inspection-result-select">
                    <SelectValue placeholder="Выберите результат" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="норма">Норма</SelectItem>
                    <SelectItem value="отклонения">Отклонения</SelectItem>
                    <SelectItem value="требует наблюдения">Требует наблюдения</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {type === 'mortality' && (
              <div>
                <Label className="mb-1.5 block font-medium">Причина</Label>
                <Select value={details.cause || ''} onValueChange={(v) => setDetails({...details, cause: v})}>
                  <SelectTrigger data-testid="mortality-cause-select">
                    <SelectValue placeholder="Выберите причину" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="заболевание">Заболевание</SelectItem>
                    <SelectItem value="травма">Травма</SelectItem>
                    <SelectItem value="осложнение при родах">Осложнение при родах</SelectItem>
                    <SelectItem value="другое">Другое</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Comment */}
            <div>
              <Label className="mb-1.5 block font-medium">Комментарий</Label>
              <Textarea
                data-testid="event-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Дополнительная информация..."
                rows={3}
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full bg-primary text-primary-foreground hover:bg-[#1A2D23] h-11" data-testid="submit-event-btn">
              {loading ? 'Сохранение...' : 'Сохранить событие'}
            </Button>
          </Card>
        </form>
      )}
    </div>
  );
}
