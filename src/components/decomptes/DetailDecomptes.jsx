import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, ChevronDown, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency } from "@/components/shared/FormatCurrency";

const COLS = ["Source","Décompte","Relevé","Date","Article","Désignation","Période","DQE Marché","Référentiel","Nature Ouvrage","Qté C","Qté Relevée","Commentaire","R","Qté Cumulée","Total Qté","Qté Globale Restante","Unité","PU","CR","Maj.","PU Réf","Montant"];

const emptyLine = { source: "", date: "", article: "", designation: "", periode: "", dqe_marche: "", referentiel: "", nature_ouvrage: "", quantite_c: 0, quantite_releve: 0, commentaire: "", r: "", qte_cumulee: 0, total_qte: 0, qte_globale_restante: 0, unite: "", pu: 0, cr: "", maj: "", pu_ref: "", montant: 0 };

export default function DetailDecomptes({ marcheId, decomptes = [], releves = [] }) {
  const [sortSource, setSortSource] = useState("");
  const [sortDecompte, setSortDecompte] = useState("");
  const [sortReleve, setSortReleve] = useState("");
  const [newLine, setNewLine] = useState({ ...emptyLine });
  const [selectedDecompteId, setSelectedDecompteId] = useState("");
  const queryClient = useQueryClient();

  const { data: lignes = [] } = useQuery({
    queryKey: ["lignes_decompte", marcheId],
    queryFn: () => base44.entities.LigneDecompte.filter({ marche_id: marcheId }),
    enabled: !!marcheId,
  });

  const createLigne = useMutation({
    mutationFn: (d) => base44.entities.LigneDecompte.create(d),
    onSuccess: () => queryClient.invalidateQueries(["lignes_decompte", marcheId])
  });
  const deleteLigne = useMutation({
    mutationFn: (id) => base44.entities.LigneDecompte.delete(id),
    onSuccess: () => queryClient.invalidateQueries(["lignes_decompte", marcheId])
  });

  function addLine() {
    if (!selectedDecompteId) return;
    const dec = decomptes.find(d => d.id === selectedDecompteId);
    createLigne.mutate({
      ...newLine,
      decompte_id: selectedDecompteId,
      releve_id: dec?.releve_id || "",
      marche_id: marcheId,
      quantite_c: parseFloat(newLine.quantite_c) || 0,
      quantite_releve: parseFloat(newLine.quantite_releve) || 0,
      qte_cumulee: parseFloat(newLine.qte_cumulee) || 0,
      total_qte: parseFloat(newLine.total_qte) || 0,
      qte_globale_restante: parseFloat(newLine.qte_globale_restante) || 0,
      pu: parseFloat(newLine.pu) || 0,
      montant: parseFloat(newLine.montant) || 0,
    });
    setNewLine({ ...emptyLine });
  }

  // Group by source then decompte
  const grouped = lignes.reduce((acc, l) => {
    const src = l.source || "—";
    if (!acc[src]) acc[src] = {};
    const dec = decomptes.find(d => d.id === l.decompte_id);
    const decLabel = dec?.designation || l.decompte_id || "Sans décompte";
    if (!acc[src][decLabel]) acc[src][decLabel] = { decompte: dec, lignes: [] };
    acc[src][decLabel].lignes.push(l);
    return acc;
  }, {});

  const srcTotal = (src) => Object.values(grouped[src] || {}).flatMap(g => g.lignes).reduce((s, l) => s + (l.montant || 0), 0);

  return (
    <div className="flex flex-col h-full">
      {/* Filtres */}
      <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border-b border-slate-200 shrink-0 flex-wrap">
        <span className="text-xs font-semibold text-slate-600">Détail des décomptes</span>
        <div className="flex items-center gap-1 ml-2">
          <span className="text-[10px] text-slate-400">Source</span>
          <button className="flex items-center gap-0.5 text-[10px] border border-slate-300 rounded px-1.5 py-0.5 bg-white hover:bg-slate-100">
            ▲
          </button>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-slate-400">Décompte</span>
          <button className="flex items-center gap-0.5 text-[10px] border border-slate-300 rounded px-1.5 py-0.5 bg-white hover:bg-slate-100">
            ▲
          </button>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-slate-400">Relevé</span>
          <button className="flex items-center gap-0.5 text-[10px] border border-slate-300 rounded px-1.5 py-0.5 bg-white hover:bg-slate-100">
            ▲
          </button>
        </div>
        <button className="ml-2 p-1 rounded hover:bg-slate-200 text-slate-500" title="Chercher">🔍</button>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto text-xs">
        <table className="w-full border-collapse min-w-[1600px]">
          <thead className="sticky top-0 z-10 bg-slate-700 text-white">
            <tr>
              <th className="w-5 px-1 py-1.5 border-r border-slate-600"></th>
              {COLS.map(c => (
                <th key={c} className="px-2 py-1.5 text-left font-medium text-xs border-r border-slate-600 whitespace-nowrap">{c}</th>
              ))}
              <th className="px-2 py-1.5 w-10"></th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(grouped).map(([src, decMap]) => (
              <>
                {/* Source header */}
                <tr key={`src-${src}`} className="bg-slate-100 border-b border-slate-300">
                  <td colSpan={2} className="px-2 py-1 font-bold text-slate-700">▼ {src}</td>
                  <td colSpan={COLS.length - 1} className="px-2 py-1 text-right font-bold text-slate-700">{formatCurrency(srcTotal(src))}</td>
                  <td></td>
                </tr>
                {Object.entries(decMap).map(([decLabel, { decompte, lignes: dlignes }]) => (
                  <>
                    {/* Décompte header */}
                    <tr key={`dec-${decLabel}`} className="bg-amber-50/50 border-b border-amber-100">
                      <td className="px-1"></td>
                      <td colSpan={3} className="px-2 py-1 font-semibold text-amber-800 pl-4">▸ {decLabel}</td>
                      <td colSpan={COLS.length - 3} className="px-2 py-1 text-right text-amber-700 font-semibold">
                        {formatCurrency(dlignes.reduce((s, l) => s + (l.montant || 0), 0))}
                      </td>
                      <td></td>
                    </tr>
                    {/* Lignes détail */}
                    {dlignes.map((l, idx) => {
                      const releve = releves.find(r => r.id === l.releve_id);
                      return (
                        <tr key={l.id} className={`border-b border-slate-100 hover:bg-blue-50 ${idx % 2 === 0 ? "bg-white" : "bg-slate-50/30"}`}>
                          <td className="px-1 py-1 border-r border-slate-100"></td>
                          <td className="px-2 py-1 border-r border-slate-100">{l.source}</td>
                          <td className="px-2 py-1 border-r border-slate-100 text-slate-500 truncate max-w-[80px]">{decompte?.designation || "—"}</td>
                          <td className="px-2 py-1 border-r border-slate-100 text-slate-500 truncate max-w-[80px]">{releve?.nature || releve?.numero || "—"}</td>
                          <td className="px-2 py-1 border-r border-slate-100">{l.date}</td>
                          <td className="px-2 py-1 border-r border-slate-100">{l.article}</td>
                          <td className="px-2 py-1 border-r border-slate-100 max-w-[120px] truncate">{l.designation}</td>
                          <td className="px-2 py-1 border-r border-slate-100">{l.periode}</td>
                          <td className="px-2 py-1 border-r border-slate-100">{l.dqe_marche}</td>
                          <td className="px-2 py-1 border-r border-slate-100">{l.referentiel}</td>
                          <td className="px-2 py-1 border-r border-slate-100">{l.nature_ouvrage}</td>
                          <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{l.quantite_c}</td>
                          <td className="px-2 py-1 border-r border-slate-100 text-right font-mono text-red-600 bg-red-50/30">{l.quantite_releve}</td>
                          <td className="px-2 py-1 border-r border-slate-100 text-slate-400 italic truncate max-w-[80px]">{l.commentaire}</td>
                          <td className="px-2 py-1 border-r border-slate-100">{l.r}</td>
                          <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{l.qte_cumulee}</td>
                          <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{l.total_qte}</td>
                          <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{l.qte_globale_restante}</td>
                          <td className="px-2 py-1 border-r border-slate-100">{l.unite}</td>
                          <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{l.pu?.toFixed(2)}</td>
                          <td className="px-2 py-1 border-r border-slate-100">{l.cr}</td>
                          <td className="px-2 py-1 border-r border-slate-100">{l.maj}</td>
                          <td className="px-2 py-1 border-r border-slate-100">{l.pu_ref}</td>
                          <td className="px-2 py-1 border-r border-slate-100 text-right font-mono font-semibold text-red-700">{formatCurrency(l.montant)}</td>
                          <td className="px-1 py-1">
                            <button onClick={() => { if(confirm("Supprimer ?")) deleteLigne.mutate(l.id); }}>
                              <Trash2 className="w-3 h-3 text-red-400 hover:text-red-600" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </>
                ))}
              </>
            ))}

            {lignes.length === 0 && (
              <tr><td colSpan={COLS.length + 2} className="px-4 py-6 text-center text-slate-400">Aucune ligne de décompte.</td></tr>
            )}

            {/* Ligne d'ajout */}
            <tr className="border-t-2 border-amber-200 bg-amber-50/30">
              <td className="px-1 py-1 border-r border-slate-100"></td>
              <td className="px-1 py-1 border-r border-slate-100">
                <Select value={selectedDecompteId} onValueChange={setSelectedDecompteId}>
                  <SelectTrigger className="h-6 text-xs w-28"><SelectValue placeholder="Décompte" /></SelectTrigger>
                  <SelectContent>
                    {decomptes.map(d => <SelectItem key={d.id} value={d.id}>{d.designation}</SelectItem>)}
                  </SelectContent>
                </Select>
              </td>
              <td className="px-1 py-1 border-r border-slate-100" colSpan={2}>
                <Input value={newLine.source} onChange={(e) => setNewLine({ ...newLine, source: e.target.value })} className="h-6 text-xs w-20" placeholder="Source" />
              </td>
              <td className="px-1 py-1 border-r border-slate-100">
                <Input type="date" value={newLine.date} onChange={(e) => setNewLine({ ...newLine, date: e.target.value })} className="h-6 text-xs w-24" />
              </td>
              <td className="px-1 py-1 border-r border-slate-100">
                <Input value={newLine.article} onChange={(e) => setNewLine({ ...newLine, article: e.target.value })} className="h-6 text-xs w-16" placeholder="Article" />
              </td>
              <td className="px-1 py-1 border-r border-slate-100">
                <Input value={newLine.designation} onChange={(e) => setNewLine({ ...newLine, designation: e.target.value })} className="h-6 text-xs w-32" placeholder="Désignation" />
              </td>
              <td className="px-1 py-1 border-r border-slate-100">
                <Input value={newLine.nature_ouvrage} onChange={(e) => setNewLine({ ...newLine, nature_ouvrage: e.target.value })} className="h-6 text-xs w-20" placeholder="Nature" />
              </td>
              <td className="px-1 py-1 border-r border-slate-100">
                <Input type="number" value={newLine.quantite_releve} onChange={(e) => setNewLine({ ...newLine, quantite_releve: e.target.value })} className="h-6 text-xs w-16 text-right" placeholder="Qté" />
              </td>
              <td className="px-1 py-1 border-r border-slate-100">
                <Input value={newLine.unite} onChange={(e) => setNewLine({ ...newLine, unite: e.target.value })} className="h-6 text-xs w-12" placeholder="u" />
              </td>
              <td className="px-1 py-1 border-r border-slate-100">
                <Input type="number" step="0.01" value={newLine.pu} onChange={(e) => setNewLine({ ...newLine, pu: e.target.value })} className="h-6 text-xs w-16 text-right" placeholder="PU" />
              </td>
              <td className="px-1 py-1 border-r border-slate-100">
                <Input type="number" step="0.01" value={newLine.montant} onChange={(e) => setNewLine({ ...newLine, montant: e.target.value })} className="h-6 text-xs w-20 text-right" placeholder="Montant" />
              </td>
              <td colSpan={COLS.length - 12} className="px-1 py-1 border-r border-slate-100"></td>
              <td className="px-1 py-1">
                <Button size="sm" className="h-6 text-xs bg-amber-500 hover:bg-amber-600 text-white px-2" onClick={addLine} disabled={!selectedDecompteId}>
                  <Plus className="w-3 h-3" />
                </Button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}