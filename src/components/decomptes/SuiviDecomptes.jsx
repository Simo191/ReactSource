import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { ChevronDown, ChevronRight, Building2, FileText, AlertCircle, Euro } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/components/shared/FormatCurrency";

const statusColors = {
  "Projet":    "bg-slate-100 text-slate-600 border-slate-200",
  "Validé":    "bg-green-100 text-green-700 border-green-200",
  "Transmis":  "bg-blue-100 text-blue-700 border-blue-200",
  "Refusé":    "bg-red-100 text-red-700 border-red-200",
  "Brouillon": "bg-slate-100 text-slate-500 border-slate-200",
};

function fmt(v) {
  if (v === null || v === undefined || v === "") return "";
  const n = typeof v === "number" ? v : parseFloat(v);
  if (isNaN(n)) return v;
  return n.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 3 });
}

// Colonnes exactes du fichier Excel
const COLS = [
  { key: "article",             label: "Article",              w: "w-24",  align: "text-left" },
  { key: "designation",         label: "Désignation",          w: "w-72",  align: "text-left", wrap: true },
  { key: "periode",             label: "Période",              w: "w-20",  align: "text-left" },
  { key: "dqe_marche",         label: "DQE Marché",           w: "w-40",  align: "text-left" },
  { key: "referentiel",         label: "Référentiel",          w: "w-20",  align: "text-left" },
  { key: "nature_ouvrage",      label: "Nature d'Ouvrage",     w: "w-32",  align: "text-left" },
  { key: "quantite_c",          label: "Qté C MOE",            w: "w-20",  align: "text-right", num: true },
  { key: "quantite_releve",     label: "Qté Relevée Ent.",     w: "w-20",  align: "text-right", num: true },
  { key: "commentaire",         label: "Commentaire",          w: "w-28",  align: "text-left" },
  { key: "r",                   label: "Qté Retenue",          w: "w-20",  align: "text-right", num: true },
  { key: "qte_cumulee",         label: "Qté Cumulée",          w: "w-20",  align: "text-right", num: true },
  { key: "total_qte",           label: "Total Qté Est.",       w: "w-20",  align: "text-right", num: true },
  { key: "qte_globale_restante",label: "Qté Glob. Rest.",      w: "w-20",  align: "text-right", num: true },
  { key: "unite",               label: "Unité",                w: "w-14",  align: "text-center" },
  { key: "pu",                  label: "PU",                   w: "w-20",  align: "text-right", num: true },
  { key: "cr",                  label: "CR",                   w: "w-12",  align: "text-center" },
  { key: "maj",                 label: "Maj.",                 w: "w-12",  align: "text-center" },
  { key: "pu_ref",              label: "PU Réf",               w: "w-16",  align: "text-right" },
  { key: "montant",             label: "Montant (€)",          w: "w-28",  align: "text-right", num: true, currency: true, bold: true },
];

function LignesTable({ lignes }) {
  const total = lignes.reduce((s, l) => s + (l.montant || 0), 0);
  return (
    <div className="overflow-x-auto border border-slate-200 rounded-b-lg">
      <table className="text-xs min-w-full">
        <thead>
          <tr className="bg-slate-700 text-white">
            {COLS.map(c => (
              <th key={c.key} className={`px-2 py-1.5 font-medium whitespace-nowrap ${c.align} ${c.w}`}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lignes.map((l, i) => (
            <tr key={l.id || i} className={i % 2 === 0 ? "bg-white hover:bg-blue-50" : "bg-slate-50 hover:bg-blue-50"}>
              {COLS.map(c => {
                const val = l[c.key];
                let display;
                if (c.currency && val) display = formatCurrency(val);
                else if (c.num) display = fmt(val);
                else display = val ?? "";
                return (
                  <td
                    key={c.key}
                    className={`px-2 py-1 border-b border-slate-100 ${c.align} ${c.bold ? "font-semibold text-slate-800" : "text-slate-600"} ${c.wrap ? "max-w-xs" : "whitespace-nowrap"}`}
                    title={c.wrap ? String(val || "") : undefined}
                  >
                    {c.wrap ? <span className="line-clamp-2">{display}</span> : display}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-amber-50 border-t-2 border-amber-300">
            <td colSpan={COLS.length - 1} className="px-2 py-1.5 text-right text-xs font-bold text-amber-800">
              Total
            </td>
            <td className="px-2 py-1.5 text-right text-xs font-bold text-amber-900">
              {formatCurrency(total)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function ReleveBlock({ releve, lignes }) {
  const [open, setOpen] = useState(false);
  const montantLignes = lignes.reduce((s, l) => s + (l.montant || 0), 0);
  const montant = montantLignes || releve.montant_travaux_moe || releve.montant_travaux_entreprise || 0;

  return (
    <div className="mb-1">
      {/* Relevé header — niveau 3 */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-200 hover:bg-amber-100 transition text-left"
      >
        <span className="text-amber-600 shrink-0">
          {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </span>
        <FileText className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span className="text-sm font-medium text-amber-900 flex-1">
          {releve.numero || releve.nature || "—"}
        </span>
        <span className="text-xs text-slate-500 mr-4">{lignes.length} ligne(s)</span>
        <Badge className={`text-[10px] px-1.5 py-0 border ${statusColors[releve.statut] || statusColors["Brouillon"]}`}>
          {releve.statut || "Brouillon"}
        </Badge>
        <span className="text-sm font-bold text-amber-800 w-32 text-right">
          {montant > 0 ? formatCurrency(montant) : "—"}
        </span>
      </button>

      {open && (
        lignes.length === 0
          ? <p className="text-xs text-slate-400 py-3 text-center border border-t-0 border-slate-200 rounded-b-lg">Aucune ligne de détail</p>
          : <LignesTable lignes={lignes} />
      )}
    </div>
  );
}

function SourceBlock({ source, releves, lignesParReleve }) {
  const [open, setOpen] = useState(true);

  const montantTotal = releves.reduce((s, r) => {
    const ls = lignesParReleve[r.id] || [];
    const mL = ls.reduce((ss, l) => ss + (l.montant || 0), 0);
    return s + (mL || r.montant_travaux_moe || r.montant_travaux_entreprise || 0);
  }, 0);

  return (
    <div className="mb-2">
      {/* Source header — niveau 2 */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-3 py-2.5 bg-blue-700 text-white hover:bg-blue-800 transition text-left"
      >
        <span className="text-blue-200 shrink-0">
          {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </span>
        <Building2 className="w-4 h-4 text-blue-200 shrink-0" />
        <span className="font-semibold text-base flex-1">{source}</span>
        <span className="text-xs text-blue-200 mr-4">{releves.length} relevé(s)</span>
        <span className="text-sm font-bold text-white w-32 text-right">
          {montantTotal > 0 ? formatCurrency(montantTotal) : "—"}
        </span>
      </button>

      {open && (
        <div className="border-l-4 border-blue-300 ml-2 pl-0">
          {releves.map(rel => (
            <ReleveBlock
              key={rel.id}
              releve={rel}
              lignes={lignesParReleve[rel.id] || []}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function DecompteCard({ decompte, releves, lignes }) {
  const [open, setOpen] = useState(true);

  // Grouper les relevés par source (source_rp du relevé)
  const sourceMap = {};
  releves.forEach(rel => {
    const src = rel.source_rp || "Sans source";
    if (!sourceMap[src]) sourceMap[src] = [];
    sourceMap[src].push(rel);
  });

  // Grouper les lignes par releve_id
  const lignesParReleve = {};
  lignes.forEach(l => {
    if (!lignesParReleve[l.releve_id]) lignesParReleve[l.releve_id] = [];
    lignesParReleve[l.releve_id].push(l);
  });

  const montantLignes = lignes.reduce((s, l) => s + (l.montant || 0), 0);
  const montantAffiche = montantLignes > 0 ? montantLignes : (decompte.montant_ht_decompte_retenu || decompte.montant_releve || 0);
  const sources = Object.keys(sourceMap);

  return (
    <div className="bg-white rounded-xl shadow-sm mb-5 overflow-hidden border border-slate-200">
      {/* Décompte header — niveau 1 */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-4 py-3 bg-slate-900 text-white hover:bg-slate-800 transition text-left"
      >
        <span className="text-slate-400 shrink-0">
          {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </span>
        <span className="font-bold text-base flex-1">{decompte.designation}</span>

        {/* Période */}
        {(decompte.du || decompte.au) && (
          <span className="text-slate-300 text-xs">
            {decompte.du && new Date(decompte.du).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
            {decompte.du && decompte.au && " → "}
            {decompte.au && new Date(decompte.au).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
          </span>
        )}

        <Badge className={`text-xs border ${statusColors[decompte.statut] || statusColors["Projet"]}`}>
          {decompte.statut || "Projet"}
        </Badge>

        <div className="flex items-center gap-1 text-amber-300 font-bold text-sm ml-3 w-36 justify-end">
          <Euro className="w-3.5 h-3.5" />
          {formatCurrency(montantAffiche)}
        </div>
      </button>

      {/* Sous-totaux rapides */}
      {open && (
        <div className="flex items-center gap-8 px-4 py-1.5 bg-slate-800 text-xs text-slate-400 border-b border-slate-700">
          <span>{sources.length} source(s)</span>
          <span>{releves.length} relevé(s)</span>
          <span>{lignes.length} article(s)</span>
        </div>
      )}

      {/* Corps */}
      {open && (
        <div className="p-0">
          {sources.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">Aucun relevé associé à ce décompte</p>
          ) : (
            sources.map(src => (
              <SourceBlock
                key={src}
                source={src}
                releves={sourceMap[src]}
                lignesParReleve={lignesParReleve}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default function SuiviDecomptes({ marcheId }) {
  const { data: decomptes = [], isLoading: loadingD } = useQuery({
    queryKey: ["decomptes", marcheId],
    queryFn: () => base44.entities.DecompteTravaux.filter({ marche_id: marcheId }),
    enabled: !!marcheId,
  });

  const { data: releves = [], isLoading: loadingR } = useQuery({
    queryKey: ["releves", marcheId],
    queryFn: () => base44.entities.RelevesTravaux.filter({ marche_id: marcheId }),
    enabled: !!marcheId,
  });

  const { data: lignes = [], isLoading: loadingL } = useQuery({
    queryKey: ["lignes_decompte", marcheId],
    queryFn: () => base44.entities.LigneDecompte.filter({ marche_id: marcheId }),
    enabled: !!marcheId,
  });

  if (loadingD || loadingR || loadingL) {
    return (
      <div className="flex items-center justify-center h-48 text-slate-400 text-sm">
        Chargement des décomptes…
      </div>
    );
  }

  if (decomptes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 gap-3">
        <AlertCircle className="w-10 h-10 text-slate-300" />
        <p className="text-slate-400 text-sm">Aucun décompte. Importez un fichier Excel pour commencer.</p>
      </div>
    );
  }

  return (
    <div className="p-4 overflow-y-auto h-full">
      {decomptes.map(dec => {
        const lignesDec = lignes.filter(l => l.decompte_id === dec.id);
        const releveIds = [...new Set(lignesDec.map(l => l.releve_id).filter(Boolean))];
        const relevesDec = releves.filter(r => r.id === dec.releve_id || releveIds.includes(r.id));

        return (
          <DecompteCard
            key={dec.id}
            decompte={dec}
            releves={relevesDec}
            lignes={lignesDec}
          />
        );
      })}
    </div>
  );
}