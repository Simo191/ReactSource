import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const emptyForm = {
  designation: "", du: "", au: "", statut: "Projet",
  releve_id: "",
  montant_prevu: 0, montant_nouveau: 0, montant_cumule: 0,
  montant_releve: 0, pourcentage_revision: 0, revision_eur: 0,
  montant_revise: 0, montant_ht_entreprise: 0, montant_ht_decompte_retenu: 0,
  avancement: 0,
};

export default function AddDecompteModal({ marcheId, releves = [], onClose }) {
  const [form, setForm] = useState(emptyForm);
  const queryClient = useQueryClient();

  const createMut = useMutation({
    mutationFn: (d) => base44.entities.DecompteTravaux.create(d),
    onSuccess: () => {
      queryClient.invalidateQueries(["decomptes", marcheId]);
      onClose();
    },
  });

  function f(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  function submit() {
    const data = { ...form, marche_id: marcheId };
    ["montant_prevu","montant_nouveau","montant_cumule","montant_releve","revision_eur",
     "montant_revise","montant_ht_entreprise","montant_ht_decompte_retenu","avancement","pourcentage_revision"]
      .forEach(k => { data[k] = parseFloat(data[k]) || 0; });
    createMut.mutate(data);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-xl mx-4 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b bg-slate-50 rounded-t-xl">
          <h2 className="font-semibold text-slate-800">Ajouter un décompte</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-200 transition">
            <X className="w-4 h-4 text-slate-500" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          <div>
            <Label className="text-xs font-medium text-slate-600">PDM parent (relevé)</Label>
            <Select value={form.releve_id} onValueChange={(v) => setForm({ ...form, releve_id: v })}>
              <SelectTrigger className="mt-1 h-9"><SelectValue placeholder="— Aucun —" /></SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>— Aucun —</SelectItem>
                {releves.map(r => <SelectItem key={r.id} value={r.id}>{r.nature || r.numero}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs font-medium text-slate-600">Désignation *</Label>
            <Input value={form.designation} onChange={f("designation")} className="mt-1 h-9" placeholder="Ex: Décompte mensuel n°01 07/25" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-medium text-slate-600">Du</Label>
              <Input type="date" value={form.du} onChange={f("du")} className="mt-1 h-9" />
            </div>
            <div>
              <Label className="text-xs font-medium text-slate-600">Au</Label>
              <Input type="date" value={form.au} onChange={f("au")} className="mt-1 h-9" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-medium text-slate-600">Statut</Label>
              <Select value={form.statut} onValueChange={(v) => setForm({ ...form, statut: v })}>
                <SelectTrigger className="mt-1 h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Projet","Validé","Transmis","Refusé"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-medium text-slate-600">Avancement (%)</Label>
              <Input type="number" value={form.avancement} onChange={f("avancement")} className="mt-1 h-9" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-medium text-slate-600">Montant Prévu (€)</Label>
              <Input type="number" step="0.01" value={form.montant_prevu} onChange={f("montant_prevu")} className="mt-1 h-9" />
            </div>
            <div>
              <Label className="text-xs font-medium text-slate-600">Montant Nouveau (€)</Label>
              <Input type="number" step="0.01" value={form.montant_nouveau} onChange={f("montant_nouveau")} className="mt-1 h-9" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-medium text-slate-600">Montant Cumulé (€)</Label>
              <Input type="number" step="0.01" value={form.montant_cumule} onChange={f("montant_cumule")} className="mt-1 h-9" />
            </div>
            <div>
              <Label className="text-xs font-medium text-slate-600">Montant Relevé (€)</Label>
              <Input type="number" step="0.01" value={form.montant_releve} onChange={f("montant_releve")} className="mt-1 h-9" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-medium text-slate-600">% Révision</Label>
              <Input type="number" step="0.001" value={form.pourcentage_revision} onChange={f("pourcentage_revision")} className="mt-1 h-9" />
            </div>
            <div>
              <Label className="text-xs font-medium text-slate-600">Révision (€)</Label>
              <Input type="number" step="0.01" value={form.revision_eur} onChange={f("revision_eur")} className="mt-1 h-9" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-medium text-slate-600">Montant Révisé (€)</Label>
              <Input type="number" step="0.01" value={form.montant_revise} onChange={f("montant_revise")} className="mt-1 h-9" />
            </div>
            <div>
              <Label className="text-xs font-medium text-slate-600">Montant HT Entreprise (€)</Label>
              <Input type="number" step="0.01" value={form.montant_ht_entreprise} onChange={f("montant_ht_entreprise")} className="mt-1 h-9" />
            </div>
          </div>

          <div>
            <Label className="text-xs font-medium text-slate-600">Montant HT Décompte Retenu (€)</Label>
            <Input type="number" step="0.01" value={form.montant_ht_decompte_retenu} onChange={f("montant_ht_decompte_retenu")} className="mt-1 h-9" />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t flex justify-end gap-2 bg-slate-50 rounded-b-xl">
          <Button variant="outline" onClick={onClose}>Annuler</Button>
          <Button
            className="bg-amber-500 hover:bg-amber-600 text-white"
            onClick={submit}
            disabled={!form.designation || createMut.isPending}
          >
            {createMut.isPending ? "Création..." : "Créer le décompte"}
          </Button>
        </div>
      </div>
    </div>
  );
}