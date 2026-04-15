import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Books, Plus, PencilSimple, Trash } from '@phosphor-icons/react';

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
  const [loading, setLoading] = useState(true);

  // Create dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createDesc, setCreateDesc] = useState('');

  // Edit dialog
  const [editOpen, setEditOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');

  // Delete confirmation
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);

  const fetchRefs = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/references', { params: { type: activeTab } });
      setReferences(data);
    } catch {}
    setLoading(false);
  }, [activeTab]);

  useEffect(() => { fetchRefs(); }, [fetchRefs]);

  const handleCreate = async () => {
    if (!createName.trim()) return;
    try {
      await api.post('/references', { type: activeTab, name: createName.trim(), description: createDesc.trim() || null });
      setCreateName('');
      setCreateDesc('');
      setCreateOpen(false);
      fetchRefs();
    } catch (e) {
      alert(e.response?.data?.detail || 'Ошибка');
    }
  };

  const openEdit = (ref) => {
    setEditItem(ref);
    setEditName(ref.name);
    setEditDesc(ref.description || '');
    setEditOpen(true);
  };

  const handleEdit = async () => {
    if (!editName.trim() || !editItem) return;
    try {
      await api.put(`/references/${editItem.id}`, {
        name: editName.trim(),
        description: editDesc.trim() || null
      });
      setEditOpen(false);
      setEditItem(null);
      fetchRefs();
    } catch (e) {
      alert(e.response?.data?.detail || 'Ошибка');
    }
  };

  const openDelete = (ref) => {
    setDeleteItem(ref);
    setDeleteOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    try {
      await api.delete(`/references/${deleteItem.id}`);
      setDeleteOpen(false);
      setDeleteItem(null);
      fetchRefs();
    } catch (e) {
      alert(e.response?.data?.detail || 'Ошибка');
    }
  };

  return (
    <div className="space-y-4 animate-fade-in" data-testid="references-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Справочники</h1>
          <p className="text-sm text-muted-foreground">Управление справочными данными</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="bg-primary text-primary-foreground hover:bg-[#1A2D23]" data-testid="add-ref-btn">
          <Plus size={16} className="mr-2" /> Добавить
        </Button>
      </div>

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Новая запись</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="mb-1.5 block">Название</Label>
              <Input value={createName} onChange={e => setCreateName(e.target.value)} placeholder="Название..." data-testid="ref-name-input" />
            </div>
            <div>
              <Label className="mb-1.5 block">Описание</Label>
              <Textarea value={createDesc} onChange={e => setCreateDesc(e.target.value)} placeholder="Описание (опц.)..." rows={2} data-testid="ref-desc-input" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)} data-testid="cancel-create-btn">Отмена</Button>
            <Button onClick={handleCreate} className="bg-primary text-primary-foreground hover:bg-[#1A2D23]" data-testid="save-ref-btn">
              Сохранить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Редактировать запись</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="mb-1.5 block">Название</Label>
              <Input value={editName} onChange={e => setEditName(e.target.value)} placeholder="Название..." data-testid="edit-ref-name-input" />
            </div>
            <div>
              <Label className="mb-1.5 block">Описание</Label>
              <Textarea value={editDesc} onChange={e => setEditDesc(e.target.value)} placeholder="Описание (опц.)..." rows={2} data-testid="edit-ref-desc-input" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)} data-testid="cancel-edit-btn">Отмена</Button>
            <Button onClick={handleEdit} className="bg-primary text-primary-foreground hover:bg-[#1A2D23]" data-testid="save-edit-btn">
              Сохранить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить запись?</AlertDialogTitle>
            <AlertDialogDescription>
              Вы уверены, что хотите удалить «{deleteItem?.name}»? Это действие нельзя отменить.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-delete-btn">Отмена</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" data-testid="confirm-delete-btn">
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
            <div key={r.id} className="px-4 py-3 flex items-center gap-3" data-testid={`ref-item-${idx}`}>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{r.name}</p>
                {r.description && <p className="text-xs text-muted-foreground mt-0.5">{r.description}</p>}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openEdit(r)}
                  className="text-muted-foreground hover:text-primary h-8 w-8 p-0"
                  data-testid={`edit-ref-${idx}`}
                  title="Редактировать"
                >
                  <PencilSimple size={16} />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openDelete(r)}
                  className="text-muted-foreground hover:text-destructive h-8 w-8 p-0"
                  data-testid={`delete-ref-${idx}`}
                  title="Удалить"
                >
                  <Trash size={16} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
