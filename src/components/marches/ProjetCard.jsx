import { Building2, Calendar, DollarSign, ChevronRight, Pencil, Trash2, FolderOpen } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/components/shared/FormatCurrency";

const statutColor = {
  "En cours": "bg-blue-100 text-blue-700 border-blue-300",
  "Terminé": "bg-green-100 text-green-700 border-green-300",
  "Suspendu": "bg-red-100 text-red-700 border-red-300",
  "En préparation": "bg-slate-100 text-slate-600 border-slate-300",
};

export default function ProjetCard({ projet, marcheCount, totalBudget, onClick, onDoubleClick, onEdit, onDelete, selected }) {
  return (
    <Card
      className={`hover:shadow-xl transition-all cursor-pointer border-2 group ${selected ? "border-amber-500 shadow-lg shadow-amber-100 bg-amber-50/30" : "hover:border-amber-300"}`}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      title="Double-clic pour voir les marchés"
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
              <FolderOpen className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <CardTitle className="text-base line-clamp-2 group-hover:text-amber-700 transition-colors">
                {projet.nom}
              </CardTitle>
              {projet.maitre_ouvrage && (
                <p className="text-xs text-slate-500 mt-0.5">{projet.maitre_ouvrage}</p>
              )}
            </div>
          </div>
          <Badge className={`${statutColor[projet.statut] || statutColor["En préparation"]} border text-xs shrink-0`}>
            {projet.statut}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {projet.description && (
          <p className="text-sm text-slate-500 line-clamp-2">{projet.description}</p>
        )}

        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="flex items-center gap-2 bg-slate-50 rounded-lg px-3 py-2">
            <Building2 className="w-4 h-4 text-slate-400" />
            <div>
              <p className="text-xs text-slate-400">Marchés</p>
              <p className="font-semibold text-slate-700">{marcheCount}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-amber-50 rounded-lg px-3 py-2">
            <DollarSign className="w-4 h-4 text-amber-400" />
            <div>
              <p className="text-xs text-slate-400">Budget total</p>
              <p className="font-semibold text-amber-700 text-xs">{formatCurrency(totalBudget)}</p>
            </div>
          </div>
        </div>

        {(projet.date_debut || projet.date_fin_prevue) && (
          <div className="flex items-center gap-1 text-xs text-slate-500">
            <Calendar className="w-3 h-3" />
            {projet.date_debut && <span>{new Date(projet.date_debut).toLocaleDateString('fr-FR')}</span>}
            {projet.date_debut && projet.date_fin_prevue && <span>→</span>}
            {projet.date_fin_prevue && <span>{new Date(projet.date_fin_prevue).toLocaleDateString('fr-FR')}</span>}
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t">
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={e => { e.stopPropagation(); onEdit(); }}>
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-red-400 hover:text-red-600" onClick={e => { e.stopPropagation(); onDelete(); }}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
          <div className="flex items-center gap-1 text-xs text-amber-600 font-medium">
            {selected ? "Sélectionné — double-clic pour ouvrir" : "Double-clic pour ouvrir"} <ChevronRight className="w-3.5 h-3.5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}