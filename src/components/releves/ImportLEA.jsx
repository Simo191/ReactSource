import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Upload, Loader2, CheckCircle2, X } from "lucide-react";

export default function ImportLEA({ releve, marcheId, onClose, onSuccess }) {
  const [step, setStep] = useState("idle"); // idle | uploading | parsing | importing | done | error
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [progress, setProgress] = useState(0);

  async function handleFile(e) {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    setStep("uploading");

    const { file_url } = await base44.integrations.Core.UploadFile({ file: f });

    setStep("parsing");
    const result = await base44.integrations.Core.ExtractDataFromUploadedFile({
      file_url,
      json_schema: {
        type: "object",
        properties: {
          lignes: {
            type: "array",
            items: {
              type: "object",
              properties: {
                num_article: { type: "string" },
                referentiel: { type: "string" },
                rubrique: { type: "string" },
                bpu: { type: "string" },
                designation: { type: "string" },
                unite: { type: "string" },
                dqe_quantite: { type: "number" },
                pu: { type: "number" },
                part_mandataire: { type: "number" },
                part_cotraitant1: { type: "number" },
                part_cotraitant2: { type: "number" },
                quantite_releve_moe: { type: "number" },
                quantite_releve_entreprise: { type: "number" },
                quantite_retenue: { type: "number" },
                type_ligne: { type: "string", description: "SP, FO, COMMANDE ou TITRE" },
              }
            }
          }
        }
      }
    });

    if (result.status !== "success" || !result.output?.lignes) {
      setErrorMsg("Impossible d'extraire les données du fichier.");
      setStep("error");
      return;
    }

    setPreview(result.output.lignes);
    setStep("preview");
  }

  async function importData() {
    setStep("importing");
    let done = 0;
    for (const ligne of preview) {
      await base44.entities.LigneReleve.create({
        ...ligne,
        releve_id: releve.id,
        marche_id: marcheId,
        type_ligne: ligne.type_ligne || "SP",
        quantite_releve_moe: ligne.quantite_releve_moe || 0,
        quantite_releve_entreprise: ligne.quantite_releve_entreprise || 0,
        quantite_retenue: ligne.quantite_retenue || 0,
        pu: ligne.pu || 0,
      });
      done++;
      setProgress(Math.round((done / preview.length) * 100));
    }
    setStep("done");
    setTimeout(() => { onSuccess(); onClose(); }, 1500);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-800 text-base">Importer un fichier LEA</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-slate-100"><X className="w-4 h-4" /></button>
        </div>

        {step === "idle" && (
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-lg p-8 cursor-pointer hover:border-amber-400 hover:bg-amber-50 transition-all">
            <Upload className="w-8 h-8 text-slate-400 mb-2" />
            <span className="text-sm text-slate-600 font-medium">Cliquez pour sélectionner le fichier Excel LEA</span>
            <span className="text-xs text-slate-400 mt-1">Fichier .xlsx – LEA TRAVAUX – Suivi Métré & Factures</span>
            <input type="file" accept=".xlsx,.xls" className="hidden" onChange={handleFile} />
          </label>
        )}

        {(step === "uploading" || step === "parsing") && (
          <div className="flex flex-col items-center py-8 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
            <span className="text-sm text-slate-600">{step === "uploading" ? "Envoi du fichier..." : "Analyse du fichier LEA..."}</span>
          </div>
        )}

        {step === "preview" && (
          <div>
            <p className="text-sm text-slate-600 mb-3">
              <strong>{preview.length} lignes</strong> extraites du fichier. Confirmer l'import ?
            </p>
            <div className="max-h-48 overflow-auto border rounded text-xs">
              <table className="w-full">
                <thead className="bg-slate-100 sticky top-0">
                  <tr>
                    <th className="px-2 py-1 text-left">Type</th>
                    <th className="px-2 py-1 text-left">N° Art.</th>
                    <th className="px-2 py-1 text-left">Désignation</th>
                    <th className="px-2 py-1 text-right">P.U.</th>
                    <th className="px-2 py-1 text-right">Métré MOE</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.slice(0, 50).map((l, i) => (
                    <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                      <td className="px-2 py-0.5">{l.type_ligne || "SP"}</td>
                      <td className="px-2 py-0.5 font-mono">{l.num_article}</td>
                      <td className="px-2 py-0.5 max-w-[200px] truncate">{l.designation}</td>
                      <td className="px-2 py-0.5 text-right">{l.pu}</td>
                      <td className="px-2 py-0.5 text-right">{l.quantite_releve_moe}</td>
                    </tr>
                  ))}
                  {preview.length > 50 && (
                    <tr><td colSpan={5} className="px-2 py-1 text-slate-400 text-center">...{preview.length - 50} lignes supplémentaires</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" size="sm" onClick={onClose}>Annuler</Button>
              <Button size="sm" className="bg-amber-500 hover:bg-amber-600 text-white" onClick={importData}>
                Importer {preview.length} lignes
              </Button>
            </div>
          </div>
        )}

        {step === "importing" && (
          <div className="flex flex-col items-center py-8 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
            <span className="text-sm text-slate-600">Import en cours... {progress}%</span>
            <div className="w-full bg-slate-200 rounded-full h-2">
              <div className="bg-amber-500 h-2 rounded-full transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {step === "done" && (
          <div className="flex flex-col items-center py-8 gap-3">
            <CheckCircle2 className="w-10 h-10 text-green-500" />
            <span className="text-sm text-green-700 font-medium">Import terminé avec succès !</span>
          </div>
        )}

        {step === "error" && (
          <div className="text-center py-6">
            <p className="text-red-600 text-sm">{errorMsg}</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => setStep("idle")}>Réessayer</Button>
          </div>
        )}
      </div>
    </div>
  );
}