import { useState } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { ArrowLeft, Plus, FileText, Pencil, Trash2, CheckCircle2, FileSpreadsheet } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/components/shared/FormatCurrency";
import { useMarche } from "@/components/shared/MarcheContext";

const statutColor = {
  "Clôturé": "bg-green-100 text-green-700 border-green-300",
  "En cours": "bg-blue-100 text-blue-700 border-blue-300",
  "Notifié": "bg-amber-100 text-amber-700 border-amber-300",
  "Accepté": "bg-purple-100 text-purple-700 border-purple-300",
  "En préparation": "bg-slate-100 text-slate-600 border-slate-300",
};

export default function MarchesDuProjet({ projet, marches, masseInitiales, onBack, onNewMarche, onEditMarche, onDeleteMarche, onImportDGD }) {
  const { selectedMarcheId, selectMarche } = useMarche();

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Retour aux projets
        </Button>
        <div className="h-5 w-px bg-slate-200" />
        <div>
          <h2 className="font-semibold text-slate-800">{projet.nom}</h2>
          {projet.maitre_ouvrage && <p className="text-xs text-slate-500">{projet.maitre_ouvrage}</p>}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{marches.length} marché{marches.length > 1 ? "s" : ""} dans ce projet</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onImportDGD} className="border-amber-300 text-amber-700 hover:bg-amber-50">
            <FileSpreadsheet className="w-4 h-4 mr-1" /> Importer DGD
          </Button>
          <Button size="sm" onClick={onNewMarche} className="bg-amber-500 hover:bg-amber-600 text-white">
            <Plus className="w-4 h-4 mr-1" /> Nouveau Marché
          </Button>
        </div>
      </div>

      {marches.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-slate-400">
            <FileText className="w-10 h-10 mx-auto mb-3 text-slate-300" />
            <p>Aucun marché dans ce projet.</p>
            <Button size="sm" className="mt-4 bg-amber-500 hover:bg-amber-600 text-white" onClick={onNewMarche}>
              <Plus className="w-4 h-4 mr-1" /> Ajouter un marché
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {marches.map(marche => {
            const masseTotal = (masseInitiales[marche.id] || []).reduce((s, m) => s + (m.montant_ht || 0), 0);
            const isSelected = selectedMarcheId === marche.id;

            return (
              <Card
                key={marche.id}
                className={`transition-all cursor-pointer hover:shadow-lg ${isSelected ? "ring-2 ring-amber-500 shadow-lg shadow-amber-100" : ""}`}
                onClick={() => selectMarche(isSelected ? "" : marche.id, isSelected ? null : marche)}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-sm font-semibold line-clamp-2">{marche.objet_marche}</CardTitle>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {isSelected && (
                        <span className="flex items-center gap-1 text-xs bg-amber-500 text-white px-2 py-0.5 rounded-full font-medium">
                          <CheckCircle2 className="w-3 h-3" /> Actif
                        </span>
                      )}
                      <Badge className={`${statutColor[marche.statut] || statutColor["En préparation"]} border text-xs`}>
                        {marche.statut || "En préparation"}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{marche.titulaire}</p>
                </CardHeader>

                <CardContent className="space-y-2 pt-0">
                  {marche.cps_numero && (
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">CPS n°</span>
                      <span className="font-medium">{marche.cps_numero}</span>
                    </div>
                  )}
                  {masseTotal > 0 && (
                    <div className="flex justify-between text-xs border-t pt-2">
                      <span className="text-slate-400">Masse initiale</span>
                      <span className="font-semibold text-slate-800">{formatCurrency(masseTotal)}</span>
                    </div>
                  )}
                  {marche.date_notification && (
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Notification</span>
                      <span>{new Date(marche.date_notification).toLocaleDateString('fr-FR')}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-1 pt-2 border-t">
                    <Link to={createPageUrl("RecapDG") + `?marcheId=${marche.id}`} className="flex-1">
                      <Button variant="outline" size="sm" className="w-full text-xs h-7">
                        <FileText className="w-3 h-3 mr-1" /> DG
                      </Button>
                    </Link>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={e => { e.stopPropagation(); onEditMarche(marche); }}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-red-400 hover:text-red-600" onClick={e => { e.stopPropagation(); onDeleteMarche(marche.id); }}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}