import { useState } from "react";
import { Settings, X, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const DEFAULT_WIDGETS = {
  marches_en_cours: true,
  masse_initiale: true,
  prix_p0: true,
  prix_p2: true,
  dgd_p3: true,
  penalites: true,
  performance: true,
  acomptes: true,
  reserves: true,
  prochains_decomptes: true,
  depenses_par_marche: true,
  repartition_statuts: true,
};

const WIDGET_LABELS = {
  marches_en_cours: "Marchés en cours",
  masse_initiale: "Masse Initiale",
  prix_p0: "Montant Estimé P0",
  prix_p2: "Montant Marchés P2",
  dgd_p3: "DGD (P3)",
  penalites: "Pénalités",
  performance: "Performance achat",
  acomptes: "Acomptes versés",
  reserves: "Réserves",
  prochains_decomptes: "Prochains Décomptes",
  depenses_par_marche: "Dépenses par Marché",
  repartition_statuts: "Répartition par Statut",
};

export function useWidgetConfig() {
  const stored = localStorage.getItem("dashboard_widgets");
  const initial = stored ? { ...DEFAULT_WIDGETS, ...JSON.parse(stored) } : DEFAULT_WIDGETS;
  const [widgets, setWidgets] = useState(initial);

  const toggle = (key) => {
    const next = { ...widgets, [key]: !widgets[key] };
    setWidgets(next);
    localStorage.setItem("dashboard_widgets", JSON.stringify(next));
  };

  return { widgets, toggle };
}

export default function WidgetConfig({ widgets, onToggle }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="gap-1.5">
        <Settings className="w-4 h-4" /> Personnaliser
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Personnaliser le tableau de bord</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 mt-2">
            {Object.entries(WIDGET_LABELS).map(([key, label]) => (
              <button
                key={key}
                onClick={() => onToggle(key)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-sm transition-all
                  ${widgets[key] ? "bg-amber-50 border-amber-300 text-amber-800" : "bg-slate-50 border-slate-200 text-slate-500"}`}
              >
                <span>{label}</span>
                {widgets[key]
                  ? <Check className="w-4 h-4 text-amber-600" />
                  : <X className="w-4 h-4 text-slate-400" />
                }
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}