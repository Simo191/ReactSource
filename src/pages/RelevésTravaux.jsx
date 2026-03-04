import { useState } from "react";
import { useMarche } from "@/components/shared/MarcheContext";
import MarcheSelector from "@/components/shared/MarcheSelector";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import ListeReleves from "@/components/releves/ListeReleves";
import TableauLEA from "@/components/releves/TableauLEA";
import ImportLEA from "@/components/releves/ImportLEA";

export default function RelevésTravaux() {
  const { selectedMarcheId: globalMarcheId } = useMarche();
  const [selectedMarcheId, setSelectedMarcheId] = useState(globalMarcheId || "");
  const [selectedReleve, setSelectedReleve] = useState(null);
  const [showImport, setShowImport] = useState(false);

  const { data: cotraitants = [] } = useQuery({
    queryKey: ["cotraitants", selectedMarcheId],
    queryFn: () => base44.entities.Cotraitant.filter({ marche_id: selectedMarcheId }),
    enabled: !!selectedMarcheId,
  });

  return (
    <div className="flex flex-col h-[calc(100vh-90px)] space-y-0 -m-4 lg:-m-6">
      {/* Barre supérieure */}
      <div className="flex items-center gap-4 px-4 py-2 bg-white border-b border-slate-200 shrink-0">
        <div className="w-72">
          <MarcheSelector value={selectedMarcheId} onChange={(v) => { setSelectedMarcheId(v); setSelectedReleve(null); }} />
        </div>
        {selectedReleve && (
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <span className="text-slate-400">›</span>
            <span className="font-medium text-amber-700">{selectedReleve.nature || selectedReleve.numero}</span>
            <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-amber-100 text-amber-700">{selectedReleve.statut}</span>
          </div>
        )}
        {selectedReleve && (
          <Button
            size="sm"
            variant="outline"
            className="ml-auto h-7 text-xs"
            onClick={() => setShowImport(true)}
          >
            <Upload className="w-3.5 h-3.5 mr-1.5" />
            Importer fichier LEA
          </Button>
        )}
      </div>

      {!selectedMarcheId ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-400">Sélectionnez un marché pour accéder aux relevés de travaux</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex overflow-hidden">
          {/* Colonne gauche : liste relevés */}
          <div className="w-60 border-r border-slate-200 bg-white flex flex-col overflow-hidden shrink-0">
            <ListeReleves
              marcheId={selectedMarcheId}
              onSelectReleve={setSelectedReleve}
              selectedReleveId={selectedReleve?.id}
            />
          </div>

          {/* Zone centrale : Tableau LEA */}
          <div className="flex-1 flex flex-col overflow-hidden bg-white">
            <TableauLEA
              releve={selectedReleve}
              marcheId={selectedMarcheId}
              cotraitants={cotraitants}
            />
          </div>
        </div>
      )}

      {showImport && selectedReleve && (
        <ImportLEA
          releve={selectedReleve}
          marcheId={selectedMarcheId}
          onClose={() => setShowImport(false)}
          onSuccess={() => setShowImport(false)}
        />
      )}
    </div>
  );
}