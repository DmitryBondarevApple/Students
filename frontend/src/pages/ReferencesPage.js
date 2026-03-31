import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Books, Plus, PencilSimple } from '@phosphor-icons/react';

const REF_TYPES = [
  { value: 'disease', label: 'Заболевания' },
  { value: 'symptom', label: 'Симптомы' },
  { value: 'vaccine', label: 'Вакцины' },
  { value: 'drug', label: 'Препараты' },
  { value: 'breed', label: 'Породы' },
];

export default function ReferencesPage() {
  const [references, setReferences] = useState([]);
  const [activeTab, setActiveTab] = useState('disease');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchRefs = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/references', { params: { type: activeTab } });
      setReferences(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchRefs(); }, [activeTab]);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    try {
      await api.post('/references', { type: activeTab, name: newName.trim(), description: newDesc.trim() || null });
      setNewName('');
      setNewDesc('');
      setDialogOpen(false);
      fetchRefs();
    } catch (e) {
      alert(e.response?.data?.detail || 'Ошибка');
    }
  };

  const handleArchive = async (refId) => {
    try {
      await api.delete(`/references/${refId}`);
      fetchRefs();
    } catch {}
  };

  return (
    <div className="space-y-4 animate-fade-in" data-testid="references-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Справочники</h1>
          <p className="text-sm text-muted-foreground">Управление справочными данными</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary text-primary-foreground hover:bg-[#1A2D23]" data-testid="add-ref-btn">
              <Plus size={16} className="mr-2" /> Добавить
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Новая запись</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="mb-1.5 block">Название</Label>
                <Input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Название..." data-testid="ref-name-input" />
              </div>
              <div>
                <Label className="mb-1.5 block">Описание</Label>
                <Textarea value={newDesc} onChange={e => setNewDesc(e.target.value)} placeholder="Описание (опц.)..." rows={2} data-testid="ref-desc-input" />
              </div>
              <Button onClick={handleCreate} className="w-full bg-primary text-primary-foreground hover:bg-[#1A2D23]" data-testid="save-ref-btn">
                Сохранить
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} data-testid="ref-tabs">
        <TabsList className="bg-muted/50 border border-border flex-wrap h-auto gap-1 p-1">
          {REF_TYPES.map(t => (
            <TabsTrigger key={t.value} value={t.value} className="text-sm" data-testid={`tab-${t.value}`}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Card className="border border-border overflow-hidden" data-testid="ref-list">
        <div className="divide-y divide-border">
          {loading ? (
            [...Array(3)].map((_, i) => <div key={i} className="px-4 py-3"><div className="h-5 bg-muted animate-pulse rounded" /></div>)
          ) : references.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Books size={32} className="mx-auto mb-2 opacity-30" />
              <p>Нет записей</p>
            </div>
          ) : references.map((r, idx) => (
            <div key={r.id} className="px-4 py-3 flex items-center gap-4" data-testid={`ref-item-${idx}`}>
              <div className="flex-1">
                <p className="text-sm font-medium">{r.name}</p>
                {r.description && <p className="text-xs text-muted-foreground">{r.description}</p>}
              </div>
              <Badge variant="outline" className={r.active !== false ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-500'}>
                {r.active !== false ? 'Активно' : 'Архив'}
              </Badge>
              {r.active !== false && (
                <Button variant="ghost" size="sm" onClick={() => handleArchive(r.id)} className="text-muted-foreground hover:text-destructive" data-testid={`archive-ref-${idx}`}>
                  Архив
                </Button>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
