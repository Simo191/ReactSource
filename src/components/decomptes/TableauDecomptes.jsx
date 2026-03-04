import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, ChevronDown, Plus, Pencil, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency } from "@/components/shared/FormatCurrency";

const statutBadge = (s) => {
  const colors = {
    "Projet": "bg-blue-100 text-blue-700",
    "Validé": "bg-green-100 text-green-700",
    "Transmis": "bg-amber-100 text-amber-700",
    "Refusé": "bg-red-100 text-red-700",
  };
  return <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${colors[s] || "bg-slate-100 text-slate-600"}`}>{s}</span>;
};

const emptyForm = {
  designation: "", du: "", au: "", statut: "Projet",
  montant_prevu: 0, montant_nouveau: 0, montant_cumule: 0,
  montant_releve: 0, pourcentage_revision: 0, revision_eur: 0,
  montant_revise: 0, montant_ht_entreprise: 0, montant_ht_decompte_retenu: 0,
  avancement: 0, releve_id: ""
};

export default function TableauDecomptes({ marcheId, releves = [], onDecompteSelect, selectedDecompteId }) {
  const [expanded, setExpanded] = useState({});
  const [panelOpen, setPanelOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [parentReleveId, setParentReleveId] = useState("");
  const queryClient = useQueryClient();

  const { data: decomptes = [] } = useQuery({
    queryKey: ["decomptes", marcheId],
    queryFn: () => base44.entities.DecompteTravaux.filter({ marche_id: marcheId }),
    enabled: !!marcheId,
  });

  const createMut = useMutation({
    mutationFn: (d) => base44.entities.DecompteTravaux.create(d),
    onSuccess: () => { queryClient.invalidateQueries(["decomptes"]); setPanelOpen(false); }
  });
  const updateMut = useMutation({
    mutationFn: ({ id, d }) => base44.entities.DecompteTravaux.update(id, d),
    onSuccess: () => { queryClient.invalidateQueries(["decomptes"]); setPanelOpen(false); }
  });
  const deleteMut = useMutation({
    mutationFn: (id) => base44.entities.DecompteTravaux.delete(id),
    onSuccess: () => queryClient.invalidateQueries(["decomptes"])
  });

  function openPanel(decompte = null, releveId = "") {
    setEditing(decompte);
    setParentReleveId(decompte?.releve_id || releveId);
    setForm(decompte ? { ...decompte } : { ...emptyForm, releve_id: releveId });
    setPanelOpen(true);
  }

  function submit() {
    const data = { ...form, marche_id: marcheId, releve_id: form.releve_id || parentReleveId };
    ["montant_prevu","montant_nouveau","montant_cumule","montant_releve","revision_eur","montant_revise","montant_ht_entreprise","montant_ht_decompte_retenu","avancement","pourcentage_revision"].forEach(k => { data[k] = parseFloat(data[k]) || 0; });
    if (editing) updateMut.mutate({ id: editing.id, d: data });
    else createMut.mutate(data);
  }

  const cols = ["Désignation","Du","Au","Statut","Montant Prévu","Montant Nouveau","Montant Cumulé","Montant Relevé","% Rév.","Révision €","Montant Révisé","Montant HT Entrep.","Montant HT Décompte Retenu"];

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar d'ajout */}
      <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border-b border-slate-200 shrink-0">
        <span className="text-xs font-semibold text-slate-600">Décompte de travaux</span>
        <Button size="sm" className="ml-auto h-6 text-xs bg-amber-500 hover:bg-amber-600 text-white px-2" onClick={() => openPanel()}>
          <Plus className="w-3 h-3 mr-1" /> Ajouter un décompte
        </Button>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto text-xs">
        <table className="w-full border-collapse min-w-[1200px]">
          <thead className="sticky top-0 z-10 bg-slate-700 text-white">
            <tr>
              <th className="w-6 px-1 py-1.5 border-r border-slate-600"></th>
              {cols.map(c => (
                <th key={c} className="px-2 py-1.5 text-left font-medium text-xs border-r border-slate-600 whitespace-nowrap">{c}</th>
              ))}
              <th className="px-2 py-1.5 w-12"></th>
            </tr>
          </thead>
          <tbody>
            {releves.length === 0 && decomptes.length === 0 && (
              <tr><td colSpan={cols.length + 2} className="px-4 py-8 text-center text-slate-400">Aucun décompte. Créez un PDM (relevé) puis ajoutez des décomptes.</td></tr>
            )}

            {/* Groupé par PDM (relevé) */}
            {releves.map(releve => {
              const rdecs = decomptes.filter(d => d.releve_id === releve.id);
              const isExp = expanded[releve.id] !== false; // expanded by default
              return [
                // Ligne PDM (relevé parent)
                <tr key={`pdm-${releve.id}`} className="bg-amber-50 border-b border-amber-200 font-medium">
                  <td className="px-1 py-1.5 border-r border-slate-200">
                    <button onClick={() => setExpanded(e => ({ ...e, [releve.id]: !isExp }))}>
                      {isExp ? <ChevronDown className="w-3 h-3 text-slate-500" /> : <ChevronRight className="w-3 h-3 text-slate-500" />}
                    </button>
                  </td>
                  <td className="px-2 py-1.5 border-r border-slate-100 text-amber-800 font-semibold" colSpan={cols.length}>
                    📋 {releve.nature || releve.numero}
                    <span className="ml-2 text-xs font-normal text-amber-600">{releve.date_releve}</span>
                  </td>
                  <td className="px-1 py-1">
                    <button className="p-0.5 hover:bg-amber-200 rounded" onClick={() => openPanel(null, releve.id)} title="Ajouter un décompte ici">
                      <Plus className="w-3 h-3 text-amber-600" />
                    </button>
                  </td>
                </tr>,
                // Décomptes du PDM
                ...(isExp ? rdecs.map((d, idx) => (
                  <tr
                    key={d.id}
                    onClick={() => onDecompteSelect && onDecompteSelect(d)}
                    className={`border-b border-slate-100 cursor-pointer hover:bg-blue-50 ${selectedDecompteId === d.id ? "bg-blue-50 border-l-2 border-l-blue-500" : idx % 2 === 0 ? "bg-white" : "bg-slate-50/40"}`}
                  >
                    <td className="px-1 py-1 border-r border-slate-100 pl-5">›</td>
                    <td className="px-2 py-1 border-r border-slate-100 text-slate-700">{d.designation}</td>
                    <td className="px-2 py-1 border-r border-slate-100 text-slate-500">{d.du}</td>
                    <td className="px-2 py-1 border-r border-slate-100 text-slate-500">{d.au}</td>
                    <td className="px-2 py-1 border-r border-slate-100">{statutBadge(d.statut)}</td>
                    <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{formatCurrency(d.montant_prevu)}</td>
                    <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{formatCurrency(d.montant_nouveau)}</td>
                    <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{formatCurrency(d.montant_cumule)}</td>
                    <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{formatCurrency(d.montant_releve)}</td>
                    <td className="px-2 py-1 border-r border-slate-100 text-right font-mono text-blue-600">{d.pourcentage_revision?.toFixed(3)} %</td>
                    <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{formatCurrency(d.revision_eur)}</td>
                    <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{formatCurrency(d.montant_revise)}</td>
                    <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{formatCurrency(d.montant_ht_entreprise)}</td>
                    <td className="px-2 py-1 border-r border-slate-100 text-right font-mono font-semibold text-blue-700 bg-blue-50">{formatCurrency(d.montant_ht_decompte_retenu)}</td>
                    <td className="px-1 py-1">
                      <div className="flex gap-0.5">
                        <button className="p-0.5 hover:bg-slate-200 rounded" onClick={(e) => { e.stopPropagation(); openPanel(d); }}><Pencil className="w-3 h-3 text-slate-400" /></button>
                        <button className="p-0.5 hover:bg-red-100 rounded" onClick={(e) => { e.stopPropagation(); if(confirm("Supprimer ?")) deleteMut.mutate(d.id); }}><Trash2 className="w-3 h-3 text-red-400" /></button>
                      </div>
                    </td>
                  </tr>
                )) : [])
              ];
            })}

            {/* Décomptes sans PDM */}
            {decomptes.filter(d => !d.releve_id || !releves.find(r => r.id === d.releve_id)).map((d, idx) => (
              <tr
                key={d.id}
                onClick={() => onDecompteSelect && onDecompteSelect(d)}
                className={`border-b border-slate-100 cursor-pointer hover:bg-blue-50 ${selectedDecompteId === d.id ? "bg-blue-50" : idx % 2 === 0 ? "bg-white" : "bg-slate-50/40"}`}
              >
                <td className="px-1 py-1 border-r border-slate-100"></td>
                <td className="px-2 py-1 border-r border-slate-100 text-slate-700">{d.designation}</td>
                <td className="px-2 py-1 border-r border-slate-100 text-slate-500">{d.du}</td>
                <td className="px-2 py-1 border-r border-slate-100 text-slate-500">{d.au}</td>
                <td className="px-2 py-1 border-r border-slate-100">{statutBadge(d.statut)}</td>
                <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{formatCurrency(d.montant_prevu)}</td>
                <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{formatCurrency(d.montant_nouveau)}</td>
                <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{formatCurrency(d.montant_cumule)}</td>
                <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{formatCurrency(d.montant_releve)}</td>
                <td className="px-2 py-1 border-r border-slate-100 text-right font-mono text-blue-600">{d.pourcentage_revision?.toFixed(3)} %</td>
                <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{formatCurrency(d.revision_eur)}</td>
                <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{formatCurrency(d.montant_revise)}</td>
                <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{formatCurrency(d.montant_ht_entreprise)}</td>
                <td className="px-2 py-1 border-r border-slate-100 text-right font-mono font-semibold text-blue-700 bg-blue-50">{formatCurrency(d.montant_ht_decompte_retenu)}</td>
                <td className="px-1 py-1">
                  <div className="flex gap-0.5">
                    <button className="p-0.5 hover:bg-slate-200 rounded" onClick={(e) => { e.stopPropagation(); openPanel(d); }}><Pencil className="w-3 h-3 text-slate-400" /></button>
                    <button className="p-0.5 hover:bg-red-100 rounded" onClick={(e) => { e.stopPropagation(); if(confirm("Supprimer ?")) deleteMut.mutate(d.id); }}><Trash2 className="w-3 h-3 text-red-400" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Panel create/edit */}
      {panelOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/30" onClick={() => setPanelOpen(false)} />
          <div className="w-full max-w-lg bg-white shadow-2xl flex flex-col h-full overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-3 border-b bg-slate-50 shrink-0">
              <h2 className="font-semibold text-sm text-slate-800">{editing ? "Modifier le décompte" : "Nouveau décompte"}</h2>
              <button onClick={() => setPanelOpen(false)} className="p-1 rounded hover:bg-slate-200"><X className="w-4 h-4" /></button>
            </div>
            <div className="flex-1 p-5 space-y-3">
              <div>
                <Label className="text-xs">PDM (Relevé parent)</Label>
                <Select value={form.releve_id || ""} onValueChange={(v) => setForm({ ...form, releve_id: v })}>
                  <SelectTrigger className="mt-1 h-8 text-sm"><SelectValue placeholder="Aucun (décompte libre)" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={null}>— Aucun —</SelectItem>
                    {releves.map(r => <SelectItem key={r.id} value={r.id}>{r.nature || r.numero}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Désignation *</Label>
                <Input value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="mt-1 h-8 text-sm" placeholder="Ex: Décompte mensuel n°01 07/25" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs">Du</Label><Input type="date" value={form.du} onChange={(e) => setForm({ ...form, du: e.target.value })} className="mt-1 h-8 text-sm" /></div>
                <div><Label className="text-xs">Au</Label><Input type="date" value={form.au} onChange={(e) => setForm({ ...form, au: e.target.value })} className="mt-1 h-8 text-sm" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Statut</Label>
                  <Select value={form.statut} onValueChange={(v) => setForm({ ...form, statut: v })}>
                    <SelectTrigger className="mt-1 h-8 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["Projet","Validé","Transmis","Refusé"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div><Label className="text-xs">Avancement (%)</Label><Input type="number" value={form.avancement} onChange={(e) => setForm({ ...form, avancement: e.target.value })} className="mt-1 h-8 text-sm" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs">Montant Prévu (€)</Label><Input type="number" step="0.01" value={form.montant_prevu} onChange={(e) => setForm({ ...form, montant_prevu: e.target.value })} className="mt-1 h-8 text-sm" /></div>
                <div><Label className="text-xs">Montant Nouveau (€)</Label><Input type="number" step="0.01" value={form.montant_nouveau} onChange={(e) => setForm({ ...form, montant_nouveau: e.target.value })} className="mt-1 h-8 text-sm" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs">Montant Cumulé (€)</Label><Input type="number" step="0.01" value={form.montant_cumule} onChange={(e) => setForm({ ...form, montant_cumule: e.target.value })} className="mt-1 h-8 text-sm" /></div>
                <div><Label className="text-xs">Montant Relevé (€)</Label><Input type="number" step="0.01" value={form.montant_releve} onChange={(e) => setForm({ ...form, montant_releve: e.target.value })} className="mt-1 h-8 text-sm" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs">% Révision</Label><Input type="number" step="0.001" value={form.pourcentage_revision} onChange={(e) => setForm({ ...form, pourcentage_revision: e.target.value })} className="mt-1 h-8 text-sm" /></div>
                <div><Label className="text-xs">Révision € </Label><Input type="number" step="0.01" value={form.revision_eur} onChange={(e) => setForm({ ...form, revision_eur: e.target.value })} className="mt-1 h-8 text-sm" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs">Montant Révisé (€)</Label><Input type="number" step="0.01" value={form.montant_revise} onChange={(e) => setForm({ ...form, montant_revise: e.target.value })} className="mt-1 h-8 text-sm" /></div>
                <div><Label className="text-xs">Montant HT Entreprise (€)</Label><Input type="number" step="0.01" value={form.montant_ht_entreprise} onChange={(e) => setForm({ ...form, montant_ht_entreprise: e.target.value })} className="mt-1 h-8 text-sm" /></div>
              </div>
              <div><Label className="text-xs">Montant HT Décompte Retenu (€)</Label><Input type="number" step="0.01" value={form.montant_ht_decompte_retenu} onChange={(e) => setForm({ ...form, montant_ht_decompte_retenu: e.target.value })} className="mt-1 h-8 text-sm" /></div>
            </div>
            <div className="px-5 py-3 border-t flex justify-end gap-2 bg-slate-50 shrink-0">
              <Button variant="outline" size="sm" onClick={() => setPanelOpen(false)}>Annuler</Button>
              <Button size="sm" className="bg-amber-500 hover:bg-amber-600 text-white" onClick={submit} disabled={!form.designation || createMut.isPending || updateMut.isPending}>
                {editing ? "Modifier" : "Créer"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}