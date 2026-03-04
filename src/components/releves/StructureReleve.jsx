import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, ChevronDown, Folder, FileText } from "lucide-react";
import { useState } from "react";
import { formatCurrency } from "@/components/shared/FormatCurrency";

export default function StructureReleve({ marcheId, selectedReleveId, onSelectReleve }) {
  const [expanded, setExpanded] = useState({ root: true });

  const { data: releves = [] } = useQuery({
    queryKey: ["releves", marcheId],
    queryFn: () => base44.entities.RelevesTravaux.filter({ marche_id: marcheId }),
    enabled: !!marcheId,
  });

  const { data: marches = [] } = useQuery({
    queryKey: ["marches"],
    queryFn: () => base44.entities.Marche.list(),
  });

  const marche = marches.find(m => m.id === marcheId);
  const total = releves.reduce((s, r) => s + (r.montant_travaux_moe || 0), 0);

  return (
    <div className="h-full flex flex-col text-xs">
      <div className="px-3 py-2 border-b bg-slate-50 flex items-center justify-between">
        <span className="font-semibold text-slate-600 uppercase tracking-wide text-xs">Structure du relevé</span>
        <span className="text-slate-400">{formatCurrency(total)}</span>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {/* Marché principal */}
        <div className="mb-1">
          <button
            className="w-full flex items-center gap-1.5 py-1 px-1 rounded hover:bg-slate-100 text-slate-700"
            onClick={() => setExpanded(e => ({ ...e, root: !e.root }))}
          >
            {expanded.root ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            <Folder className="w-3.5 h-3.5 text-amber-500" />
            <span className="font-medium truncate">{marche?.objet_marche || "Marché"}</span>
          </button>

          {expanded.root && (
            <div className="ml-5 space-y-0.5 mt-1">
              {releves.length === 0 ? (
                <div className="text-slate-400 pl-2">Aucun relevé</div>
              ) : releves.map(r => (
                <button
                  key={r.id}
                  onClick={() => onSelectReleve(r)}
                  className={`w-full flex items-center gap-1.5 py-1 px-2 rounded text-left hover:bg-amber-50 ${selectedReleveId === r.id ? "bg-amber-50 text-amber-700 font-medium" : "text-slate-600"}`}
                >
                  <FileText className="w-3 h-3 shrink-0 text-slate-400" />
                  <span className="truncate">{r.nature || r.numero}</span>
                  {r.montant_travaux_moe > 0 && (
                    <span className="ml-auto shrink-0 text-slate-400">{formatCurrency(r.montant_travaux_moe)}</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}