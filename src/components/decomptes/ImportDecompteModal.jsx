import { useState } from "react";
import * as XLSX from "xlsx";
import { base44 } from "@/api/base44Client";
import { X, Upload, FileSpreadsheet, CheckCircle, AlertCircle, Loader2, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";

// Colonnes cibles de LigneDecompte avec leurs labels
const LIGNE_FIELDS = [
  { key: "decompte_label", label: "Décompte (groupe)", special: true },
  { key: "source",         label: "Source / Entreprise", special: true },
  { key: "date",           label: "Date" },
  { key: "article",        label: "Article" },
  { key: "designation",    label: "Désignation" },
  { key: "periode",        label: "Période" },
  { key: "dqe_marche",     label: "DQE Marché" },
  { key: "referentiel",    label: "Référentiel" },
  { key: "nature_ouvrage", label: "Nature d'ouvrage" },
  { key: "quantite_c",     label: "Quantité C" },
  { key: "quantite_releve",label: "Quantité relevée" },
  { key: "commentaire",    label: "Commentaire" },
  { key: "r",              label: "R" },
  { key: "qte_cumulee",    label: "Qté cumulée" },
  { key: "total_qte",      label: "Total qté" },
  { key: "qte_globale_restante", label: "Qté globale restante" },
  { key: "unite",          label: "Unité" },
  { key: "pu",             label: "Prix unitaire" },
  { key: "cr",             label: "CR" },
  { key: "maj",            label: "MAJ" },
  { key: "pu_ref",         label: "PU Ref", isString: true },
  { key: "montant",        label: "Montant" },
];

const NUM_FIELDS = new Set(["quantite_c","quantite_releve","qte_cumulee","total_qte","qte_globale_restante","pu","montant"]);

function guessMapping(headers) {
  const mapping = {};
  const normalize = s => (s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const patterns = {
    date:                 ["date"],
    article:              ["article","art","num","n0","bpu"],
    designation:          ["designation","désignation","libelle","libellé","description"],
    periode:              ["période","periode","period"],
    dqe_marche:           ["dqe","dqemarche","dqémarch"],
    referentiel:          ["referentiel","référentiel","ref"],
    nature_ouvrage:       ["nature","ouvrage","natureouvrage"],
    quantite_c:           ["qtec","quantitec","qtec","qcmd","quantitécmd"],
    quantite_releve:      ["qtereleve","quantitereleve","qtérelevé","qtéreleve","qterel"],
    commentaire:          ["commentaire","comment","obs"],
    r:                    ["^r$","retenue"],
    qte_cumulee:          ["cumul","qtecumul","quantitecum"],
    total_qte:            ["totalqte","totqte","totalquantite"],
    qte_globale_restante: ["restante","reste","global","qteglobal"],
    unite:                ["unite","unité","unit","u$"],
    pu:                   ["pu","prixunit","pu€","pu(€)","prixunitaire"],
    cr:                   ["^cr$"],
    maj:                  ["^maj$","majoration"],
    pu_ref:               ["puref","pref","puréf"],
    montant:              ["montant","total","amount","mt"],
    source:               ["source","entreprise","titulaire","mandataire"],
    decompte_label:       ["décompte","decompte","pdm","releve","relevé","periode","mois"],
  };

  headers.forEach(h => {
    const nh = normalize(h);
    LIGNE_FIELDS.forEach(({ key }) => {
      if (mapping[key]) return;
      const pats = patterns[key] || [];
      if (pats.some(p => {
        if (p.startsWith("^") || p.endsWith("$")) return new RegExp(p).test(nh);
        return nh.includes(p);
      })) {
        mapping[key] = h;
      }
    });
  });
  return mapping;
}

export default function ImportDecompteModal({ marcheId, onClose }) {
  const [step, setStep] = useState("idle"); // idle | preview | mapping | importing | done | error
  const [rows, setRows] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [mapping, setMapping] = useState({});
  const [progress, setProgress] = useState("");
  const [progressPct, setProgressPct] = useState(0);
  const [error, setError] = useState("");
  const queryClient = useQueryClient();

  // Lecture directe du fichier Excel avec xlsx
  function handleFile(e) {
    const f = e.target.files[0];
    if (!f) return;
    setError("");

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const wb = XLSX.read(ev.target.result, { type: "array", cellDates: true });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(sheet, { defval: "" });

        if (!data.length) {
          setError("Aucune ligne trouvée dans le fichier.");
          setStep("error");
          return;
        }

        const hdrs = Object.keys(data[0]);
        setHeaders(hdrs);
        setRows(data);
        setMapping(guessMapping(hdrs));
        setStep("mapping");
      } catch (err) {
        setError("Impossible de lire le fichier : " + err.message);
        setStep("error");
      }
    };
    reader.readAsArrayBuffer(f);
  }

  // Construit les lignes mappées à partir des rows brutes
  function buildLignes() {
    return rows.map(row => {
      const l = {};
      LIGNE_FIELDS.forEach(({ key }) => {
        const src = mapping[key];
        let val = src ? row[src] : "";
        if (NUM_FIELDS.has(key)) val = parseFloat(val) || 0;
        else val = val != null ? String(val) : "";
        l[key] = val;
      });
      return l;
    });
  }

  async function doImport() {
    setStep("importing");
    setProgressPct(5);

    const lignes = buildLignes();

    // Regrouper par decompte_label > source
    const groups = {};
    lignes.forEach(l => {
      const dk = l.decompte_label || "(décompte)";
      const sk = l.source || "(source)";
      if (!groups[dk]) groups[dk] = {};
      if (!groups[dk][sk]) groups[dk][sk] = [];
      groups[dk][sk].push(l);
    });

    setProgress("Création des décomptes et relevés…");
    setProgressPct(10);

    const decompteKeys = Object.keys(groups);
    const decompteRecords = {};
    const releveRecords = {};

    // Créer décomptes + relevés
    await Promise.all(decompteKeys.map(async dk => {
      const dec = await base44.entities.DecompteTravaux.create({
        marche_id: marcheId,
        designation: dk,
        statut: "Projet",
      });
      decompteRecords[dk] = dec;

      const sourceKeys = Object.keys(groups[dk]);
      await Promise.all(sourceKeys.map(async sk => {
        const rel = await base44.entities.RelevesTravaux.create({
          marche_id: marcheId,
          numero: `${dk} – ${sk}`,
          nature: sk,
          statut: "Brouillon",
        });
        releveRecords[`${dk}|${sk}`] = rel;
      }));

      // Associer le premier relevé au décompte
      const firstRelId = releveRecords[`${dk}|${Object.keys(groups[dk])[0]}`]?.id;
      if (firstRelId) await base44.entities.DecompteTravaux.update(dec.id, { releve_id: firstRelId });
    }));

    setProgress("Import des lignes de détail…");
    setProgressPct(30);

    // Construire toutes les lignes à insérer
    const allLignes = [];
    lignes.forEach(l => {
      const dk = l.decompte_label || "(décompte)";
      const sk = l.source || "(source)";
      const dec = decompteRecords[dk];
      const rel = releveRecords[`${dk}|${sk}`];
      if (!dec || !rel) return;
      const { decompte_label: _, source: __, ...rest } = l;
      allLignes.push({
        ...rest,
        marche_id: marcheId,
        decompte_id: dec.id,
        releve_id: rel.id,
        source: sk,
      });
    });

    // Import par lots de 200
    const BATCH = 200;
    const batches = [];
    for (let i = 0; i < allLignes.length; i += BATCH) batches.push(allLignes.slice(i, i + BATCH));

    for (let i = 0; i < batches.length; i++) {
      setProgress(`Lot ${i + 1}/${batches.length} — ${Math.min((i + 1) * BATCH, allLignes.length)}/${allLignes.length} lignes…`);
      setProgressPct(30 + Math.round(65 * (i + 1) / batches.length));
      await base44.entities.LigneDecompte.bulkCreate(batches[i]);
    }

    queryClient.invalidateQueries(["decomptes", marcheId]);
    queryClient.invalidateQueries(["releves", marcheId]);
    queryClient.invalidateQueries(["lignes_decompte", marcheId]);
    setProgressPct(100);
    setStep("done");
  }

  const mappedCount = LIGNE_FIELDS.filter(f => mapping[f.key]).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={step === "idle" ? onClose : undefined} />
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4 flex flex-col max-h-[90vh]">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b bg-slate-50 rounded-t-xl shrink-0">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-green-600" />
            <h2 className="font-semibold text-slate-800">Importer un fichier Excel</h2>
          </div>
          {step !== "importing" && (
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-200">
              <X className="w-4 h-4 text-slate-500" />
            </button>
          )}
        </div>

        <div className="p-6 overflow-y-auto flex-1">

          {/* IDLE */}
          {step === "idle" && (
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto">
                <Upload className="w-8 h-8 text-green-600" />
              </div>
              <div>
                <p className="font-medium text-slate-700">Sélectionnez votre fichier Excel</p>
                <p className="text-sm text-slate-400 mt-1">Les données sont lues directement, sans IA.</p>
              </div>
              <label className="block cursor-pointer">
                <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFile} />
                <div className="border-2 border-dashed border-slate-300 rounded-lg py-8 px-4 hover:border-amber-400 hover:bg-amber-50/30 transition">
                  <p className="text-sm text-slate-500">Cliquer pour choisir un fichier .xlsx / .xls / .csv</p>
                </div>
              </label>
            </div>
          )}

          {/* MAPPING */}
          {step === "mapping" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-700">Associer les colonnes du fichier ({headers.length} colonnes, {rows.length} lignes)</p>
                <span className="text-xs text-slate-400">{mappedCount}/{LIGNE_FIELDS.length} champs mappés</span>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-2 max-h-[50vh] overflow-y-auto pr-1">
                {LIGNE_FIELDS.map(({ key, label, special }) => (
                  <div key={key} className="flex items-center gap-2">
                    <span className={`text-xs w-36 shrink-0 ${special ? "font-semibold text-amber-700" : "text-slate-600"}`}>{label}</span>
                    <Select
                      value={mapping[key] || "__none__"}
                      onValueChange={v => setMapping(m => ({ ...m, [key]: v === "__none__" ? "" : v }))}
                    >
                      <SelectTrigger className="h-7 text-xs flex-1">
                        <SelectValue placeholder="— ignorer —" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">— ignorer —</SelectItem>
                        {headers.map(h => (
                          <SelectItem key={h} value={h}>{h}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>

              <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-500">
                💡 Les champs <span className="font-semibold text-amber-700">Décompte</span> et <span className="font-semibold text-amber-700">Source</span> servent à regrouper les lignes en décomptes/relevés.
              </div>

              <div className="flex gap-2 pt-2">
                <Button variant="outline" onClick={() => setStep("idle")} className="flex-1">← Changer de fichier</Button>
                <Button onClick={doImport} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white">
                  Importer {rows.length} lignes →
                </Button>
              </div>
            </div>
          )}

          {/* IMPORTING */}
          {step === "importing" && (
            <div className="text-center py-8 space-y-4">
              <Loader2 className="w-12 h-12 text-amber-500 animate-spin mx-auto" />
              <p className="font-medium text-slate-700">Import en cours…</p>
              <p className="text-sm text-amber-600">{progress}</p>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div className="bg-amber-500 h-2 rounded-full transition-all duration-500" style={{ width: `${progressPct}%` }} />
              </div>
              <p className="text-xs text-slate-400">{progressPct}%</p>
            </div>
          )}

          {/* DONE */}
          {step === "done" && (
            <div className="text-center py-8 space-y-4">
              <CheckCircle className="w-14 h-14 text-green-500 mx-auto" />
              <p className="font-bold text-slate-700">Import terminé !</p>
              <p className="text-sm text-slate-400">{rows.length} lignes importées.</p>
              <Button onClick={onClose} className="bg-amber-500 hover:bg-amber-600 text-white px-8">Fermer</Button>
            </div>
          )}

          {/* ERROR */}
          {step === "error" && (
            <div className="text-center py-8 space-y-4">
              <AlertCircle className="w-14 h-14 text-red-400 mx-auto" />
              <p className="font-bold text-slate-700">Erreur</p>
              <p className="text-sm text-red-500">{error}</p>
              <Button variant="outline" onClick={() => setStep("idle")}>Réessayer</Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}