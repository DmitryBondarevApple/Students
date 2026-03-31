import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Check, MagnifyingGlass, X } from '@phosphor-icons/react';

export default function NewDiseaseCasePage() {
  const navigate = useNavigate();
  const [animalSearch, setAnimalSearch] = useState('');
  const [animalResults, setAnimalResults] = useState([]);
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [disease, setDisease] = useState('');
  const [symptoms, setSymptoms] = useState([]);
  const [severity, setSeverity] = useState('medium');
  const [dateDetected, setDateDetected] = useState(new Date().toISOString().split('T')[0]);
  const [comment, setComment] = useState('');
  const [references, setReferences] = useState({ disease: [], symptom: [] });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    api.get('/references').then(r => {
      const grouped = {};
      r.data.forEach(ref => {
        if (!grouped[ref.type]) grouped[ref.type] = [];
        grouped[ref.type].push(ref);
      });
      setReferences(grouped);
    }).catch(() => {});
  }, []);

  const searchAnimals = async (q) => {
    setAnimalSearch(q);
    if (q.length < 2) { setAnimalResults([]); return; }
    try {
      const { data } = await api.get('/animals', { params: { search: q, limit: 5 } });
      setAnimalResults(data.items);
    } catch {}
  };

  const toggleSymptom = (s) => {
    setSymptoms(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/disease-cases', {
        animal_id: selectedAnimal?.id || undefined,
        site_id: selectedAnimal?.site_id || undefined,
        disease,
        symptoms,
        severity,
        date_detected: new Date(dateDetected).toISOString(),
        comment
      });
      setSuccess(true);
      setTimeout(() => navigate('/disease-cases'), 1500);
    } catch (err) {
      alert(err.response?.data?.detail || 'Ошибка');
    }
    setLoading(false);
  };

  if (success) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card className="p-8 border border-border text-center" data-testid="case-success">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check size={24} className="text-green-600" weight="bold" />
          </div>
          <h2 className="font-heading text-lg font-semibold mb-1">Случай создан</h2>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in" data-testid="new-disease-case-page">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} data-testid="back-btn">
          <ArrowLeft size={16} className="mr-1" /> Назад
        </Button>
        <h1 className="font-heading text-xl font-bold">Новый случай заболевания</h1>
      </div>

      <form onSubmit={handleSubmit}>
        <Card className="p-6 border border-border space-y-5" data-testid="case-form">
          {/* Animal */}
          <div>
            <Label className="mb-1.5 block font-medium">Животное</Label>
            {selectedAnimal ? (
              <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-md border border-border">
                <div className="flex-1">
                  <p className="text-sm font-medium">{selectedAnimal.number}</p>
                  <p className="text-xs text-muted-foreground">{selectedAnimal.tag} | {selectedAnimal.breed}</p>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedAnimal(null)}>Изменить</Button>
              </div>
            ) : (
              <div className="relative">
                <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input value={animalSearch} onChange={(e) => searchAnimals(e.target.value)} placeholder="Поиск..." className="pl-9" data-testid="case-animal-search" />
                {animalResults.length > 0 && (
                  <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-white border border-border rounded-md shadow-lg max-h-48 overflow-y-auto">
                    {animalResults.map(a => (
                      <button key={a.id} type="button" onClick={() => { setSelectedAnimal(a); setAnimalResults([]); setAnimalSearch(''); }}
                        className="w-full text-left px-3 py-2 hover:bg-muted/50 text-sm">
                        <span className="font-medium">{a.number}</span>
                        <span className="text-muted-foreground ml-2">{a.tag}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Disease */}
          <div>
            <Label className="mb-1.5 block font-medium">Заболевание</Label>
            <Select value={disease} onValueChange={setDisease}>
              <SelectTrigger data-testid="disease-select"><SelectValue placeholder="Выберите заболевание" /></SelectTrigger>
              <SelectContent>
                {(references.disease || []).map(r => <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {/* Symptoms */}
          <div>
            <Label className="mb-1.5 block font-medium">Симптомы</Label>
            <div className="flex flex-wrap gap-2">
              {(references.symptom || []).map(s => (
                <button key={s.id} type="button" onClick={() => toggleSymptom(s.name)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                    symptoms.includes(s.name) ? 'bg-primary text-white border-primary' : 'bg-background border-border hover:bg-muted'
                  }`}
                  data-testid={`symptom-${s.name}`}
                >
                  {s.name}
                  {symptoms.includes(s.name) && <X size={12} className="ml-1 inline" />}
                </button>
              ))}
            </div>
          </div>

          {/* Severity */}
          <div>
            <Label className="mb-1.5 block font-medium">Тяжесть</Label>
            <div className="flex gap-2">
              {[{v:'low',l:'Низкая'},{v:'medium',l:'Средняя'},{v:'high',l:'Высокая'}].map(s => (
                <button key={s.v} type="button" onClick={() => setSeverity(s.v)}
                  className={`px-4 py-2 rounded-md text-sm font-medium border transition-colors ${
                    severity === s.v ? 'bg-primary text-white border-primary' : 'bg-background border-border hover:bg-muted'
                  }`}
                  data-testid={`severity-${s.v}`}
                >{s.l}</button>
              ))}
            </div>
          </div>

          {/* Date */}
          <div>
            <Label className="mb-1.5 block font-medium">Дата выявления</Label>
            <Input type="date" value={dateDetected} onChange={e => setDateDetected(e.target.value)} data-testid="case-date-input" />
          </div>

          {/* Comment */}
          <div>
            <Label className="mb-1.5 block font-medium">Комментарий</Label>
            <Textarea value={comment} onChange={e => setComment(e.target.value)} placeholder="Описание..." rows={3} data-testid="case-comment" />
          </div>

          <Button type="submit" disabled={loading} className="w-full bg-primary text-primary-foreground hover:bg-[#1A2D23] h-11" data-testid="submit-case-btn">
            {loading ? 'Сохранение...' : 'Создать случай'}
          </Button>
        </Card>
      </form>
    </div>
  );
}
