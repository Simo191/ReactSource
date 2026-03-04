import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMarche } from "@/components/shared/MarcheContext";

export default function MarcheSelector({ value, onChange }) {
  const [marches, setMarches] = useState([]);
  const { selectedMarcheId } = useMarche();

  useEffect(() => {
    base44.entities.Marche.list().then(setMarches);
  }, []);

  // Utiliser la valeur du contexte global si aucune valeur locale n'est fournie
  const effectiveValue = value || selectedMarcheId || "";

  return (
    <Select value={effectiveValue} onValueChange={onChange}>
      <SelectTrigger className="w-full sm:w-72 bg-white">
        <SelectValue placeholder="Sélectionner un marché" />
      </SelectTrigger>
      <SelectContent>
        {marches.map(m => (
          <SelectItem key={m.id} value={m.id}>
            {m.objet_marche} — {m.titulaire}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}