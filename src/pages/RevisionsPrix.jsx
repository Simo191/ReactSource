import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Trash2, Pencil, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import PageHeader from "@/components/shared/PageHeader";
import MarcheSelector from "@/components/shared/MarcheSelector";
import DataTable from "@/components/shared/DataTable";
import { formatCurrency } from "@/components/shared/FormatCurrency";
import { useMarche } from "@/components/shared/MarcheContext";

const EMPTY_CONFIG = { type_revision: "Calcul des Révisions de Prix", part_fixe: 0.15, formule_unique: true, date_conditions_eco: "", index_nom: "", index_quote_part: 0.85, index_url: "" };
const EMPTY_PERIODE = { periode: "", coefficient: "", date_debut: "", date_fin: "", coef_revision: 1, montant_travaux: 0, montant_revision: 0 };

export default function RevisionsPrix() {
  const { selectedMarcheId: globalMarcheId } = useMarche();
  const [marcheId, setMarcheId] = useState(globalMarcheId || "");

  useEffect(() => { if (globalMarcheId && !marcheId) setMarcheId(globalMarcheId); }, [globalMarcheId]);
  const [config, setConfig] = useState(null);
  const [periodes, setPeriodes] = useState([]);
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [periodeDialogOpen, setPeriodeDialogOpen] = useState(false);
  const [configForm, setConfigForm] = useState(EMPTY_CONFIG);
  const [periodeForm, setPeriodeForm] = useState(EMPTY_PERIODE);
  const [editPeriodeId, setEditPeriodeId] = useState(null);

  useEffect(() => {
    if (marcheId) {
      base44.entities.RevisionPrix.filter({ marche_id: marcheId }).then(r => setConfig(r[0] || null));
      base44.entities.PeriodeRevision.filter({ marche_id: marcheId }).then(setPeriodes);
    }
  }, [marcheId]);

  async function saveConfig() {
    if (config) await base44.entities.RevisionPrix.update(config.id, configForm);
    else await base44.entities.RevisionPrix.create({ ...configForm, marche_id: marcheId });
    setConfigDialogOpen(false);
    base44.entities.RevisionPrix.filter({ marche_id: marcheId }).then(r => setConfig(r[0] || null));
  }

  async function savePeriode() {
    const rev = (periodeForm.coef_revision - 1) * (periodeForm.montant_travaux || 0);
    const data = { ...periodeForm, montant_revision: rev, marche_id: marcheId };
    if (editPeriodeId) await base44.entities.PeriodeRevision.update(editPeriodeId, data);
    else await base44.entities.PeriodeRevision.create(data);
    setPeriodeDialogOpen(false);
    base44.entities.PeriodeRevision.filter({ marche_id: marcheId }).then(setPeriodes);
  }

  async function removePeriode(id) {
    await base44.entities.PeriodeRevision.delete(id);
    base44.entities.PeriodeRevision.filter({ marche_id: marcheId }).then(setPeriodes);
  }

  const totalTravaux = periodes.reduce((s, p) => s + (p.montant_travaux || 0), 0);
  const totalRevision = periodes.reduce((s, p) => s + (p.montant_revision || 0), 0);

  const columns = [
    { header: "Période", render: r => <span className="font-medium">{r.periode || "Sans période"}</span> },
    { header: "Coef.", key: "coefficient" },
    { header: "Début", key: "date_debut" },
    { header: "Fin", key: "date_fin" },
    { header: "Coef. révision", key: "coef_revision", cellClassName: "text-right" },
    { header: "Montant travaux", render: r => formatCurrency(r.montant_travaux), cellClassName: "text-right font-mono" },
    { header: "Révision", render: r => formatCurrency(r.montant_revision), cellClassName: "text-right font-mono" },
    { header: "Sous-Total", render: r => formatCurrency((r.montant_travaux || 0) + (r.montant_revision || 0)), cellClassName: "text-right font-mono font-medium" },
    { header: "", render: r => (
      <div className="flex gap-1">
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setPeriodeForm({...EMPTY_PERIODE, ...r}); setEditPeriodeId(r.id); setPeriodeDialogOpen(true); }}><Pencil className="w-3 h-3" /></Button>
        <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => removePeriode(r.id)}><Trash2 className="w-3 h-3" /></Button>
      </div>
    )}
  ];

  return (
    <div>
      <PageHeader title="Pièce 6 — Révisions de Prix" description="Calcul des révisions ou actualisations de prix">
        <div className="flex gap-2">
          {marcheId && (
            <>
              <Button variant="outline" onClick={() => { setConfigForm(config ? {...EMPTY_CONFIG, ...config} : EMPTY_CONFIG); setConfigDialogOpen(true); }}>
                <Settings className="w-4 h-4 mr-2" /> Configuration
              </Button>
              <Button onClick={() => { setPeriodeForm(EMPTY_PERIODE); setEditPeriodeId(null); setPeriodeDialogOpen(true); }} className="bg-amber-500 hover:bg-amber-600 text-white">
                <Plus className="w-4 h-4 mr-2" /> Période
              </Button>
            </>
          )}
        </div>
      </PageHeader>
      <div className="mb-6"><MarcheSelector value={marcheId} onChange={setMarcheId} /></div>

      {marcheId && config && (
        <div className="mb-6 bg-blue-50 border border-blue-200 rounded-xl p-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div><span className="text-blue-500 text-xs">Type</span><p className="font-medium">{config.type_revision}</p></div>
            <div><span className="text-blue-500 text-xs">Part fixe (a)</span><p className="font-medium">{config.part_fixe}</p></div>
            <div><span className="text-blue-500 text-xs">Index</span><p className="font-medium">{config.index_nom || "—"}</p></div>
            <div><span className="text-blue-500 text-xs">Date conditions éco.</span><p className="font-medium">{config.date_conditions_eco || "—"}</p></div>
          </div>
        </div>
      )}

      {marcheId && (
        <>
          <DataTable columns={columns} data={periodes} emptyMessage="Aucune période" />
          {periodes.length > 0 && (
            <div className="mt-4 bg-slate-800 rounded-xl p-5 text-white grid grid-cols-3 gap-4">
              <div><p className="text-xs text-slate-400">Total travaux</p><p className="text-lg font-bold">{formatCurrency(totalTravaux)}</p></div>
              <div><p className="text-xs text-slate-400">Total révision</p><p className="text-lg font-bold">{formatCurrency(totalRevision)}</p></div>
              <div><p className="text-xs text-slate-400">Total</p><p className="text-lg font-bold">{formatCurrency(totalTravaux + totalRevision)}</p></div>
            </div>
          )}
        </>
      )}

      <Dialog open={configDialogOpen} onOpenChange={setConfigDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Configuration Révision</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>Type</Label>
              <Select value={configForm.type_revision} onValueChange={v => setConfigForm({...configForm, type_revision: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Calcul des Révisions de Prix">Révisions de Prix</SelectItem>
                  <SelectItem value="Calcul de l'Actualisation des Prix">Actualisation des Prix</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Part fixe (a)</Label><Input type="number" step="0.01" value={configForm.part_fixe} onChange={e => setConfigForm({...configForm, part_fixe: parseFloat(e.target.value)||0})} /></div>
            <div><Label>Nom de l'Index</Label><Input value={configForm.index_nom} onChange={e => setConfigForm({...configForm, index_nom: e.target.value})} /></div>
            <div><Label>Quote-part</Label><Input type="number" step="0.01" value={configForm.index_quote_part} onChange={e => setConfigForm({...configForm, index_quote_part: parseFloat(e.target.value)||0})} /></div>
            <div><Label>Date conditions éco.</Label><Input type="date" value={configForm.date_conditions_eco} onChange={e => setConfigForm({...configForm, date_conditions_eco: e.target.value})} /></div>
            <div><Label>Lien vers les valeurs</Label><Input value={configForm.index_url} onChange={e => setConfigForm({...configForm, index_url: e.target.value})} /></div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={() => setConfigDialogOpen(false)}>Annuler</Button>
            <Button onClick={saveConfig} className="bg-amber-500 hover:bg-amber-600 text-white">Enregistrer</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={periodeDialogOpen} onOpenChange={setPeriodeDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editPeriodeId ? "Modifier la période" : "Ajouter une période"}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Période</Label><Input value={periodeForm.periode} onChange={e => setPeriodeForm({...periodeForm, periode: e.target.value})} /></div>
              <div><Label>Coef.</Label><Input value={periodeForm.coefficient} onChange={e => setPeriodeForm({...periodeForm, coefficient: e.target.value})} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Date début</Label><Input type="date" value={periodeForm.date_debut} onChange={e => setPeriodeForm({...periodeForm, date_debut: e.target.value})} /></div>
              <div><Label>Date fin</Label><Input type="date" value={periodeForm.date_fin} onChange={e => setPeriodeForm({...periodeForm, date_fin: e.target.value})} /></div>
            </div>
            <div><Label>Coef. de révision</Label><Input type="number" step="0.0001" value={periodeForm.coef_revision} onChange={e => setPeriodeForm({...periodeForm, coef_revision: parseFloat(e.target.value)||1})} /></div>
            <div><Label>Montant des travaux (€)</Label><Input type="number" step="0.01" value={periodeForm.montant_travaux} onChange={e => setPeriodeForm({...periodeForm, montant_travaux: parseFloat(e.target.value)||0})} /></div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={() => setPeriodeDialogOpen(false)}>Annuler</Button>
            <Button onClick={savePeriode} className="bg-amber-500 hover:bg-amber-600 text-white">Enregistrer</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}