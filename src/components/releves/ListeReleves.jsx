import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, ChevronDown, ChevronRight, CheckCircle2, Clock, AlertCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/components/shared/FormatCurrency";

const emptyForm = {
  numero: "",
  nature: "",
  date_releve: new Date().toISOString().split("T")[0],
  montant_prevu: 0,
  montant_travaux_moe: 0,
  montant_travaux_entreprise: 0,
  montant_revision: 0,
  source_rp: "Tous",
  statut: "Brouillon",
  dmc: "",
  botte: "",
  acm: "",
  spee: "",
  commentaires: ""
};

const statutIcon = (s) =>
  s === "Validé" ? <CheckCircle2 className="w-3.5 h-3.5 text-green-500" /> :
  s === "Transmis" ? <Clock className="w-3.5 h-3.5 text-blue-500" /> :
  s === "Refusé" ? <AlertCircle className="w-3.5 h-3.5 text-red-500" /> :
  <Clock className="w-3.5 h-3.5 text-slate-400" />;

const statutColor = (s) =>
  s === "Validé" ? "text-green-600" :
  s === "Transmis" ? "text-blue-600" :
  s === "Refusé" ? "text-red-600" :
  "text-slate-400";

export default function ListeReleves({ marcheId, onSelectReleve, selectedReleveId }) {
  const [expanded, setExpanded] = useState({});
  const [panelOpen, setPanelOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const queryClient = useQueryClient();

  const { data: releves = [] } = useQuery({
    queryKey: ["releves", marcheId],
    queryFn: () => base44.entities.RelevesTravaux.filter({ marche_id: marcheId }),
    enabled: !!marcheId,
  });

  const createMutation = useMutation({
    mutationFn: (d) => base44.entities.RelevesTravaux.create(d),
    onSuccess: () => { queryClient.invalidateQueries(["releves"]); setPanelOpen(false); }
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, d }) => base44.entities.RelevesTravaux.update(id, d),
    onSuccess: () => { queryClient.invalidateQueries(["releves"]); setPanelOpen(false); }
  });
  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.RelevesTravaux.delete(id),
    onSuccess: () => queryClient.invalidateQueries(["releves"])
  });

  function openPanel(releve = null) {
    setEditing(releve);
    setForm(releve ? { ...releve } : emptyForm);
    setPanelOpen(true);
  }

  function submit() {
    const data = { ...form, marche_id: marcheId };
    if (editing) updateMutation.mutate({ id: editing.id, d: data });
    else createMutation.mutate(data);
  }

  // Group by year-month for hierarchy
  const grouped = releves.reduce((acc, r) => {
    const key = r.date_releve ? r.date_releve.substring(0, 7) : "Sans date";
    if (!acc[key]) acc[key] = [];
    acc[key].push(r);
    return acc;
  }, {});

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-3 py-2 border-b bg-slate-50 shrink-0">
        <span className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Liste des relevés</span>
        <Button size="sm" className="h-6 text-xs bg-amber-500 hover:bg-amber-600 text-white px-2" onClick={() => openPanel()}>
          <Plus className="w-3 h-3 mr-1" /> Nouveau
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto text-xs">
        {releves.length === 0 ? (
          <div className="p-4 text-slate-400 text-center">Aucun relevé</div>
        ) : (
          Object.entries(grouped).sort((a, b) => b[0].localeCompare(a[0])).map(([month, items]) => (
            <div key={month}>
              <button
                className="w-full flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-medium text-xs border-b border-slate-200"
                onClick={() => setExpanded(e => ({ ...e, [month]: !e[month] }))}
              >
                {expanded[month] ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                {month}
              </button>
              {expanded[month] && items.map(r => (
                <div
                  key={r.id}
                  onClick={() => onSelectReleve(r)}
                  className={`flex items-start gap-2 px-4 py-2 cursor-pointer border-b border-slate-100 hover:bg-amber-50 ${selectedReleveId === r.id ? "bg-amber-50 border-l-2 border-l-amber-500" : ""}`}
                >
                  <div className="mt-0.5">{statutIcon(r.statut)}</div>
                  <div className="flex-1 min-w-0">
                    <div className={`font-medium truncate ${selectedReleveId === r.id ? "text-amber-700" : "text-slate-700"}`}>
                      {r.nature || r.numero}
                    </div>
                    <div className="text-slate-400 text-xs">{r.date_releve} — {r.numero}</div>
                    <div className={`text-xs font-medium ${statutColor(r.statut)}`}>{r.statut}</div>
                    {r.montant_travaux_moe > 0 && (
                      <div className="text-slate-500">{formatCurrency(r.montant_travaux_moe)}</div>
                    )}
                  </div>
                  <div className="flex gap-0.5 shrink-0">
                    <button className="p-0.5 hover:bg-slate-200 rounded" onClick={(e) => { e.stopPropagation(); openPanel(r); }}>
                      <Pencil className="w-3 h-3 text-slate-400" />
                    </button>
                    <button className="p-0.5 hover:bg-red-100 rounded" onClick={(e) => { e.stopPropagation(); if (confirm("Supprimer ce relevé ?")) deleteMutation.mutate(r.id); }}>
                      <Trash2 className="w-3 h-3 text-red-400" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))
        )}
      </div>

      {/* Panel nouveau/edit relevé */}
      {panelOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/30" onClick={() => setPanelOpen(false)} />
          <div className="w-full max-w-lg bg-white shadow-2xl flex flex-col h-full overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-3 border-b bg-slate-50">
              <h2 className="font-semibold text-sm text-slate-800">{editing ? "Modifier le relevé" : "Nouveau relevé"}</h2>
              <button onClick={() => setPanelOpen(false)} className="p-1 rounded hover:bg-slate-200"><X className="w-4 h-4" /></button>
            </div>
            <div className="flex-1 p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">N° Relevé *</Label>
                  <Input value={form.numero} onChange={(e) => setForm({ ...form, numero: e.target.value })} placeholder="Ex: N°02" className="mt-1 h-8 text-sm" />
                </div>
                <div>
                  <Label className="text-xs">Date du relevé</Label>
                  <Input type="date" value={form.date_releve} onChange={(e) => setForm({ ...form, date_releve: e.target.value })} className="mt-1 h-8 text-sm" />
                </div>
              </div>
              <div>
                <Label className="text-xs">Nature des travaux / Phase / Lieu</Label>
                <Input value={form.nature} onChange={(e) => setForm({ ...form, nature: e.target.value })} placeholder="Ex: Décompte mensuel" className="mt-1 h-8 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Montant Prévu (€)</Label>
                  <Input type="number" step="0.01" value={form.montant_prevu} onChange={(e) => setForm({ ...form, montant_prevu: e.target.value })} className="mt-1 h-8 text-sm" />
                </div>
                <div>
                  <Label className="text-xs">Statut</Label>
                  <Select value={form.statut} onValueChange={(v) => setForm({ ...form, statut: v })}>
                    <SelectTrigger className="mt-1 h-8 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Brouillon">Brouillon</SelectItem>
                      <SelectItem value="Validé">Validé</SelectItem>
                      <SelectItem value="Transmis">Transmis</SelectItem>
                      <SelectItem value="Refusé">Refusé</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Montant Travaux MOE (€)</Label>
                  <Input type="number" step="0.01" value={form.montant_travaux_moe} onChange={(e) => setForm({ ...form, montant_travaux_moe: e.target.value })} className="mt-1 h-8 text-sm" />
                </div>
                <div>
                  <Label className="text-xs">Montant Travaux Entreprise (€)</Label>
                  <Input type="number" step="0.01" value={form.montant_travaux_entreprise} onChange={(e) => setForm({ ...form, montant_travaux_entreprise: e.target.value })} className="mt-1 h-8 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Montant Révision (€)</Label>
                  <Input type="number" step="0.01" value={form.montant_revision} onChange={(e) => setForm({ ...form, montant_revision: e.target.value })} className="mt-1 h-8 text-sm" />
                </div>
                <div>
                  <Label className="text-xs">Source RP</Label>
                  <Input value={form.source_rp} onChange={(e) => setForm({ ...form, source_rp: e.target.value })} placeholder="Tous" className="mt-1 h-8 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {["dmc", "botte", "acm", "spee"].map((f) => (
                  <div key={f}>
                    <Label className="text-xs uppercase">{f}</Label>
                    <Input value={form[f]} onChange={(e) => setForm({ ...form, [f]: e.target.value })} className="mt-1 h-8 text-sm" />
                  </div>
                ))}
              </div>
              <div>
                <Label className="text-xs">Commentaires</Label>
                <Textarea value={form.commentaires} onChange={(e) => setForm({ ...form, commentaires: e.target.value })} rows={2} className="mt-1 text-sm" />
              </div>
            </div>
            <div className="px-5 py-3 border-t flex justify-end gap-2 bg-slate-50 shrink-0">
              <Button variant="outline" size="sm" onClick={() => setPanelOpen(false)}>Annuler</Button>
              <Button size="sm" className="bg-amber-500 hover:bg-amber-600 text-white" onClick={submit} disabled={!form.numero || createMutation.isPending || updateMutation.isPending}>
                {editing ? "Modifier" : "Créer"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}