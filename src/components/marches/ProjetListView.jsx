import { useState } from "react";
import { ChevronDown, ChevronRight, FolderOpen, Building2, Pencil, Trash2, FileText, Link2, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { formatCurrency } from "@/components/shared/FormatCurrency";

const statutColorProjet = {
  "En cours": "bg-blue-100 text-blue-700",
  "Terminé": "bg-green-100 text-green-700",
  "Suspendu": "bg-red-100 text-red-700",
  "En préparation": "bg-slate-100 text-slate-600",
};

const statutColorMarche = {
  "Clôturé": "bg-green-100 text-green-700",
  "En cours": "bg-blue-100 text-blue-700",
  "Notifié": "bg-amber-100 text-amber-700",
  "Accepté": "bg-purple-100 text-purple-700",
  "En préparation": "bg-slate-100 text-slate-600",
};

export default function ProjetListView({ projets, marches, masseInitiales, selectedMarcheId, onSelectMarche, onEditProjet, onDeleteProjet, onEditMarche, onDeleteMarche, onRattach, onNewMarche, onOpenProjet }) {
  const [expandedIds, setExpandedIds] = useState({});

  const toggle = (id) => setExpandedIds(prev => ({ ...prev, [id]: !prev[id] }));

  const getMarchesOfProjet = (projetId) => marches.filter(m => m.projet_id === projetId);
  const getMasseTotal = (projetId) => getMarchesOfProjet(projetId)
    .reduce((sum, m) => sum + (masseInitiales[m.id] || []).reduce((s, mi) => s + (mi.montant_ht || 0), 0), 0);
  const getMarcheTotal = (marcheId) => (masseInitiales[marcheId] || []).reduce((s, mi) => s + (mi.montant_ht || 0), 0);

  return (
    <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200">
            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 w-8"></th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500">Nom</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 hidden md:table-cell">Maître d'Ouvrage</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 hidden lg:table-cell">Statut</th>
            <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 hidden md:table-cell">Budget / Masse</th>
            <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500">Actions</th>
          </tr>
        </thead>
        <tbody>
          {projets.map(projet => {
            const marchesProjet = getMarchesOfProjet(projet.id);
            const isOpen = expandedIds[projet.id];
            const total = getMasseTotal(projet.id);

            return [
              // Ligne projet
              <tr
                key={projet.id}
                className="border-b border-slate-100 hover:bg-amber-50/40 cursor-pointer transition-colors"
                onClick={() => toggle(projet.id)}
              >
                <td className="px-4 py-3">
                  <div className="w-6 h-6 flex items-center justify-center rounded text-slate-400">
                    {isOpen
                      ? <ChevronDown className="w-4 h-4 text-amber-500" />
                      : <ChevronRight className="w-4 h-4" />
                    }
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-amber-100 flex items-center justify-center shrink-0">
                      <FolderOpen className="w-3.5 h-3.5 text-amber-600" />
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800">{projet.nom}</span>
                      <span className="ml-2 text-xs text-slate-400">({marchesProjet.length} marché{marchesProjet.length !== 1 ? "s" : ""})</span>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-500 hidden md:table-cell">{projet.maitre_ouvrage || "—"}</td>
                <td className="px-4 py-3 hidden lg:table-cell">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statutColorProjet[projet.statut] || "bg-slate-100 text-slate-600"}`}>
                    {projet.statut}
                  </span>
                </td>
                <td className="px-4 py-3 text-right font-semibold text-amber-700 hidden md:table-cell">
                  {total > 0 ? formatCurrency(total) : "—"}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1" onClick={e => e.stopPropagation()}>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-amber-600 hover:bg-amber-50" title="Voir les marchés"
                      onClick={() => onOpenProjet(projet)}>
                      <Building2 className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEditProjet(projet)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-red-400 hover:text-red-600" onClick={() => onDeleteProjet(projet.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>,

              // Lignes marchés (collapsibles)
              isOpen && (
                <tr key={`${projet.id}-marchés`}>
                  <td colSpan={6} className="p-0 bg-slate-50/60">
                    <table className="w-full text-sm border-b border-slate-200">
                      <tbody>
                        {marchesProjet.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-12 py-3 text-slate-400 text-xs italic">
                              Aucun marché rattaché.
                              <button className="ml-2 text-amber-600 hover:underline font-medium" onClick={() => onNewMarche(projet.id)}>
                                + Ajouter un marché
                              </button>
                            </td>
                          </tr>
                        ) : marchesProjet.map(marche => {
                          const masse = getMarcheTotal(marche.id);
                          const isSelected = selectedMarcheId === marche.id;
                          return (
                            <tr
                              key={marche.id}
                              className={`border-b border-slate-100 hover:bg-white transition-colors cursor-pointer ${isSelected ? "bg-amber-50" : ""}`}
                              onClick={() => onSelectMarche(isSelected ? "" : marche.id, isSelected ? null : marche)}
                            >
                              <td className="w-8 pl-12 pr-2 py-2.5">
                                <div className="w-5 h-5 rounded bg-slate-200 flex items-center justify-center shrink-0">
                                  <FileText className="w-3 h-3 text-slate-500" />
                                </div>
                              </td>
                              <td className="px-2 py-2.5">
                                <div className="flex items-center gap-2">
                                  {isSelected && <span className="text-xs bg-amber-500 text-white px-1.5 py-0.5 rounded-full">Actif</span>}
                                  <span className="text-slate-700 font-medium">{marche.objet_marche}</span>
                                </div>
                                <p className="text-xs text-slate-400 mt-0.5">{marche.titulaire}</p>
                              </td>
                              <td className="px-4 py-2.5 text-slate-500 hidden md:table-cell text-xs">{marche.maitre_ouvrage || "—"}</td>
                              <td className="px-4 py-2.5 hidden lg:table-cell">
                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statutColorMarche[marche.statut] || "bg-slate-100 text-slate-600"}`}>
                                  {marche.statut || "En préparation"}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-right text-slate-700 font-semibold text-xs hidden md:table-cell">
                                {masse > 0 ? formatCurrency(masse) : "—"}
                              </td>
                              <td className="px-4 py-2.5">
                                <div className="flex items-center justify-end gap-1" onClick={e => e.stopPropagation()}>
                                  <Link to={createPageUrl("RecapDG") + `?marcheId=${marche.id}`}>
                                    <Button variant="ghost" size="icon" className="h-7 w-7" title="Voir DG">
                                      <FileText className="w-3.5 h-3.5" />
                                    </Button>
                                  </Link>
                                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEditMarche(marche)}>
                                    <Pencil className="w-3.5 h-3.5" />
                                  </Button>
                                  <Button variant="ghost" size="icon" className="h-7 w-7 text-red-400 hover:text-red-600" onClick={() => onDeleteMarche(marche.id)}>
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        {marchesProjet.length > 0 && (
                          <tr>
                            <td colSpan={6} className="px-12 py-2">
                              <button className="text-xs text-amber-600 hover:underline font-medium flex items-center gap-1"
                                onClick={() => onNewMarche(projet.id)}>
                                <Plus className="w-3 h-3" /> Ajouter un marché
                              </button>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </td>
                </tr>
              )
            ];
          })}
        </tbody>
      </table>
    </div>
  );
}