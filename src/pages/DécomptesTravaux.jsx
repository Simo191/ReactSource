import { useState } from "react";
import { useMarche } from "@/components/shared/MarcheContext";
import MarcheSelector from "@/components/shared/MarcheSelector";
import { AlertCircle, Upload } from "lucide-react";
import ImportDecompteModal from "@/components/decomptes/ImportDecompteModal.jsx";
import TableauSaisie from "@/components/decomptes/TableauSaisie";
import { Button } from "@/components/ui/button";

export default function DécomptesTravaux() {
  const { selectedMarcheId: globalMarcheId } = useMarche();
  const [selectedMarcheId, setSelectedMarcheId] = useState(globalMarcheId || "");
  const [openImport, setOpenImport] = useState(false);

  return (
    <div className="flex flex-col h-[calc(100vh-90px)] -m-4 lg:-m-6">
      {/* Barre supérieure */}
      <div className="flex items-center gap-4 px-4 py-2 bg-white border-b border-slate-200 shrink-0">
        <div className="w-72">
          <MarcheSelector value={selectedMarcheId} onChange={(v) => setSelectedMarcheId(v)} />
        </div>
        {selectedMarcheId && (
          <Button
            size="sm"
            variant="outline"
            className="flex items-center gap-1.5 text-xs"
            onClick={() => setOpenImport(true)}
          >
            <Upload className="w-3.5 h-3.5" />
            Importer Excel
          </Button>
        )}
      </div>

      {!selectedMarcheId ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-400">Sélectionnez un marché pour accéder aux décomptes de travaux</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-hidden">
          <TableauSaisie marcheId={selectedMarcheId} />
        </div>
      )}

      {openImport && (
        <ImportDecompteModal
          marcheId={selectedMarcheId}
          onClose={() => setOpenImport(false)}
        />
      )}
    </div>
  );
}