import { createContext, useContext, useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";

const MarcheContext = createContext(null);

export function MarcheProvider({ children }) {
  const [selectedMarcheId, setSelectedMarcheId] = useState(() => {
    return localStorage.getItem("selectedMarcheId") || "";
  });
  const [selectedMarche, setSelectedMarche] = useState(null);

  // Charger le marché depuis l'API au démarrage
  useEffect(() => {
    const savedId = localStorage.getItem("selectedMarcheId");
    if (savedId) {
      base44.entities.Marche.list().then(marches => {
        const found = marches.find(m => m.id === savedId);
        if (found) setSelectedMarche(found);
      });
    }
  }, []);

  function selectMarche(id, marche = null) {
    setSelectedMarcheId(id);
    setSelectedMarche(marche);
    if (id) {
      localStorage.setItem("selectedMarcheId", id);
    } else {
      localStorage.removeItem("selectedMarcheId");
    }
  }

  return (
    <MarcheContext.Provider value={{ selectedMarcheId, selectedMarche, selectMarche, setSelectedMarche }}>
      {children}
    </MarcheContext.Provider>
  );
}

export function useMarche() {
  return useContext(MarcheContext);
}