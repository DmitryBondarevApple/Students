import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { ClipboardText, Download, Eye, Table } from '@phosphor-icons/react';
import { Badge } from '@/components/ui/badge';

const REPORT_TYPES = [
  { value: 'vaccinations', label: 'Журнал вакцинаций' },
  { value: 'treatments', label: 'Журнал лечений' },
  { value: 'diseases', label: 'Журнал заболеваний' },
  { value: 'mortality', label: 'Сводка по падежу' },
  { value: 'events_summary', label: 'Сводка по мероприятиям' },
  { value: 'sites_summary', label: 'Сводка по площадкам' },
];

export default function ReportsPage() {
  const [reportType, setReportType] = useState('vaccinations');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);

  const generateReport = async () => {
    setLoading(true);
    try {
      let params = {};
      let data = [];
      
      if (reportType === 'vaccinations') {
        const r = await api.get('/events', { params: { type: 'vaccination', limit: 100 } });
        data = r.data.items;
      } else if (reportType === 'treatments') {
        const r = await api.get('/events', { params: { type: 'treatment', limit: 100 } });
        data = r.data.items;
      } else if (reportType === 'diseases') {
        const r = await api.get('/disease-cases', { params: { limit: 100 } });
        data = r.data.items;
      } else if (reportType === 'mortality') {
        const r = await api.get('/events', { params: { type: 'mortality', limit: 100 } });
        data = r.data.items;
      } else if (reportType === 'events_summary') {
        const r = await api.get('/events', { params: { limit: 100 } });
        data = r.data.items;
      } else if (reportType === 'sites_summary') {
        const r = await api.get('/dashboard');
        data = r.data.sites_summary || [];
      }
      
      setReportData(data);
    } catch {}
    setLoading(false);
  };

  const getColumns = () => {
    switch (reportType) {
      case 'vaccinations':
      case 'treatments':
      case 'mortality':
      case 'events_summary':
        return ['Тип', 'Животное', 'Дата', 'Исполнитель', 'Детали', 'Статус'];
      case 'diseases':
        return ['Заболевание', 'Животное', 'Дата', 'Тяжесть', 'Статус', 'Симптомы'];
      case 'sites_summary':
        return ['Площадка', 'Животных', 'Больных', 'Открытых случаев'];
      default:
        return [];
    }
  };

  const EVENT_TYPE_LABELS = {
    vaccination: 'Вакцинация', treatment: 'Лечение', inspection: 'Осмотр',
    prevention: 'Профилактика', mortality: 'Падёж'
  };

  const renderRow = (item, idx) => {
    if (reportType === 'sites_summary') {
      return (
        <tr key={idx} className="border-b border-border" data-testid={`report-row-${idx}`}>
          <td className="px-4 py-2 text-sm">{item.name}</td>
          <td className="px-4 py-2 text-sm">{item.total_animals}</td>
          <td className="px-4 py-2 text-sm">{item.sick_animals}</td>
          <td className="px-4 py-2 text-sm">{item.open_cases}</td>
        </tr>
      );
    }
    if (reportType === 'diseases') {
      return (
        <tr key={idx} className="border-b border-border" data-testid={`report-row-${idx}`}>
          <td className="px-4 py-2 text-sm">{item.disease || '—'}</td>
          <td className="px-4 py-2 text-sm">{item.animal_number || '—'}</td>
          <td className="px-4 py-2 text-sm">{item.date_detected ? new Date(item.date_detected).toLocaleDateString('ru-RU') : '—'}</td>
          <td className="px-4 py-2 text-sm"><Badge variant="outline" className="text-xs">{item.severity}</Badge></td>
          <td className="px-4 py-2 text-sm"><Badge variant="outline" className="text-xs">{item.status}</Badge></td>
          <td className="px-4 py-2 text-sm text-xs">{item.symptoms?.join(', ') || '—'}</td>
        </tr>
      );
    }
    return (
      <tr key={idx} className="border-b border-border" data-testid={`report-row-${idx}`}>
        <td className="px-4 py-2 text-sm">{EVENT_TYPE_LABELS[item.type] || item.type}</td>
        <td className="px-4 py-2 text-sm">{item.animal_number || '—'}</td>
        <td className="px-4 py-2 text-sm">{item.date ? new Date(item.date).toLocaleDateString('ru-RU') : '—'}</td>
        <td className="px-4 py-2 text-sm">{item.performer_name || '—'}</td>
        <td className="px-4 py-2 text-sm text-xs">{item.details?.vaccine || item.details?.drug || item.details?.result || item.details?.cause || '—'}</td>
        <td className="px-4 py-2 text-sm"><Badge variant="outline" className="text-xs">{item.status}</Badge></td>
      </tr>
    );
  };

  return (
    <div className="space-y-4 animate-fade-in" data-testid="reports-page">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">Отчёты</h1>
        <p className="text-sm text-muted-foreground">Формирование отчётов по хозяйству</p>
      </div>

      <Card className="p-4 border border-border">
        <div className="flex flex-col sm:flex-row gap-3">
          <Select value={reportType} onValueChange={setReportType}>
            <SelectTrigger className="w-64 h-9" data-testid="report-type-select">
              <ClipboardText size={14} className="mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REPORT_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button onClick={generateReport} disabled={loading} className="bg-primary text-primary-foreground hover:bg-[#1A2D23]" data-testid="generate-report-btn">
            <Eye size={16} className="mr-2" /> {loading ? 'Загрузка...' : 'Сформировать'}
          </Button>
        </div>
      </Card>

      {reportData && (
        <Card className="border border-border overflow-hidden" data-testid="report-preview">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h3 className="font-heading font-semibold text-sm">
              {REPORT_TYPES.find(t => t.value === reportType)?.label} ({reportData.length} записей)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  {getColumns().map((col, i) => (
                    <th key={i} className="text-left px-4 py-2 font-medium text-muted-foreground text-xs">{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {reportData.length === 0 ? (
                  <tr><td colSpan={getColumns().length} className="px-4 py-8 text-center text-muted-foreground">Нет данных</td></tr>
                ) : reportData.map((item, idx) => renderRow(item, idx))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
