import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Trash2, Pencil, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PageHeader from "@/components/shared/PageHeader";
import MarcheSelector from "@/components/shared/MarcheSelector";
import DataTable from "@/components/shared/DataTable";
import { formatCurrency } from "@/components/shared/FormatCurrency";
import { useMarche } from "@/components/shared/MarcheContext";

const TYPES = ["PV de Réception", "Désordres GPA", "CMF et Préjudices"];
const EMPTY = { type_reserve: "PV de Réception", objet: "", delai_levee: "", estimation_ht: 0 };

export default function Reserves() {
  const { selectedMarcheId: globalMarcheId } = useMarche();
  const [marcheId, setMarcheId] = useState(globalMarcheId || "");

  useEffect(() => { if (globalMarcheId && !marcheId) setMarcheId(globalMarcheId); }, [globalMarcheId]);
  const [items, setItems] = useState([]);
  const [tab, setTab] = useState("PV de Réception");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    if (marcheId) base44.entities.Reserve.filter({ marche_id: marcheId }).then(setItems);
  }, [marcheId]);

  function openNew() { setForm({...EMPTY, type_reserve: tab}); setEditId(null); setDialogOpen(true); }
  function openEdit(item) { setForm({...EMPTY, ...item}); setEditId(item.id); setDialogOpen(true); }

  async function save() {
    const data = { ...form, marche_id: marcheId };
    if (editId) await base44.entities.Reserve.update(editId, data);
    else await base44.entities.Reserve.create(data);
    setDialogOpen(false);
    base44.entities.Reserve.filter({ marche_id: marcheId }).then(setItems);
  }

  async function remove(id) {
    await base44.entities.Reserve.delete(id);
    base44.entities.Reserve.filter({ marche_id: marcheId }).then(setItems);
  }

  const filtered = items.filter(i => i.type_reserve === tab);
  const total = filtered.reduce((s, i) => s + (i.estimation_ht || 0), 0);

  const columns = [
    { header: "Objet", render: r => <span className="font-medium">{r.objet || "—"}</span> },
    { header: "Délai imparti", key: "delai_levee" },
    { header: "Estimation HT", render: r => formatCurrency(r.estimation_ht), cellClassName: "text-right font-mono" },
    { header: "", render: r => (
      <div className="flex gap-1">
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(r)}><Pencil className="w-3 h-3" /></Button>
        <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => remove(r.id)}><Trash2 className="w-3 h-3" /></Button>
      </div>
    )}
  ];

  return (
    <div>
      <PageHeader title="Pièce 9 — Réserves" description="Réserves assorties au Décompte Général">
        {marcheId && <Button onClick={openNew} className="bg-amber-500 hover:bg-amber-600 text-white"><Plus className="w-4 h-4 mr-2" /> Ajouter</Button>}
      </PageHeader>
      <div className="mb-6"><MarcheSelector value={marcheId} onChange={setMarcheId} /></div>
      {marcheId && (
        <>
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="mb-4">
              {TYPES.map(t => (
                <TabsTrigger key={t} value={t}>
                  {t} ({items.filter(i => i.type_reserve === t).length})
                </TabsTrigger>
              ))}
            </TabsList>
            {TYPES.map(t => (
              <TabsContent key={t} value={t}>
                <DataTable columns={columns} data={items.filter(i => i.type_reserve === t)} emptyMessage="Aucune réserve" />
              </TabsContent>
            ))}
          </Tabs>
          {filtered.length > 0 && (
            <div className="mt-4 bg-purple-50 border border-purple-200 rounded-xl p-4 flex justify-between items-center">
              <span className="text-sm font-medium text-purple-700">Montant estimé des réserves « {tab} »</span>
              <span className="text-lg font-bold text-purple-700">{formatCurrency(total)}</span>
            </div>
          )}
        </>
      )}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editId ? "Modifier" : "Ajouter une réserve"}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>Type de réserve</Label>
              <Select value={form.type_reserve} onValueChange={v => setForm({...form, type_reserve: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Objet</Label><Textarea value={form.objet} onChange={e => setForm({...form, objet: e.target.value})} /></div>
            <div><Label>Délai imparti</Label><Input value={form.delai_levee} onChange={e => setForm({...form, delai_levee: e.target.value})} /></div>
            <div><Label>Estimation HT (€)</Label><Input type="number" step="0.01" value={form.estimation_ht} onChange={e => setForm({...form, estimation_ht: parseFloat(e.target.value)||0})} /></div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
            <Button onClick={save} className="bg-amber-500 hover:bg-amber-600 text-white">Enregistrer</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}