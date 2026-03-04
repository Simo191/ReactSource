import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Trash2, Pencil } from "lucide-react";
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

const CATEGORIES = ["Prix de Base", "Prix Nouveaux", "Prix Provisoires"];
const EMPTY = { categorie: "Prix de Base", nature_ouvrage: "", periode: "", coefficient: "", libelle: "", montant_ht: 0, observations: "" };

export default function TravauxRealises() {
  const { selectedMarcheId: globalMarcheId } = useMarche();
  const [marcheId, setMarcheId] = useState(globalMarcheId || "");

  useEffect(() => { if (globalMarcheId && !marcheId) setMarcheId(globalMarcheId); }, [globalMarcheId]);
  const [items, setItems] = useState([]);
  const [tab, setTab] = useState("Prix de Base");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    if (marcheId) base44.entities.TravauxRealise.filter({ marche_id: marcheId }).then(setItems);
  }, [marcheId]);

  function openNew() { setForm({...EMPTY, categorie: tab}); setEditId(null); setDialogOpen(true); }
  function openEdit(item) { setForm({...EMPTY, ...item}); setEditId(item.id); setDialogOpen(true); }

  async function save() {
    const data = { ...form, marche_id: marcheId };
    if (editId) await base44.entities.TravauxRealise.update(editId, data);
    else await base44.entities.TravauxRealise.create(data);
    setDialogOpen(false);
    base44.entities.TravauxRealise.filter({ marche_id: marcheId }).then(setItems);
  }

  async function remove(id) {
    await base44.entities.TravauxRealise.delete(id);
    base44.entities.TravauxRealise.filter({ marche_id: marcheId }).then(setItems);
  }

  const filtered = items.filter(i => i.categorie === tab);
  const total = filtered.reduce((s, i) => s + (i.montant_ht || 0), 0);

  const columns = [
    { header: "Nature d'ouvrage", key: "nature_ouvrage" },
    { header: "Période", key: "periode" },
    { header: "Coef.", key: "coefficient" },
    { header: "Libellé", render: r => <span className="font-medium">{r.libelle}</span> },
    { header: "Montant HT", render: r => formatCurrency(r.montant_ht), cellClassName: "text-right font-mono" },
    { header: "", render: r => (
      <div className="flex gap-1">
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(r)}><Pencil className="w-3 h-3" /></Button>
        <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => remove(r.id)}><Trash2 className="w-3 h-3" /></Button>
      </div>
    )}
  ];

  return (
    <div>
      <PageHeader title="Pièce 5 — Travaux Réalisés" description="Récapitulatif des travaux réalisés par catégorie">
        {marcheId && <Button onClick={openNew} className="bg-amber-500 hover:bg-amber-600 text-white"><Plus className="w-4 h-4 mr-2" /> Ajouter</Button>}
      </PageHeader>
      <div className="mb-6"><MarcheSelector value={marcheId} onChange={setMarcheId} /></div>
      {marcheId && (
        <>
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="mb-4">
              {CATEGORIES.map(c => (
                <TabsTrigger key={c} value={c}>
                  {c} ({items.filter(i => i.categorie === c).length})
                </TabsTrigger>
              ))}
            </TabsList>
            {CATEGORIES.map(c => (
              <TabsContent key={c} value={c}>
                <DataTable columns={columns} data={items.filter(i => i.categorie === c)} emptyMessage={`Aucun ${c.toLowerCase()}`} />
              </TabsContent>
            ))}
          </Tabs>
          <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-4 flex justify-between items-center">
            <span className="text-sm font-medium text-amber-700">Total « {tab} »</span>
            <span className="text-lg font-bold text-amber-700">{formatCurrency(total)}</span>
          </div>
        </>
      )}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editId ? "Modifier" : "Ajouter des travaux"}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>Catégorie</Label>
              <Select value={form.categorie} onValueChange={v => setForm({...form, categorie: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Libellé *</Label><Input value={form.libelle} onChange={e => setForm({...form, libelle: e.target.value})} /></div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Nature d'ouvrage</Label><Input value={form.nature_ouvrage} onChange={e => setForm({...form, nature_ouvrage: e.target.value})} /></div>
              <div><Label>Période</Label><Input value={form.periode} onChange={e => setForm({...form, periode: e.target.value})} /></div>
              <div><Label>Coef.</Label><Input value={form.coefficient} onChange={e => setForm({...form, coefficient: e.target.value})} /></div>
            </div>
            <div><Label>Montant HT (€)</Label><Input type="number" step="0.01" value={form.montant_ht} onChange={e => setForm({...form, montant_ht: parseFloat(e.target.value)||0})} /></div>
            <div><Label>Observations</Label><Textarea value={form.observations} onChange={e => setForm({...form, observations: e.target.value})} /></div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
            <Button onClick={save} className="bg-amber-500 hover:bg-amber-600 text-white" disabled={!form.libelle}>Enregistrer</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}