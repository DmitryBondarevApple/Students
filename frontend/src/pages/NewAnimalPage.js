import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Check } from '@phosphor-icons/react';

export default function NewAnimalPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    number: '', tag: '', birth_date: '', sex: 'female', breed: '', site_id: '', group_id: ''
  });
  const [sites, setSites] = useState([]);
  const [groups, setGroups] = useState([]);
  const [breeds, setBreeds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/sites'),
      api.get('/animal-groups'),
      api.get('/references', { params: { type: 'breed' } })
    ]).then(([s, g, b]) => {
      setSites(s.data);
      setGroups(g.data);
      setBreeds(b.data);
    }).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.number.trim()) return;
    setLoading(true);
    try {
      const { data } = await api.post('/animals', form);
      setSuccess(true);
      setTimeout(() => navigate(`/animals/${data.id}`), 1500);
    } catch (err) {
      alert(err.response?.data?.detail || 'Ошибка');
    }
    setLoading(false);
  };

  if (success) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card className="p-8 border border-border text-center" data-testid="animal-success">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check size={24} className="text-green-600" weight="bold" />
          </div>
          <h2 className="font-heading text-lg font-semibold">Животное добавлено</h2>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in" data-testid="new-animal-page">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} data-testid="back-btn">
          <ArrowLeft size={16} className="mr-1" /> Назад
        </Button>
        <h1 className="font-heading text-xl font-bold">Новое животное</h1>
      </div>

      <form onSubmit={handleSubmit}>
        <Card className="p-6 border border-border space-y-5" data-testid="animal-form">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block font-medium">Номер *</Label>
              <Input value={form.number} onChange={e => setForm({...form, number: e.target.value})} placeholder="RU-0001" required data-testid="animal-number-input" />
            </div>
            <div>
              <Label className="mb-1.5 block font-medium">Бирка</Label>
              <Input value={form.tag} onChange={e => setForm({...form, tag: e.target.value})} placeholder="KR-1234" data-testid="animal-tag-input" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block font-medium">Дата рождения</Label>
              <Input type="date" value={form.birth_date} onChange={e => setForm({...form, birth_date: e.target.value})} data-testid="animal-birth-input" />
            </div>
            <div>
              <Label className="mb-1.5 block font-medium">Пол</Label>
              <Select value={form.sex} onValueChange={v => setForm({...form, sex: v})}>
                <SelectTrigger data-testid="animal-sex-select"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="female">Корова</SelectItem>
                  <SelectItem value="male">Бычок</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="mb-1.5 block font-medium">Порода</Label>
            <Select value={form.breed} onValueChange={v => setForm({...form, breed: v})}>
              <SelectTrigger data-testid="animal-breed-select"><SelectValue placeholder="Выберите породу" /></SelectTrigger>
              <SelectContent>
                {breeds.map(b => <SelectItem key={b.id} value={b.name}>{b.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block font-medium">Площадка</Label>
              <Select value={form.site_id} onValueChange={v => setForm({...form, site_id: v})}>
                <SelectTrigger data-testid="animal-site-select"><SelectValue placeholder="Выберите" /></SelectTrigger>
                <SelectContent>
                  {sites.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5 block font-medium">Группа</Label>
              <Select value={form.group_id} onValueChange={v => setForm({...form, group_id: v})}>
                <SelectTrigger data-testid="animal-group-select"><SelectValue placeholder="Выберите" /></SelectTrigger>
                <SelectContent>
                  {groups.map(g => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button type="submit" disabled={loading} className="w-full bg-primary text-primary-foreground hover:bg-[#1A2D23] h-11" data-testid="submit-animal-btn">
            {loading ? 'Сохранение...' : 'Добавить животное'}
          </Button>
        </Card>
      </form>
    </div>
  );
}
