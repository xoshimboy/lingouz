import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Download, Phone, Search, Trash2 } from 'lucide-react';
import { ONBOARDING_COURSES, type LeadStatus } from '../../lib/onboarding';
import { adminFetch } from './adminApi';

interface LeadRow {
  id: string;
  name: string;
  phone: string;
  interested_courses: string[];
  interested_topics: string[];
  consent: boolean;
  created_at: string;
  status: LeadStatus;
  note: string;
}

interface AdminLeadsPageProps {
  token: string;
  adminRole: 'owner' | 'admin' | 'moderator';
}

const STATUS_STYLE: Record<LeadStatus, string> = {
  yangi: 'bg-[#C8F53A]/15 text-[#C8F53A] border-[#C8F53A]/35',
  "bog'langan": 'bg-sky-500/15 text-sky-300 border-sky-400/35',
  'rad etilgan': 'bg-rose-500/15 text-rose-300 border-rose-400/35',
};

export const AdminLeadsPage: React.FC<AdminLeadsPageProps> = ({ token, adminRole }) => {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');

  const queryParams = new URLSearchParams();
  if (statusFilter !== 'all') queryParams.set('status', statusFilter);
  if (courseFilter !== 'all') queryParams.set('course', courseFilter);
  if (dateFilter) queryParams.set('date', dateFilter);
  if (search.trim()) queryParams.set('q', search.trim());

  const { data, isLoading } = useQuery({
    queryKey: ['admin-leads', statusFilter, courseFilter, dateFilter, search],
    queryFn: () =>
      adminFetch<{ leads: LeadRow[]; total: number; newCount: number }>(
        `/api/admin/leads?${queryParams.toString()}`,
        token
      ),
  });

  const updateMut = useMutation({
    mutationFn: (payload: { id: string; status?: LeadStatus; note?: string }) =>
      adminFetch<{ ok: boolean; lead: LeadRow }>(`/api/admin/leads/${payload.id}`, token, {
        method: 'PATCH',
        body: JSON.stringify({ status: payload.status, note: payload.note }),
      }),
    onSuccess: () => {
      setNotice('Ariza yangilandi');
      void qc.invalidateQueries({ queryKey: ['admin-leads'] });
      void qc.invalidateQueries({ queryKey: ['admin-overview'] });
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) =>
      adminFetch<{ ok: boolean }>(`/api/admin/leads/${id}`, token, { method: 'DELETE' }),
    onSuccess: () => {
      setNotice("Ariza o'chirildi");
      void qc.invalidateQueries({ queryKey: ['admin-leads'] });
      void qc.invalidateQueries({ queryKey: ['admin-overview'] });
    },
  });

  const handleCopyPhone = async (lead: LeadRow) => {
    try {
      await navigator.clipboard.writeText(lead.phone);
      setCopiedId(lead.id);
      window.setTimeout(() => setCopiedId((cur) => (cur === lead.id ? null : cur)), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await fetch(`/api/admin/leads/export?${queryParams.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Eksport xatosi');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lingouz-arizalar-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setNotice("CSV eksport qilib bo'lmadi");
    }
  };

  const leads = data?.leads || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <span>📞 Arizalar ({data?.total || 0})</span>
            {(data?.newCount || 0) > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#C8F53A]/15 text-[#C8F53A] text-xs font-extrabold font-mono-nums">
                {data?.newCount} ta yangi
              </span>
            )}
          </h2>
          <p className="text-xs text-[#9CA3AF]">
            Kirish oynasidan kelgan telefon raqamlari va qiziqishlar ro‘yxati
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          aria-label="Arizalarni CSV formatida yuklab olish"
          className="min-h-[42px] px-4 rounded-xl bg-[#2A2B35] text-white text-xs font-bold hover:bg-[#353744] flex items-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#C8F53A]" />
          <span>CSV eksport</span>
        </button>
      </div>

      {notice && (
        <div className="px-4 py-2 rounded-xl bg-[#C8F53A]/15 text-[#C8F53A] text-xs font-bold">
          {notice}
        </div>
      )}

      {/* Search & Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-[#1E2029] p-4 rounded-2xl border border-white/[0.06]">
        <div className="relative">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ism yoki telefon qidirish..."
            aria-label="Telefon yoki ism bo'yicha qidirish"
            className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
          />
        </div>

        <select
          aria-label="Holat bo'yicha filtr"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[40px] px-3 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
        >
          <option value="all">Barcha holatlar</option>
          <option value="yangi">Yangi</option>
          <option value="bog'langan">Bog‘langan</option>
          <option value="rad etilgan">Rad etilgan</option>
        </select>

        <select
          aria-label="Kurs bo'yicha filtr"
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          className="min-h-[40px] px-3 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
        >
          <option value="all">Barcha kurslar</option>
          {ONBOARDING_COURSES.map((c) => (
            <option key={c.id} value={c.label}>
              {c.label}
            </option>
          ))}
        </select>

        <input
          type="date"
          aria-label="Sana bo'yicha filtr"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="min-h-[40px] px-3 rounded-xl bg-[#14151C] border border-white/10 text-xs text-white"
        />
      </div>

      {/* Leads Table */}
      <div className="bg-[#1E2029] border border-white/[0.06] rounded-2xl overflow-hidden">
        {isLoading ? (
          <div className="p-6 text-center text-xs text-[#9CA3AF]">Yuklanmoqda...</div>
        ) : leads.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#9CA3AF]">
            Hozircha bu filtr bo‘yicha arizalar topilmadi.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.06] text-[#9CA3AF] bg-[#191B23]">
                <tr>
                  <th className="p-3.5">Sana</th>
                  <th className="p-3.5">Ism</th>
                  <th className="p-3.5">Telefon</th>
                  <th className="p-3.5">Kurslar va mavzular</th>
                  <th className="p-3.5">Holat</th>
                  <th className="p-3.5">Izoh</th>
                  <th className="p-3.5 text-right">Amal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {leads.map((lead) => {
                  const noteVal =
                    noteDrafts[lead.id] !== undefined ? noteDrafts[lead.id] : lead.note || '';
                  const noteDirty = noteDrafts[lead.id] !== undefined && noteDrafts[lead.id] !== (lead.note || '');
                  return (
                    <tr key={lead.id} className="align-top hover:bg-white/[0.015]">
                      <td className="p-3.5 whitespace-nowrap text-[#9CA3AF] font-mono-nums">
                        <div>{lead.created_at.slice(0, 10)}</div>
                        <div className="text-[11px] opacity-75">{lead.created_at.slice(11, 16)}</div>
                      </td>

                      <td className="p-3.5 font-bold text-white whitespace-nowrap">
                        {lead.name || 'Ism ko‘rsatilmagan'}
                      </td>

                      <td className="p-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono-nums font-bold text-white">{lead.phone}</span>
                          <button
                            type="button"
                            onClick={() => void handleCopyPhone(lead)}
                            aria-label={`${lead.phone} nusxalash`}
                            title="Nusxalash"
                            className="w-8 h-8 rounded-lg bg-[#2A2B35] text-white/80 hover:text-[#C8F53A] flex items-center justify-center cursor-pointer"
                          >
                            {copiedId === lead.id ? (
                              <Check className="w-3.5 h-3.5 text-[#C8F53A]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <a
                            href={`tel:${lead.phone}`}
                            aria-label={`${lead.phone} qo'ng'iroq qilish`}
                            title="Qo'ng'iroq qilish"
                            className="w-8 h-8 rounded-lg bg-[#C8F53A]/15 text-[#C8F53A] hover:bg-[#C8F53A]/25 flex items-center justify-center"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </td>

                      <td className="p-3.5 min-w-[220px] space-y-1.5">
                        <div className="flex flex-wrap gap-1">
                          {lead.interested_courses.map((c) => (
                            <span
                              key={c}
                              className="px-2 py-0.5 rounded-md bg-white/10 text-white font-semibold text-[11px]"
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                        {lead.interested_topics.length > 0 && (
                          <div className="text-[11px] text-[#9CA3AF]">
                            {lead.interested_topics.join(', ')}
                          </div>
                        )}
                      </td>

                      <td className="p-3.5 whitespace-nowrap">
                        <select
                          aria-label={`${lead.name || lead.phone} holati`}
                          value={lead.status}
                          onChange={(e) =>
                            updateMut.mutate({ id: lead.id, status: e.target.value as LeadStatus })
                          }
                          className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer bg-[#14151C] ${
                            STATUS_STYLE[lead.status]
                          }`}
                        >
                          <option value="yangi">yangi</option>
                          <option value="bog'langan">bog&apos;langan</option>
                          <option value="rad etilgan">rad etilgan</option>
                        </select>
                      </td>

                      <td className="p-3.5 min-w-[200px]">
                        <div className="flex items-center gap-1.5">
                          <input
                            value={noteVal}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({ ...prev, [lead.id]: e.target.value }))
                            }
                            placeholder="Izoh yozish..."
                            aria-label={`${lead.name || lead.phone} uchun izoh`}
                            className="w-full min-h-[34px] px-2.5 rounded-lg bg-[#14151C] border border-white/10 text-xs text-white"
                          />
                          {noteDirty && (
                            <button
                              type="button"
                              onClick={() => updateMut.mutate({ id: lead.id, note: noteVal })}
                              className="px-2.5 py-1.5 rounded-lg bg-[#C8F53A] text-[#14151C] font-bold text-[11px] cursor-pointer shrink-0"
                            >
                              Saqlash
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="p-3.5 text-right whitespace-nowrap">
                        {(adminRole === 'owner' || adminRole === 'admin') && (
                          <button
                            type="button"
                            onClick={() => deleteMut.mutate(lead.id)}
                            aria-label={`${lead.name || lead.phone} o'chirish`}
                            className="w-8 h-8 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 inline-flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
