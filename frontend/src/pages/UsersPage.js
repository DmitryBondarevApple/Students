import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { Users, Plus, User } from '@phosphor-icons/react';

const ROLE_LABELS = {
  admin: 'Администратор',
  chief_vet: 'Главный ветврач',
  vet_specialist: 'Ветспециалист',
  manager: 'Руководитель'
};

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', name: '', role: 'vet_specialist' });

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users');
      setUsers(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleCreate = async () => {
    if (!form.email || !form.password || !form.name) return;
    try {
      await api.post('/users', form);
      setForm({ email: '', password: '', name: '', role: 'vet_specialist' });
      setDialogOpen(false);
      fetchUsers();
    } catch (e) {
      alert(e.response?.data?.detail || 'Ошибка');
    }
  };

  return (
    <div className="space-y-4 animate-fade-in" data-testid="users-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Пользователи</h1>
          <p className="text-sm text-muted-foreground">Управление пользователями системы</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary text-primary-foreground hover:bg-[#1A2D23]" data-testid="add-user-btn">
              <Plus size={16} className="mr-2" /> Добавить
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Новый пользователь</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="mb-1.5 block">Имя</Label>
                <Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="ФИО" data-testid="user-name-input" />
              </div>
              <div>
                <Label className="mb-1.5 block">Email</Label>
                <Input value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="email@..." data-testid="user-email-input" />
              </div>
              <div>
                <Label className="mb-1.5 block">Пароль</Label>
                <Input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} placeholder="Пароль" data-testid="user-password-input" />
              </div>
              <div>
                <Label className="mb-1.5 block">Роль</Label>
                <Select value={form.role} onValueChange={v => setForm({...form, role: v})}>
                  <SelectTrigger data-testid="user-role-select"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Администратор</SelectItem>
                    <SelectItem value="chief_vet">Главный ветврач</SelectItem>
                    <SelectItem value="vet_specialist">Ветспециалист</SelectItem>
                    <SelectItem value="manager">Руководитель</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleCreate} className="w-full bg-primary text-primary-foreground hover:bg-[#1A2D23]" data-testid="save-user-btn">
                Создать
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border border-border overflow-hidden" data-testid="users-table">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Имя</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Email</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Роль</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Статус</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(3)].map((_, i) => (
                  <tr key={i} className="border-b border-border">
                    <td colSpan={4} className="px-4 py-3"><div className="h-5 bg-muted animate-pulse rounded" /></td>
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                  <Users size={32} className="mx-auto mb-2 opacity-30" />
                  Нет пользователей
                </td></tr>
              ) : users.map((u, idx) => (
                <tr key={u.id || idx} className="border-b border-border hover:bg-muted/30 transition-colors" data-testid={`user-row-${idx}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                        <User size={14} className="text-primary" />
                      </div>
                      <span className="font-medium">{u.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="text-xs">{ROLE_LABELS[u.role] || u.role}</Badge>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <Badge variant="outline" className={u.active !== false ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-500'}>
                      {u.active !== false ? 'Активен' : 'Неактивен'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
