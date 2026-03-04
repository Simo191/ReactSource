import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus, Trash2, Search, Save, RefreshCw, ChevronDown, ChevronRight,
  ArrowRight, CheckCircle2, FileText
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

const COTRAITANTS = ["Mandataire", "Co-traitant 1", "Co-traitant 2", "Co-traitant 3"];

const fmtN = (v) => {
  if (v === null || v === undefined || v === "") return "";
  const n = parseFloat(v);
  if (isNaN(n) || n === 0) return "";
  return n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const numVal = (v) => parseFloat(v) || 0;

function CellInput({ value, onChange, className = "" }) {
  const [local, setLocal] = useState(value ?? "");
  useEffect(() => setLocal(value ?? ""), [value]);
  return (
    <input
      type="number"
      value={local}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={() => onChange(parseFloat(local) || 0)}
      className={`w-full bg-transparent border-0 text-right text-xs focus:outline-none focus:bg-amber-50 px-1 ${className}`}
    />
  );
}

function TextInput({ value, onChange, placeholder = "", className = "" }) {
  const [local, setLocal] = useState(value ?? "");
  useEffect(() => setLocal(value ?? ""), [value]);
  return (
    <input
      type="text"
      value={local}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={() => onChange(local)}
      placeholder={placeholder}
      className={`w-full bg-transparent border-0 text-xs focus:outline-none focus:bg-amber-50 px-1 ${className}`}
    />
  );
}

export default function TableauLEA({ releve, marcheId, cotraitants = [] }) {
  const [search, setSearch] = useState("");
  const [situationActive, setSituationActive] = useState(null);
  const [syncStatus, setSyncStatus] = useState(null); // 'syncing' | 'done' | null
  const queryClient = useQueryClient();

  const allCotraitants = cotraitants.length > 0
    ? cotraitants.map(c => c.nom)
    : COTRAITANTS;

  const { data: lignes = [] } = useQuery({
    queryKey: ["lignes_releve", releve?.id],
    queryFn: () => base44.entities.LigneReleve.filter({ releve_id: releve.id }),
    enabled: !!releve?.id,
  });

  const updateLigne = useMutation({
    mutationFn: ({ id, d }) => base44.entities.LigneReleve.update(id, d),
    onSuccess: () => queryClient.invalidateQueries(["lignes_releve", releve.id])
  });

  const createLigne = useMutation({
    mutationFn: (d) => base44.entities.LigneReleve.create(d),
    onSuccess: () => queryClient.invalidateQueries(["lignes_releve", releve.id])
  });

  const deleteLigne = useMutation({
    mutationFn: (id) => base44.entities.LigneReleve.delete(id),
    onSuccess: () => queryClient.invalidateQueries(["lignes_releve", releve.id])
  });

  // Reporter vers décompte automatiquement
  const syncToDecompte = async () => {
    if (!releve || !marcheId) return;
    setSyncStatus("syncing");

    // Trouver ou créer le décompte lié au relevé
    let decomptes = await base44.entities.DecompteTravaux.filter({ releve_id: releve.id });
    let decompte;

    if (decomptes.length === 0) {
      // Créer un décompte automatiquement
      const totalMoe = lignes.reduce((s, l) => {
        const qret = numVal(l.quantite_retenue);
        const pu = numVal(l.pu);
        return s + qret * pu;
      }, 0);

      decompte = await base44.entities.DecompteTravaux.create({
        marche_id: marcheId,
        releve_id: releve.id,
        designation: releve.nature || releve.numero,
        du: releve.date_releve,
        au: releve.date_releve,
        statut: "Projet",
        montant_releve: totalMoe,
        montant_nouveau: totalMoe,
      });
    } else {
      decompte = decomptes[0];
    }

    // Supprimer les lignes existantes du décompte
    const existingLines = await base44.entities.LigneDecompte.filter({ decompte_id: decompte.id });
    await Promise.all(existingLines.map(l => base44.entities.LigneDecompte.delete(l.id)));

    // Créer les lignes de décompte depuis le relevé
    const linesToCreate = lignes
      .filter(l => l.type_ligne !== "TITRE" && (numVal(l.quantite_retenue) !== 0 || numVal(l.quantite_releve_moe) !== 0))
      .map(l => ({
        decompte_id: decompte.id,
        releve_id: releve.id,
        marche_id: marcheId,
        article: l.num_article || "",
        designation: l.designation || "",
        unite: l.unite || "",
        pu: numVal(l.pu),
        quantite_releve: numVal(l.quantite_retenue) || numVal(l.quantite_releve_moe),
        qte_cumulee: numVal(l.quantite_cumulee),
        montant: numVal(l.quantite_retenue) * numVal(l.pu),
        referentiel: l.referentiel || "",
        nature_ouvrage: l.nature_ouvrage || "",
      }));

    if (linesToCreate.length > 0) {
      await base44.entities.LigneDecompte.bulkCreate(linesToCreate);
    }

    // Mettre à jour le montant du décompte
    const totalRetenu = linesToCreate.reduce((s, l) => s + numVal(l.montant), 0);
    await base44.entities.DecompteTravaux.update(decompte.id, {
      montant_releve: totalRetenu,
      montant_nouveau: totalRetenu,
    });

    // Mettre à jour les montants du relevé
    await base44.entities.RelevesTravaux.update(releve.id, {
      montant_travaux_moe: totalRetenu,
    });

    queryClient.invalidateQueries(["decomptes", marcheId]);
    queryClient.invalidateQueries(["releves", marcheId]);
    setSyncStatus("done");
    setTimeout(() => setSyncStatus(null), 3000);
  };

  const addLigne = async (type = "SP") => {
    await createLigne.mutateAsync({
      releve_id: releve.id,
      marche_id: marcheId,
      type_ligne: type,
      designation: type === "TITRE" ? "Nouveau titre" : "",
      unite: "",
      quantite_releve_moe: 0,
      quantite_releve_entreprise: 0,
      quantite_retenue: 0,
      pu: 0,
    });
  };

  const updateField = (ligne, field, value) => {
    updateLigne.mutate({ id: ligne.id, d: { ...ligne, [field]: value } });
  };

  const situations = releve?.situations || [];

  const filtered = lignes.filter(l =>
    !search ||
    l.designation?.toLowerCase().includes(search.toLowerCase()) ||
    l.num_article?.toLowerCase().includes(search.toLowerCase())
  );

  // Totaux par colonnes
  const totalMoe = lignes.reduce((s, l) => s + numVal(l.quantite_retenue) * numVal(l.pu), 0);
  const totalEntr = lignes.reduce((s, l) => s + numVal(l.quantite_releve_entreprise) * numVal(l.pu), 0);

  if (!releve) {
    return (
      <div className="flex items-center justify-center h-full text-slate-400 text-sm">
        Sélectionnez un relevé pour afficher le tableau LEA
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-3 py-1.5 border-b bg-slate-50 shrink-0 flex-wrap">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher..." className="h-6 pl-6 text-xs w-44" />
        </div>
        <div className="flex gap-1 ml-1">
          <Button size="sm" variant="outline" className="h-6 text-xs px-2" onClick={() => addLigne("TITRE")}>
            <Plus className="w-3 h-3 mr-1" />Titre
          </Button>
          <Button size="sm" variant="outline" className="h-6 text-xs px-2" onClick={() => addLigne("SP")}>
            <Plus className="w-3 h-3 mr-1" />Ligne SP
          </Button>
          <Button size="sm" variant="outline" className="h-6 text-xs px-2" onClick={() => addLigne("FO")}>
            <Plus className="w-3 h-3 mr-1" />Ligne FO
          </Button>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {syncStatus === "done" && (
            <span className="text-green-600 text-xs flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />Reporté dans Décomptes
            </span>
          )}
          <Button
            size="sm"
            className="h-6 text-xs px-3 bg-blue-600 hover:bg-blue-700 text-white"
            onClick={syncToDecompte}
            disabled={syncStatus === "syncing"}
          >
            {syncStatus === "syncing" ? (
              <><RefreshCw className="w-3 h-3 mr-1 animate-spin" />Synchronisation...</>
            ) : (
              <><ArrowRight className="w-3 h-3 mr-1" />Reporter → Décomptes</>
            )}
          </Button>
        </div>
      </div>

      {/* Tableau principal */}
      <div className="flex-1 overflow-auto text-xs">
        <table className="w-full border-collapse" style={{ minWidth: "1400px" }}>
          <thead className="sticky top-0 z-20">
            {/* Ligne 1 : groupes */}
            <tr>
              <th colSpan={7} className="bg-slate-800 text-white px-2 py-1 text-left text-xs border-r border-slate-600">
                Tableau LEA – Métré Global – Synthèse (DQE)
              </th>
              <th colSpan={3} className="bg-slate-700 text-white px-2 py-1 text-center text-xs border-r border-slate-600">
                PU
              </th>
              <th colSpan={4} className="bg-blue-800 text-white px-2 py-1 text-center text-xs border-r border-blue-700">
                TOTAL MARCHÉ
              </th>
              <th colSpan={4} className="bg-green-800 text-white px-2 py-1 text-center text-xs border-r border-green-700">
                {releve.numero || "Situation courante"}
              </th>
              <th colSpan={1} className="bg-slate-700 text-white px-2 py-1 text-center text-xs">
                Actions
              </th>
            </tr>
            {/* Ligne 2 : colonnes détaillées */}
            <tr className="bg-slate-700 text-white text-xs">
              <th className="px-2 py-1 text-left border-r border-slate-600 w-8">N°</th>
              <th className="px-2 py-1 text-left border-r border-slate-600 w-14">N° Art.</th>
              <th className="px-2 py-1 text-left border-r border-slate-600 w-16">Réf.</th>
              <th className="px-2 py-1 text-left border-r border-slate-600 w-16">Rubrique</th>
              <th className="px-2 py-1 text-left border-r border-slate-600 w-16">N0/BPU</th>
              <th className="px-2 py-1 text-left border-r border-slate-600 min-w-[200px]">Désignation</th>
              <th className="px-2 py-1 text-center border-r border-slate-600 w-12">Unité</th>
              {/* PU */}
              <th className="px-2 py-1 text-right border-r border-slate-600 w-20 bg-slate-600">DQE Qté</th>
              <th className="px-2 py-1 text-right border-r border-slate-600 w-20 bg-slate-600">P.U. (€)</th>
              <th className="px-2 py-1 text-right border-r border-slate-600 w-24 bg-slate-600">Montant HT</th>
              {/* Total marché */}
              <th className="px-2 py-1 text-center border-r border-blue-700 w-28 bg-blue-700">Mandataire</th>
              <th className="px-2 py-1 text-center border-r border-blue-700 w-28 bg-blue-700">Co-trait. 1</th>
              <th className="px-2 py-1 text-center border-r border-blue-700 w-28 bg-blue-700">Co-trait. 2</th>
              <th className="px-2 py-1 text-right border-r border-blue-700 w-24 bg-blue-700">TOTAL</th>
              {/* Situation */}
              <th className="px-2 py-1 text-right border-r border-green-700 w-24 bg-green-700">Métré MOE</th>
              <th className="px-2 py-1 text-right border-r border-green-700 w-24 bg-green-700">Métré Entr.</th>
              <th className="px-2 py-1 text-right border-r border-green-700 w-24 bg-green-700">Retenu</th>
              <th className="px-2 py-1 text-right border-r border-green-700 w-28 bg-green-700">Montant Ret.</th>
              {/* Actions */}
              <th className="px-2 py-1 w-8"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((l, idx) => {
              const isTitre = l.type_ligne === "TITRE";
              const isCommande = l.type_ligne === "COMMANDE";
              const montantTotal = numVal(l.dqe_quantite) * numVal(l.pu);
              const montantRetenu = numVal(l.quantite_retenue) * numVal(l.pu);

              if (isTitre) {
                return (
                  <tr key={l.id} className="bg-slate-200 border-b border-slate-300">
                    <td className="px-2 py-1 text-slate-500 text-xs">{idx + 1}</td>
                    <td colSpan={17} className="px-2 py-1">
                      <TextInput
                        value={l.designation}
                        onChange={(v) => updateField(l, "designation", v)}
                        className="font-bold text-slate-700 uppercase"
                      />
                    </td>
                    <td className="px-1 py-1">
                      <button onClick={() => { if (confirm("Supprimer ?")) deleteLigne.mutate(l.id); }}>
                        <Trash2 className="w-3 h-3 text-red-400 hover:text-red-600" />
                      </button>
                    </td>
                  </tr>
                );
              }

              return (
                <tr
                  key={l.id}
                  className={`border-b border-slate-100 hover:bg-amber-50/30 ${isCommande ? "bg-blue-50" : idx % 2 === 0 ? "bg-white" : "bg-slate-50/40"}`}
                >
                  <td className="px-2 py-0.5 text-slate-400 text-xs border-r border-slate-100">{idx + 1}</td>
                  <td className="px-1 py-0.5 border-r border-slate-100">
                    <TextInput value={l.num_article} onChange={(v) => updateField(l, "num_article", v)} placeholder="N°" />
                  </td>
                  <td className="px-1 py-0.5 border-r border-slate-100">
                    <TextInput value={l.referentiel} onChange={(v) => updateField(l, "referentiel", v)} placeholder="Réf." />
                  </td>
                  <td className="px-1 py-0.5 border-r border-slate-100">
                    <TextInput value={l.rubrique} onChange={(v) => updateField(l, "rubrique", v)} placeholder="Rubrique" />
                  </td>
                  <td className="px-1 py-0.5 border-r border-slate-100">
                    <TextInput value={l.bpu} onChange={(v) => updateField(l, "bpu", v)} placeholder="BPU" />
                  </td>
                  <td className="px-1 py-0.5 border-r border-slate-100">
                    <TextInput value={l.designation} onChange={(v) => updateField(l, "designation", v)} placeholder="Désignation" className="min-w-[180px]" />
                  </td>
                  <td className="px-1 py-0.5 border-r border-slate-100 text-center">
                    <TextInput value={l.unite} onChange={(v) => updateField(l, "unite", v)} placeholder="u" className="text-center w-12" />
                  </td>
                  {/* PU */}
                  <td className="px-1 py-0.5 border-r border-slate-100 bg-slate-50">
                    <CellInput value={l.dqe_quantite} onChange={(v) => updateField(l, "dqe_quantite", v)} />
                  </td>
                  <td className="px-1 py-0.5 border-r border-slate-100 bg-slate-50">
                    <CellInput value={l.pu} onChange={(v) => updateField(l, "pu", v)} />
                  </td>
                  <td className="px-2 py-0.5 border-r border-slate-100 text-right font-mono text-xs bg-slate-50 text-slate-600">
                    {fmtN(montantTotal)}
                  </td>
                  {/* Total marché par co-traitant */}
                  <td className="px-1 py-0.5 border-r border-blue-100 bg-blue-50/30">
                    <CellInput value={l.part_mandataire} onChange={(v) => updateField(l, "part_mandataire", v)} className="text-blue-700" />
                  </td>
                  <td className="px-1 py-0.5 border-r border-blue-100 bg-blue-50/30">
                    <CellInput value={l.part_cotraitant1} onChange={(v) => updateField(l, "part_cotraitant1", v)} className="text-blue-700" />
                  </td>
                  <td className="px-1 py-0.5 border-r border-blue-100 bg-blue-50/30">
                    <CellInput value={l.part_cotraitant2} onChange={(v) => updateField(l, "part_cotraitant2", v)} className="text-blue-700" />
                  </td>
                  <td className="px-2 py-0.5 border-r border-blue-100 text-right font-mono bg-blue-50 text-blue-800 font-medium">
                    {fmtN(numVal(l.part_mandataire) + numVal(l.part_cotraitant1) + numVal(l.part_cotraitant2))}
                  </td>
                  {/* Situation courante */}
                  <td className="px-1 py-0.5 border-r border-green-100 bg-green-50/30">
                    <CellInput value={l.quantite_releve_moe} onChange={(v) => updateField(l, "quantite_releve_moe", v)} className="text-green-700" />
                  </td>
                  <td className="px-1 py-0.5 border-r border-green-100 bg-green-50/30">
                    <CellInput value={l.quantite_releve_entreprise} onChange={(v) => updateField(l, "quantite_releve_entreprise", v)} className="text-slate-600" />
                  </td>
                  <td className="px-1 py-0.5 border-r border-green-100 bg-green-50/40">
                    <CellInput value={l.quantite_retenue} onChange={(v) => updateField(l, "quantite_retenue", v)} className="font-bold text-green-800" />
                  </td>
                  <td className="px-2 py-0.5 border-r border-green-100 text-right font-mono bg-green-50 text-green-800 font-medium">
                    {fmtN(montantRetenu)}
                  </td>
                  <td className="px-1 py-0.5">
                    <button onClick={() => { if (confirm("Supprimer cette ligne ?")) deleteLigne.mutate(l.id); }}>
                      <Trash2 className="w-3 h-3 text-red-400 hover:text-red-600" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
          {/* Totaux */}
          <tfoot className="sticky bottom-0 bg-white border-t-2 border-slate-300">
            <tr className="text-xs font-bold">
              <td colSpan={9} className="px-2 py-1.5 text-slate-700">TOTAUX</td>
              <td className="px-2 py-1.5 text-right font-mono bg-slate-100 border-r border-slate-300">
                {fmtN(lignes.reduce((s, l) => s + numVal(l.dqe_quantite) * numVal(l.pu), 0))} €
              </td>
              <td className="px-2 py-1.5 text-right font-mono bg-blue-100 border-r border-blue-200 text-blue-800">
                {fmtN(lignes.reduce((s, l) => s + numVal(l.part_mandataire), 0))} €
              </td>
              <td className="px-2 py-1.5 text-right font-mono bg-blue-100 border-r border-blue-200 text-blue-800">
                {fmtN(lignes.reduce((s, l) => s + numVal(l.part_cotraitant1), 0))} €
              </td>
              <td className="px-2 py-1.5 text-right font-mono bg-blue-100 border-r border-blue-200 text-blue-800">
                {fmtN(lignes.reduce((s, l) => s + numVal(l.part_cotraitant2), 0))} €
              </td>
              <td className="px-2 py-1.5 text-right font-mono bg-blue-200 border-r border-blue-300 text-blue-900">
                {fmtN(lignes.reduce((s, l) => s + numVal(l.part_mandataire) + numVal(l.part_cotraitant1) + numVal(l.part_cotraitant2), 0))} €
              </td>
              <td className="px-2 py-1.5 text-right font-mono bg-green-100 border-r border-green-200 text-green-800">
                {fmtN(totalMoe)} €
              </td>
              <td className="px-2 py-1.5 text-right font-mono bg-green-100 border-r border-green-200 text-slate-600">
                {fmtN(totalEntr)} €
              </td>
              <td className="px-2 py-1.5 bg-green-100 border-r border-green-200"></td>
              <td className="px-2 py-1.5 text-right font-mono bg-green-200 text-green-900">
                {fmtN(lignes.reduce((s, l) => s + numVal(l.quantite_retenue) * numVal(l.pu), 0))} €
              </td>
              <td></td>
            </tr>
          </tfoot>
        </table>

        {filtered.length === 0 && (
          <div className="text-center py-12 text-slate-400 text-sm">
            <FileText className="w-10 h-10 mx-auto mb-2 opacity-30" />
            Aucune ligne. Utilisez les boutons ci-dessus pour ajouter des titres et des lignes de métré.
          </div>
        )}
      </div>
    </div>
  );
}