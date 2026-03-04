import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const TYPES = ["COMMANDE", "SP", "FO", "TITRE"];

const typeStyle = (t) =>
  t === "COMMANDE" ? "bg-blue-100 text-blue-700 font-bold" :
  t === "TITRE" ? "bg-slate-200 text-slate-700 font-semibold italic" :
  t === "FO" ? "bg-green-50 text-green-700" :
  "text-slate-700";

export default function SyntheseMetres({ releve, marcheId }) {
  const [search, setSearch] = useState("");
  const [newLine, setNewLine] = useState({ type_ligne: "SP", designation: "", unite: "", quantite_releve_moe: 0, quantite_releve_entreprise: 0, commentaire_moe: "", quantite_retenue: 0 });
  const queryClient = useQueryClient();

  const { data: lignes = [] } = useQuery({
    queryKey: ["lignes_releve", releve?.id],
    queryFn: () => base44.entities.LigneReleve.filter({ releve_id: releve.id }),
    enabled: !!releve?.id,
  });

  const createLigne = useMutation({
    mutationFn: (d) => base44.entities.LigneReleve.create(d),
    onSuccess: () => queryClient.invalidateQueries(["lignes_releve", releve.id])
  });
  const updateLigne = useMutation({
    mutationFn: ({ id, d }) => base44.entities.LigneReleve.update(id, d),
    onSuccess: () => queryClient.invalidateQueries(["lignes_releve", releve.id])
  });
  const deleteLigne = useMutation({
    mutationFn: (id) => base44.entities.LigneReleve.delete(id),
    onSuccess: () => queryClient.invalidateQueries(["lignes_releve", releve.id])
  });

  function addLine() {
    if (!newLine.designation && newLine.type_ligne !== "COMMANDE") return;
    createLigne.mutate({
      ...newLine,
      releve_id: releve.id,
      marche_id: marcheId,
      quantite_releve_moe: parseFloat(newLine.quantite_releve_moe) || 0,
      quantite_releve_entreprise: parseFloat(newLine.quantite_releve_entreprise) || 0,
      quantite_retenue: parseFloat(newLine.quantite_retenue) || 0,
    });
    setNewLine({ type_ligne: "SP", designation: "", unite: "", quantite_releve_moe: 0, quantite_releve_entreprise: 0, commentaire_moe: "", quantite_retenue: 0 });
  }

  const filtered = lignes.filter(l =>
    !search || l.designation?.toLowerCase().includes(search.toLowerCase()) || l.num_article?.includes(search)
  );

  if (!releve) {
    return (
      <div className="flex items-center justify-center h-full text-slate-400 text-sm">
        Sélectionnez un relevé dans la liste pour afficher sa synthèse des métrés
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-3 py-2 border-b bg-slate-50 shrink-0">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Chercher..."
            className="h-7 pl-7 text-xs"
          />
        </div>
        <span className="text-xs text-slate-500 ml-auto">Saisie par plan de classement :</span>
        <Select defaultValue="synthese">
          <SelectTrigger className="h-7 text-xs w-56"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="synthese">Synthèse du lot par référentiel</SelectItem>
            <SelectItem value="detail">Détail des articles</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table métrés */}
      <div className="flex-1 overflow-auto text-xs">
        <table className="w-full border-collapse min-w-[900px]">
          <thead className="sticky top-0 bg-slate-700 text-white z-10">
            <tr>
              {["N° Article", "Type", "Désignation", "N° Travaux", "Unité", "CS",
                "Qté MOE", "Qté Entreprise", "Commentaire MOE",
                "Qté Retenue", "Qté Cumulée", "Totale Estimée", "Clé Globale", ""].map((h) => (
                <th key={h} className="px-2 py-1.5 text-left font-medium text-xs border-r border-slate-600 whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((l, idx) => (
              <tr key={l.id} className={`border-b border-slate-100 hover:bg-amber-50 ${l.type_ligne === "COMMANDE" ? "bg-blue-50" : l.type_ligne === "TITRE" ? "bg-slate-100" : idx % 2 === 0 ? "" : "bg-slate-50/50"}`}>
                <td className="px-2 py-1 border-r border-slate-100 font-mono">{l.num_article}</td>
                <td className="px-2 py-1 border-r border-slate-100">
                  <span className={`px-1 py-0.5 rounded text-xs ${typeStyle(l.type_ligne)}`}>{l.type_ligne}</span>
                </td>
                <td className="px-2 py-1 border-r border-slate-100 max-w-[200px] truncate">{l.designation}</td>
                <td className="px-2 py-1 border-r border-slate-100">{l.numero_travaux}</td>
                <td className="px-2 py-1 border-r border-slate-100">{l.unite}</td>
                <td className="px-2 py-1 border-r border-slate-100">{l.cs}</td>
                <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{l.quantite_releve_moe ?? ""}</td>
                <td className="px-2 py-1 border-r border-slate-100 text-right font-mono bg-red-50">{l.quantite_releve_entreprise ?? ""}</td>
                <td className="px-2 py-1 border-r border-slate-100 text-slate-500 italic truncate max-w-[120px]">{l.commentaire_moe}</td>
                <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{l.quantite_retenue ?? ""}</td>
                <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{l.quantite_cumulee ?? ""}</td>
                <td className="px-2 py-1 border-r border-slate-100 text-right font-mono">{l.totale_estimee ?? ""}</td>
                <td className="px-2 py-1 border-r border-slate-100">{l.cle_globale}</td>
                <td className="px-2 py-1">
                  <button onClick={() => { if (confirm("Supprimer cette ligne ?")) deleteLigne.mutate(l.id); }}>
                    <Trash2 className="w-3 h-3 text-red-400 hover:text-red-600" />
                  </button>
                </td>
              </tr>
            ))}
            {/* Ligne d'ajout */}
            <tr className="border-t-2 border-amber-200 bg-amber-50/30">
              <td className="px-1 py-1 border-r border-slate-100">
                <Input value={newLine.num_article || ""} onChange={(e) => setNewLine({ ...newLine, num_article: e.target.value })} className="h-6 text-xs w-16" placeholder="N°" />
              </td>
              <td className="px-1 py-1 border-r border-slate-100">
                <Select value={newLine.type_ligne} onValueChange={(v) => setNewLine({ ...newLine, type_ligne: v })}>
                  <SelectTrigger className="h-6 text-xs w-24"><SelectValue /></SelectTrigger>
                  <SelectContent>{TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </td>
              <td className="px-1 py-1 border-r border-slate-100">
                <Input value={newLine.designation} onChange={(e) => setNewLine({ ...newLine, designation: e.target.value })} className="h-6 text-xs w-40" placeholder="Désignation" />
              </td>
              <td className="px-1 py-1 border-r border-slate-100">
                <Input value={newLine.numero_travaux || ""} onChange={(e) => setNewLine({ ...newLine, numero_travaux: e.target.value })} className="h-6 text-xs w-20" />
              </td>
              <td className="px-1 py-1 border-r border-slate-100">
                <Input value={newLine.unite} onChange={(e) => setNewLine({ ...newLine, unite: e.target.value })} className="h-6 text-xs w-12" placeholder="u" />
              </td>
              <td className="px-1 py-1 border-r border-slate-100">
                <Input value={newLine.cs || ""} onChange={(e) => setNewLine({ ...newLine, cs: e.target.value })} className="h-6 text-xs w-10" />
              </td>
              <td className="px-1 py-1 border-r border-slate-100">
                <Input type="number" value={newLine.quantite_releve_moe} onChange={(e) => setNewLine({ ...newLine, quantite_releve_moe: e.target.value })} className="h-6 text-xs w-16 text-right" />
              </td>
              <td className="px-1 py-1 border-r border-slate-100 bg-red-50/30">
                <Input type="number" value={newLine.quantite_releve_entreprise} onChange={(e) => setNewLine({ ...newLine, quantite_releve_entreprise: e.target.value })} className="h-6 text-xs w-16 text-right" />
              </td>
              <td className="px-1 py-1 border-r border-slate-100">
                <Input value={newLine.commentaire_moe} onChange={(e) => setNewLine({ ...newLine, commentaire_moe: e.target.value })} className="h-6 text-xs w-24" placeholder="Commentaire" />
              </td>
              <td className="px-1 py-1 border-r border-slate-100">
                <Input type="number" value={newLine.quantite_retenue} onChange={(e) => setNewLine({ ...newLine, quantite_retenue: e.target.value })} className="h-6 text-xs w-16 text-right" />
              </td>
              <td colSpan={3} className="px-1 py-1 border-r border-slate-100"></td>
              <td className="px-1 py-1">
                <Button size="sm" className="h-6 text-xs bg-amber-500 hover:bg-amber-600 text-white px-2" onClick={addLine}>
                  <Plus className="w-3 h-3" />
                </Button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Calcul du relevé MOE / Entreprise */}
      <div className="grid grid-cols-2 gap-3 px-3 py-3 border-t bg-slate-50 shrink-0">
        <div className="border rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-3 py-1.5 bg-slate-200 text-xs font-semibold text-slate-700">
            <span>Calcul du relevé MOE</span>
            <div className="flex gap-1">
              <button className="text-xs px-1.5 py-0.5 bg-white rounded border hover:bg-slate-50">Ajouter une ligne de détail</button>
              <button className="text-xs px-1.5 py-0.5 bg-white rounded border hover:bg-slate-50">Supprimer</button>
            </div>
          </div>
          <table className="w-full text-xs">
            <thead><tr className="bg-slate-100"><th className="px-2 py-1 text-left">Quantité</th><th className="px-2 py-1 text-left">Commentaire</th></tr></thead>
            <tbody>
              <tr><td className="px-2 py-1 border-t text-slate-400 italic" colSpan={2}>— aucune ligne —</td></tr>
            </tbody>
          </table>
        </div>
        <div className="border rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-3 py-1.5 bg-slate-200 text-xs font-semibold text-slate-700">
            <span>Calcul du relevé Entreprise</span>
            <div className="flex gap-1">
              <button className="text-xs px-1.5 py-0.5 bg-white rounded border hover:bg-slate-50">Ajouter une ligne de détail</button>
              <button className="text-xs px-1.5 py-0.5 bg-white rounded border hover:bg-slate-50">Supprimer</button>
            </div>
          </div>
          <table className="w-full text-xs">
            <thead><tr className="bg-slate-100"><th className="px-2 py-1 text-left">Quantité</th><th className="px-2 py-1 text-left">Commentaire</th></tr></thead>
            <tbody>
              <tr><td className="px-2 py-1 border-t text-slate-400 italic" colSpan={2}>— aucune ligne —</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}