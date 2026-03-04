import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle, Loader2, X, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// ─── helpers ─────────────────────────────────────────────────────────────────

function parseDate(val) {
  if (!val) return "";
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  const s = String(val);
  // ISO-like from xlsx
  const m = s.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return "";
}

function num(v) {
  const n = parseFloat(v);
  return isNaN(n) ? 0 : n;
}

function findRowByLabel(rows, label) {
  return rows.find(r => {
    const vals = Object.values(r);
    return vals.some(v => v && String(v).trim().toLowerCase().startsWith(label.toLowerCase()));
  });
}

function getCol1(row) {
  if (!row) return null;
  const vals = Object.values(row);
  // col_1 is the second column (index 1)
  return vals[1] ?? null;
}

// ─── parsers per sheet ────────────────────────────────────────────────────────

function parseMarcheFromSheets(sheets) {
  // DG page 1
  const p1 = sheets["DG page 1"] || [];
  const p2 = sheets["DG page 2"] || [];

  const find1 = (label) => getCol1(findRowByLabel(p1, label));
  const find2 = (label) => getCol1(findRowByLabel(p2, label));

  // Maitre d'Ouvrage from first cell
  const moa = p1[0] ? String(Object.values(p1[0])[0] || "").split("\n")[0].trim() : "";

  const objet = find2("Objet du Marché") || find1("Objet du Marché") || "";
  const cps = find2("CPS n°") || find1("CPS n°") || "";
  const titulaire = find2("Titulaire") || find1("Titulaire") || "";

  // From DG page 1 structured rows
  const emplacementRow = p1.find(r => String(Object.values(r)[0] || "").includes("Emplacement des travaux"));
  const emplacement = emplacementRow ? String(Object.values(emplacementRow)[2] || "") : "";

  const mandataireRow = p1.find(r => String(Object.values(r)[1] || "").startsWith("Mandataire"));
  const mandataire = mandataireRow ? String(Object.values(mandataireRow)[2] || "") : "";

  const commandeRow = p1.find(r => String(Object.values(r)[0] || "").startsWith("Commande"));
  const numeroErp = commandeRow ? String(Object.values(commandeRow)[4] || "") : "";
  const dateNotif = commandeRow ? parseDate(Object.values(commandeRow)[7]) : "";
  const numeroCTC = (() => {
    const r = p1.find(row => String(Object.values(row)[3] || "").includes("n° CTC"));
    return r ? String(Object.values(r)[4] || "") : "";
  })();
  const numeroCTR = (() => {
    const r = p1.find(row => String(Object.values(row)[3] || "").includes("n° CTR"));
    return r ? String(Object.values(r)[4] || "") : "";
  })();
  const numeroCompte = (() => {
    const r = p1.find(row => String(Object.values(row)[7] || "").includes("N° de Compte"));
    return r ? String(Object.values(r)[8] || "") : "";
  })();

  const dateAch = (() => {
    const r = p1.find(row => String(Object.values(row)[0] || "").includes("achèvement des travaux"));
    return r ? parseDate(Object.values(r)[4]) : "";
  })();
  const datePrm = (() => {
    const r = p1.find(row => String(Object.values(row)[0] || "").includes("Procédure Préalable"));
    return r ? parseDate(Object.values(r)[4]) : "";
  })();
  const dateNotifRec = (() => {
    const r = p1.find(row => String(Object.values(row)[0] || "").includes("notification de la décision"));
    return r ? parseDate(Object.values(r)[4]) : "";
  })();
  const datePdf = (() => {
    const r = p1.find(row => String(Object.values(row)[0] || "").includes("Projet de décompte final"));
    return r ? parseDate(Object.values(r)[4]) : "";
  })();

  // Type (commande/marché subséquent)
  const typeCommande = commandeRow && String(Object.values(commandeRow)[0] || "").includes("Commande") ? "Commande" : "Marché Subséquent";

  // DG sur table
  const dgSurTableRow = p1.find(r => String(Object.values(r)[10] || "").includes("DG) accepté sans réserve"));
  const dgSurTable = !!dgSurTableRow;

  return {
    maitre_ouvrage: moa,
    objet_marche: String(objet),
    cps_numero: String(cps),
    titulaire: String(titulaire),
    mandataire: String(mandataire),
    emplacement_travaux: String(emplacement),
    numero_erp: String(numeroErp),
    numero_ctc: String(numeroCTC),
    numero_ctr: String(numeroCTR),
    numero_compte: String(numeroCompte),
    date_notification: dateNotif,
    date_achevement: dateAch,
    date_procedure_reception: datePrm,
    date_notification_reception: dateNotifRec,
    date_reception_pdf: datePdf,
    type_commande: typeCommande,
    type_decompte: "Décompte Général",
    type_reception: "Réception",
    taux_tva: 0.2,
    statut: "En cours",
    dg_sur_table: dgSurTable,
  };
}

function parseMasseInitiale(sheets, marcheId) {
  const rows = sheets["DG page 1"] || [];
  const masses = [];
  let inMasse = false;
  for (const row of rows) {
    const vals = Object.values(row);
    const c0 = String(vals[0] || "");
    if (c0.includes("Libellé") && String(vals[3] || "").includes("Date")) { inMasse = true; continue; }
    if (c0.includes("Masse Initiale des Travaux") && vals[3] === undefined && inMasse) { inMasse = false; }
    if (!inMasse) continue;
    const label = c0.trim();
    const date = parseDate(vals[3]);
    const montant = num(vals[4]);
    const tva = num(vals[6]) || 0.2;
    if (label && montant !== 0) {
      masses.push({ marche_id: marcheId, libelle: label, date, montant_ht: montant, taux_tva: tva, ordre: masses.length });
    }
  }
  return masses;
}

function parseDelais(sheets, marcheId) {
  const rows = sheets["1-Délais+Pénalités"] || [];
  const delais = [];
  let dataStarted = false;
  for (const row of rows) {
    const vals = Object.values(row);
    const c0 = String(vals[0] || "").trim();
    // Header detection
    if (c0 === ",,a,,,b,c = a + b - 1,d,,f = d - b + 1,g = f - a,h,j = h x g,,,,") { dataStarted = true; continue; }
    if (!dataStarted) {
      if (c0.includes("= a + b - 1")) { dataStarted = true; }
      continue;
    }
    if (!c0 || c0.startsWith("Montant des pénalités")) break;
    const libelle = c0;
    const indice = String(vals[1] || "");
    const duree = num(vals[2]);
    const unite = String(vals[3] || "Jours");
    const numOs = String(vals[4] || "");
    const dateDebut = parseDate(vals[5]);
    const dateFinPrevue = parseDate(vals[6]);
    const dateFinReelle = parseDate(vals[7]);
    const constatation = String(vals[8] || "");
    const dureeReelle = num(vals[9]);
    const depassement = num(vals[10]);
    const penaliteJour = num(vals[11]);
    const penaliteTotal = num(vals[12]);
    const obs = String(vals[13] || "");
    if (libelle && duree > 0) {
      delais.push({
        marche_id: marcheId, libelle, indice_modification: indice,
        duree_delai: duree, unite, numero_os: numOs,
        date_debut: dateDebut, date_fin_prevue: dateFinPrevue, date_fin_reelle: dateFinReelle,
        constatation, duree_reelle: dureeReelle, depassement,
        montant_penalite_jour: penaliteJour, montant_total_penalite: penaliteTotal, observations: obs,
      });
    }
  }
  return delais;
}

function parsePenalitesAutres(sheets, marcheId) {
  const rows = sheets["2-Pénalités Autres"] || [];
  const result = [];
  let inData = false;
  for (const row of rows) {
    const vals = Object.values(row);
    const c0 = String(vals[0] || "").trim();
    if (c0.includes("a,,b,c = a x b")) { inData = true; continue; }
    if (!inData) continue;
    if (c0.includes("Montant total")) break;
    const libelle = c0;
    const article = String(vals[1] || "");
    const montant = num(vals[2]);
    const unite = String(vals[3] || "");
    const quantite = num(vals[4]);
    const applicable = num(vals[5]);
    const obs = String(vals[6] || "");
    if (libelle && montant > 0) {
      result.push({ marche_id: marcheId, libelle, article_cps: article, montant_penalite: montant, unite, quantite, penalite_applicable: applicable, observations: obs });
    }
  }
  return result;
}

function parseAcomptes(sheets, marcheId) {
  const rows = sheets["3-Acomptes"] || [];
  const result = [];
  let inData = false;
  for (const row of rows) {
    const vals = Object.values(row);
    const c0 = vals[0];
    // Skip header until we find dates
    if (!inData) {
      const d = parseDate(c0);
      if (d) inData = true;
      else continue;
    }
    if (!c0) continue;
    if (String(c0).includes("Montant total")) break;
    const date = parseDate(c0);
    const entreprise = String(vals[1] || "");
    const details = String(vals[2] || "");
    const montantHT = num(vals[3]);
    const nonSoumis = num(vals[4]);
    if (date && entreprise) {
      result.push({ marche_id: marcheId, date, entreprise, details, montant_ht_soumis_tva: montantHT, montant_non_soumis_tva: nonSoumis });
    }
  }
  return result;
}

function parseSousTraitants(sheets, marcheId) {
  const rows = sheets["4-Sous-Traitants"] || [];
  const result = [];
  let inData = false;
  for (const row of rows) {
    const vals = Object.values(row);
    const c0 = String(vals[0] || "").trim();
    if (c0.includes("Entreprise déclarante")) { inData = true; continue; }
    if (!inData || !c0 || c0.includes("Montant total")) continue;
    const entreprise = c0;
    const st = String(vals[1] || "");
    const details = String(vals[2] || "");
    const montant = num(vals[3]);
    const acomptes = num(vals[4]);
    if (entreprise && (montant > 0 || st)) {
      result.push({ marche_id: marcheId, entreprise_declarante: entreprise, sous_traitant: st, details, montant_declare_ht: montant, somme_acomptes_ht: acomptes });
    }
  }
  return result;
}

function parseRevisions(sheets, marcheId) {
  const rows = sheets["5-Révisions"] || [];
  const periodes = [];
  let revisionConfig = null;
  let inPeriodes = false;

  // Find config
  const partFixeRow = rows.find(r => String(Object.values(r)[0] || "").includes("Part fixe"));
  const partFixe = partFixeRow ? num(Object.values(partFixeRow)[2]) : 0.15;

  const dateCondsRow = rows.find(r => String(Object.values(r)[5] || "").includes("Date [des conditions économiques]"));
  const dateConds = dateCondsRow ? parseDate(Object.values(dateCondsRow)[6]) : "";

  const indexRows = rows.filter(r => {
    const vals = Object.values(r);
    return String(vals[0] || "").match(/^[A-Z]{2}$/) && vals[1];
  });
  const indexNom = indexRows.map(r => `${Object.values(r)[0]}=${Object.values(r)[1]}`).join(", ");
  const indexUrl = indexRows[0] ? String(Object.values(indexRows[0])[4] || "") : "";

  revisionConfig = {
    marche_id: marcheId,
    type_revision: "Calcul des Révisions de Prix",
    part_fixe: partFixe,
    formule_unique: true,
    date_conditions_eco: dateConds,
    index_nom: indexNom,
    index_url: indexUrl,
  };

  // Periodes
  for (const row of rows) {
    const vals = Object.values(row);
    const c0 = String(vals[0] || "").trim();
    if (c0 === "Sans période définie" || (c0 && !isNaN(num(vals[3])) && num(vals[3]) > 0 && vals[4] !== undefined)) {
      if (c0 && c0 !== "Total" && c0 !== "(1) Montant HT aux Conditions économiques d'établissement des prix du marché") {
        const coef = num(vals[3]);
        const montantTravaux = num(vals[4]);
        const montantRevision = num(vals[5]);
        if (montantTravaux > 0) {
          periodes.push({
            marche_id: marcheId, periode: c0,
            date_debut: parseDate(vals[1]) || "",
            date_fin: parseDate(vals[2]) || "",
            coef_revision: coef, montant_travaux: montantTravaux, montant_revision: montantRevision,
          });
        }
      }
    }
  }

  return { revisionConfig, periodes };
}

function parseReserves(sheets, marcheId) {
  const rows = sheets["6-Réserves"] || [];
  const result = [];
  let section = "";
  for (const row of rows) {
    const vals = Object.values(row);
    const c0 = String(vals[0] || "").trim();
    if (c0.includes("inscrites dans le procès-verbal")) { section = "PV"; continue; }
    if (c0.includes("désordres signalés pendant")) { section = "GPA"; continue; }
    if (c0.includes("dommages relevant")) { section = "CMF"; continue; }
    if (c0.includes("Montant estimé") || c0.startsWith("(") || !c0) continue;
    const objet = c0;
    const delai = String(vals[2] || "");
    const estimation = num(vals[3]);
    if (objet && (estimation > 0 || objet.length > 5)) {
      result.push({ marche_id: marcheId, description: objet, type_reserve: section || "PV", delai_imparti: delai, estimation_ht: estimation, statut: "En cours" });
    }
  }
  return result.filter(r => r.estimation_ht > 0 || r.description.length > 10);
}

// ─── Status steps ─────────────────────────────────────────────────────────────

const STEPS = [
  { key: "marche", label: "Marché" },
  { key: "masse", label: "Masse Initiale" },
  { key: "delais", label: "Délais & Pénalités" },
  { key: "penalites", label: "Pénalités Autres" },
  { key: "acomptes", label: "Acomptes" },
  { key: "soustraitants", label: "Sous-Traitants" },
  { key: "revisions", label: "Révisions de Prix" },
  { key: "reserves", label: "Réserves" },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function ImportDGDModal({ open, onClose, onSuccess }) {
  const [step, setStep] = useState("idle"); // idle | parsing | importing | done | error
  const [progress, setProgress] = useState({});
  const [errorMsg, setErrorMsg] = useState("");
  const [preview, setPreview] = useState(null);
  const [fileUrl, setFileUrl] = useState(null);
  const [parsedSheets, setParsedSheets] = useState(null);

  const reset = () => {
    setStep("idle"); setProgress({}); setErrorMsg(""); setPreview(null); setFileUrl(null); setParsedSheets(null);
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStep("parsing");
    setErrorMsg("");

    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setFileUrl(file_url);
    await doImport(file, file_url);
  };

  const doImport = async (file, url) => {
    setStep("parsing");

    // UN SEUL appel LLM qui lit le fichier une seule fois et extrait tout
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `Tu es un expert en marchés de travaux publics. Analyse ce fichier Excel DGD et extrait TOUTES les données de TOUS les onglets en une seule passe.

Onglets à lire :
- "DG page 1" et "DG page 2" → infos générales du marché
- "DG page 1" section Masse Initiale → lignes de masse initiale
- "1-Délais+Pénalités" → délais d'exécution
- "2-Pénalités Autres" → autres pénalités
- "3-Acomptes" → acomptes versés
- "4-Sous-Traitants" → sous-traitants
- "5-Révisions" → révisions de prix
- "6-Réserves" → réserves de chantier

Toutes les dates au format YYYY-MM-DD. Ignore les lignes vides, les totaux et les commentaires.`,
      file_urls: [url],
      response_json_schema: {
        type: "object",
        properties: {
          marche: {
            type: "object",
            properties: {
              objet_marche: { type: "string" }, cps_numero: { type: "string" },
              titulaire: { type: "string" }, maitre_ouvrage: { type: "string" },
              mandataire: { type: "string" }, emplacement_travaux: { type: "string" },
              numero_erp: { type: "string" }, numero_ctc: { type: "string" },
              numero_ctr: { type: "string" }, numero_compte: { type: "string" },
              date_notification: { type: "string" }, date_achevement: { type: "string" },
              date_procedure_reception: { type: "string" }, date_notification_reception: { type: "string" },
              date_reception_pdf: { type: "string" },
              type_commande: { type: "string" }, type_groupement: { type: "string" },
              taux_tva: { type: "number" }, statut: { type: "string" },
            }
          },
          masses: {
            type: "array",
            items: { type: "object", properties: {
              libelle: { type: "string" }, date: { type: "string" },
              montant_ht: { type: "number" }, taux_tva: { type: "number" }
            }}
          },
          delais: {
            type: "array",
            items: { type: "object", properties: {
              libelle: { type: "string" }, indice_modification: { type: "string" },
              duree_delai: { type: "number" }, unite: { type: "string" }, numero_os: { type: "string" },
              date_debut: { type: "string" }, date_fin_prevue: { type: "string" }, date_fin_reelle: { type: "string" },
              constatation: { type: "string" }, duree_reelle: { type: "number" }, depassement: { type: "number" },
              montant_penalite_jour: { type: "number" }, montant_total_penalite: { type: "number" }, observations: { type: "string" }
            }}
          },
          penalites: {
            type: "array",
            items: { type: "object", properties: {
              libelle: { type: "string" }, article_cps: { type: "string" },
              montant_penalite: { type: "number" }, unite: { type: "string" },
              quantite: { type: "number" }, penalite_applicable: { type: "number" }, observations: { type: "string" }
            }}
          },
          acomptes: {
            type: "array",
            items: { type: "object", properties: {
              date: { type: "string" }, entreprise: { type: "string" }, details: { type: "string" },
              montant_ht_soumis_tva: { type: "number" }, montant_non_soumis_tva: { type: "number" }
            }}
          },
          sous_traitants: {
            type: "array",
            items: { type: "object", properties: {
              entreprise_declarante: { type: "string" }, sous_traitant: { type: "string" },
              details: { type: "string" }, montant_declare_ht: { type: "number" }, somme_acomptes_ht: { type: "number" }
            }}
          },
          revisions: {
            type: "object",
            properties: {
              config: { type: "object", properties: {
                type_revision: { type: "string" }, part_fixe: { type: "number" },
                date_conditions_eco: { type: "string" }, index_nom: { type: "string" }, index_url: { type: "string" }
              }},
              periodes: { type: "array", items: { type: "object", properties: {
                periode: { type: "string" }, date_debut: { type: "string" }, date_fin: { type: "string" },
                coef_revision: { type: "number" }, montant_travaux: { type: "number" }, montant_revision: { type: "number" }
              }}}
            }
          },
          reserves: {
            type: "array",
            items: { type: "object", properties: {
              description: { type: "string" }, type_reserve: { type: "string" },
              delai_imparti: { type: "string" }, estimation_ht: { type: "number" }
            }}
          },
        }
      }
    });

    setPreview({
      marche: result?.marche || {},
      masses: result?.masses || [],
      delais: result?.delais || [],
      penalites: result?.penalites || [],
      acomptes: result?.acomptes || [],
      sous_traitants: result?.sous_traitants || [],
      revisions: result?.revisions || {},
      reserves: result?.reserves || [],
    });
    setStep("preview");
  };

  const doSave = async () => {
    if (!preview) return;
    setStep("importing");
    const prog = {};

    const setP = (k, s) => setProgress(p => ({ ...p, [k]: s }));

    // 1. Marché
    setP("marche", "loading");
    const marcheData = { ...preview.marche, type_decompte: "Décompte Général", type_reception: "Réception", statut: preview.marche.statut || "En cours" };
    const marche = await base44.entities.Marche.create(marcheData);
    const marcheId = marche.id;
    setP("marche", "done");

    // 2. Masse initiale
    setP("masse", "loading");
    if (preview.masses?.length) {
      await base44.entities.MasseInitiale.bulkCreate(
        preview.masses.map((m, i) => ({ ...m, marche_id: marcheId, ordre: i }))
      );
    }
    setP("masse", "done");

    // 3. Délais
    setP("delais", "loading");
    if (preview.delais?.length) {
      await base44.entities.Delai.bulkCreate(preview.delais.map(d => ({ ...d, marche_id: marcheId })));
    }
    setP("delais", "done");

    // 4. Pénalités autres
    setP("penalites", "loading");
    if (preview.penalites?.length) {
      await base44.entities.PenaliteAutre.bulkCreate(preview.penalites.map(p => ({ ...p, marche_id: marcheId })));
    }
    setP("penalites", "done");

    // 5. Acomptes
    setP("acomptes", "loading");
    if (preview.acomptes?.length) {
      await base44.entities.Acompte.bulkCreate(preview.acomptes.map(a => ({ ...a, marche_id: marcheId })));
    }
    setP("acomptes", "done");

    // 6. Sous-traitants
    setP("soustraitants", "loading");
    if (preview.sous_traitants?.length) {
      await base44.entities.SousTraitant.bulkCreate(preview.sous_traitants.map(s => ({ ...s, marche_id: marcheId })));
    }
    setP("soustraitants", "done");

    // 7. Révisions
    setP("revisions", "loading");
    if (preview.revisions?.config) {
      await base44.entities.RevisionPrix.create({ ...preview.revisions.config, marche_id: marcheId });
    }
    if (preview.revisions?.periodes?.length) {
      await base44.entities.PeriodeRevision.bulkCreate(preview.revisions.periodes.map(p => ({ ...p, marche_id: marcheId })));
    }
    setP("revisions", "done");

    // 8. Réserves
    setP("reserves", "loading");
    if (preview.reserves?.length) {
      await base44.entities.Reserve.bulkCreate(preview.reserves.map(r => ({ ...r, marche_id: marcheId })));
    }
    setP("reserves", "done");

    setStep("done");
    onSuccess?.();
  };

  return (
    <Dialog open={open} onOpenChange={() => { reset(); onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-amber-500" />
            Importer un fichier DGD Excel
          </DialogTitle>
        </DialogHeader>

        {step === "idle" && (
          <div className="mt-4">
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-amber-300 rounded-xl p-10 cursor-pointer hover:bg-amber-50 transition">
              <Upload className="w-10 h-10 text-amber-400 mb-3" />
              <span className="text-sm font-medium text-slate-600">Glisser-déposer ou cliquer pour sélectionner</span>
              <span className="text-xs text-slate-400 mt-1">Fichier Excel DGD2024 (.xlsx)</span>
              <input type="file" accept=".xlsx,.xls" className="hidden" onChange={handleFile} />
            </label>
          </div>
        )}

        {step === "parsing" && (
          <div className="mt-6 flex flex-col items-center gap-4 py-8">
            <Loader2 className="w-10 h-10 text-amber-500 animate-spin" />
            <p className="text-slate-600 font-medium">Analyse du fichier Excel en cours…</p>
            <p className="text-xs text-slate-400">L'IA lit et structure les données de chaque onglet</p>
          </div>
        )}

        {step === "preview" && preview && (
          <div className="mt-4 space-y-4">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <h3 className="font-semibold text-amber-800 mb-2">Marché détecté</h3>
              <div className="grid grid-cols-2 gap-1 text-sm">
                <span className="text-slate-500">Objet :</span>
                <span className="font-medium text-slate-800">{preview.marche?.objet_marche || "—"}</span>
                <span className="text-slate-500">Titulaire :</span>
                <span className="font-medium text-slate-800">{preview.marche?.titulaire || "—"}</span>
                <span className="text-slate-500">CPS n° :</span>
                <span className="font-medium text-slate-800">{preview.marche?.cps_numero || "—"}</span>
                <span className="text-slate-500">Maître d'Ouvrage :</span>
                <span className="font-medium text-slate-800">{preview.marche?.maitre_ouvrage || "—"}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-sm">
              {[
                { label: "Masse Initiale", count: preview.masses?.length, entity: "lignes" },
                { label: "Délais", count: preview.delais?.length, entity: "délais" },
                { label: "Pénalités Autres", count: preview.penalites?.length, entity: "pénalités" },
                { label: "Acomptes", count: preview.acomptes?.length, entity: "acomptes" },
                { label: "Sous-Traitants", count: preview.sous_traitants?.length, entity: "sous-traitants" },
                { label: "Périodes Révisions", count: preview.revisions?.periodes?.length, entity: "périodes" },
                { label: "Réserves", count: preview.reserves?.length, entity: "réserves" },
              ].map(({ label, count, entity }) => (
                <div key={label} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  <span className="text-slate-600">{label}</span>
                  <span className="font-semibold text-slate-800">{count || 0} {entity}</span>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2">
              <Button variant="outline" onClick={reset} className="flex-1">Annuler</Button>
              <Button onClick={doSave} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white">
                <ChevronRight className="w-4 h-4 mr-1" /> Importer toutes les données
              </Button>
            </div>
          </div>
        )}

        {step === "importing" && (
          <div className="mt-4 space-y-2">
            <p className="text-sm text-slate-500 mb-3">Import en cours…</p>
            {STEPS.map(s => (
              <div key={s.key} className="flex items-center gap-3 py-2 border-b border-slate-100">
                {progress[s.key] === "done"
                  ? <CheckCircle className="w-5 h-5 text-green-500" />
                  : progress[s.key] === "loading"
                  ? <Loader2 className="w-5 h-5 text-amber-500 animate-spin" />
                  : <div className="w-5 h-5 rounded-full border-2 border-slate-200" />
                }
                <span className={`text-sm ${progress[s.key] === "done" ? "text-green-700 font-medium" : progress[s.key] === "loading" ? "text-amber-700" : "text-slate-400"}`}>
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        )}

        {step === "done" && (
          <div className="mt-6 flex flex-col items-center gap-4 py-6">
            <CheckCircle className="w-14 h-14 text-green-500" />
            <p className="text-lg font-semibold text-slate-700">Import réussi !</p>
            <p className="text-sm text-slate-500 text-center">Le marché et toutes ses données ont été importés dans l'application.</p>
            <Button onClick={() => { reset(); onClose(); }} className="bg-amber-500 hover:bg-amber-600 text-white">
              Fermer
            </Button>
          </div>
        )}

        {step === "error" && (
          <div className="mt-6 flex flex-col items-center gap-3 py-6">
            <AlertCircle className="w-12 h-12 text-red-500" />
            <p className="font-medium text-red-700">Une erreur est survenue</p>
            <p className="text-sm text-slate-500">{errorMsg}</p>
            <Button variant="outline" onClick={reset}>Réessayer</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}