import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Trash2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import PageHeader from "@/components/shared/PageHeader";
import MarcheSelector from "@/components/shared/MarcheSelector";
import DataTable from "@/components/shared/DataTable";
import { formatCurrency } from "@/components/shared/FormatCurrency";
import { useMarche } from "@/components/shared/MarcheContext";

const TYPES = ["Réfaction", "Indemnisation du titulaire", "Indemnisation de SNCF", "Sanctions", "Primes", "Remises", "Bonus", "Malus", "DRC", "Autre soumis à TVA", "Autre non-soumis à TVA"];
const EMPTY = { type_charge: "Réfaction", libelle: "", taux_tva: 0.2, montant_soumis_tva: 0, montant_revision: 0, montant_non_soumis_tva: 0, observations: "" };

export default function AutresElements() {
  const { selectedMarcheId: globalMarcheId } = useMarche();
  const [marcheId, setMarcheId] = useState(globalMarcheId || "");

  useEffect(() => { if (globalMarcheId && !marcheId) setMarcheId(globalMarcheId); }, [globalMarcheId]);
  const [items, setItems] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    if (marcheId) base44.entities.AutreElement.filter({ marche_id: marcheId }).then(setItems);
  }, [marcheId]);

  function openNew() { setForm(EMPTY); setEditId(null); setDialogOpen(true); }
  function openEdit(item) { setForm({...EMPTY, ...item}); setEditId(item.id); setDialogOpen(true); }

  async function save() {
    const data = { ...form, marche_id: marcheId };
    if (editId) await base44.entities.AutreElement.update(editId, data);
    else await base44.entities.AutreElement.create(data);
    setDialogOpen(false);
    base44.entities.AutreElement.filter({ marche_id: marcheId }).then(setItems);
  }

  async function remove(id) {
    await base44.entities.AutreElement.delete(id);
    base44.entities.AutreElement.filter({ marche_id: marcheId }).then(setItems);
  }

  const totalSoumis = items.reduce((s, i) => s + (i.montant_soumis_tva || 0), 0);
  const totalRevision = items.reduce((s, i) => s + (i.montant_revision || 0), 0);
  const totalNonSoumis = items.reduce((s, i) => s + (i.montant_non_soumis_tva || 0), 0);

  const columns = [
    { header: "Type", render: r => <span className="text-xs px-2 py-1 rounded-full bg-slate-100">{r.type_charge}</span> },
    { header: "Libellé", render: r => <span className="font-medium">{r.libelle}</span> },
    { header: "Soumis TVA", render: r => formatCurrency(r.montant_soumis_tva), cellClassName: "text-right font-mono" },
    { header: "Révision", render: r => formatCurrency(r.montant_revision), cellClassName: "text-right font-mono" },
    { header: "Non soumis", render: r => formatCurrency(r.montant_non_soumis_tva), cellClassName: "text-right font-mono" },
    { header: "", render: r => (
      <div className="flex gap-1">
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(r)}><Pencil className="w-3 h-3" /></Button>
        <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => remove(r.id)}><Trash2 className="w-3 h-3" /></Button>
      </div>
    )}
  ];

  return (
    <div>
      <PageHeader title="Pièce 8 — Autres Éléments" description="Réfactions, indemnisations, sanctions, primes, remises…">
        {marcheId && <Button onClick={openNew} className="bg-amber-500 hover:bg-amber-600 text-white"><Plus className="w-4 h-4 mr-2" /> Ajouter</Button>}
      </PageHeader>
      <div className="mb-6"><MarcheSelector value={marcheId} onChange={setMarcheId} /></div>
      {marcheId && (
        <>
          <DataTable columns={columns} data={items} emptyMessage="Aucun élément" />
          {items.length > 0 && (
            <div className="mt-4 bg-slate-800 rounded-xl p-5 text-white grid grid-cols-3 gap-4">
              <div><p className="text-xs text-slate-400">Soumis TVA</p><p className="text-lg font-bold">{formatCurrency(totalSoumis)}</p></div>
              <div><p className="text-xs text-slate-400">Révision</p><p className="text-lg font-bold">{formatCurrency(totalRevision)}</p></div>
              <div><p className="text-xs text-slate-400">Non soumis</p><p className="text-lg font-bold">{formatCurrency(totalNonSoumis)}</p></div>
            </div>
          )}
        </>
      )}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editId ? "Modifier" : "Ajouter un élément"}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>Type de charge</Label>
              <Select value={form.type_charge} onValueChange={v => setForm({...form, type_charge: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Libellé *</Label><Input value={form.libelle} onChange={e => setForm({...form, libelle: e.target.value})} /></div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Soumis TVA (€)</Label><Input type="number" step="0.01" value={form.montant_soumis_tva} onChange={e => setForm({...form, montant_soumis_tva: parseFloat(e.target.value)||0})} /></div>
              <div><Label>Révision (€)</Label><Input type="number" step="0.01" value={form.montant_revision} onChange={e => setForm({...form, montant_revision: parseFloat(e.target.value)||0})} /></div>
              <div><Label>Non soumis (€)</Label><Input type="number" step="0.01" value={form.montant_non_soumis_tva} onChange={e => setForm({...form, montant_non_soumis_tva: parseFloat(e.target.value)||0})} /></div>
            </div>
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