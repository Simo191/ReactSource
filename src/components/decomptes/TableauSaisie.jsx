import { useState, useRef, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Trash2, Save, ChevronDown, ChevronRight } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const fmt = (v) =>
  v != null && v !== "" && !isNaN(v)
    ? new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v)
    : v || "";

// En-têtes des colonnes (correspond aux champs LigneDecompte)
const COLS = [
  { key: "decompte_label", label: "Décompte", w: 130, readOnly: true },
  { key: "source", label: "Source", w: 90 },
  { key: "nature_ouvrage", label: "Nature", w: 80 },
  { key: "date", label: "Date", w: 80, type: "date" },
  { key: "article", label: "Article", w: 70 },
  { key: "designation", label: "Désignation", w: 220 },
  { key: "periode", label: "Période", w: 70 },
  { key: "dqe_marche", label: "DQE Marché", w: 70 },
  { key: "referentiel", label: "Référentiel", w: 80 },
  { key: "quantite_c", label: "Qté C", w: 60, type: "number" },
  { key: "quantite_releve", label: "Qté Relevée", w: 70, type: "number" },
  { key: "commentaire", label: "Commentaire", w: 110 },
  { key: "r", label: "R", w: 50 },
  { key: "qte_cumulee", label: "Qté Cumul.", w: 70, type: "number" },
  { key: "total_qte", label: "Total Qté", w: 70, type: "number" },
  { key: "qte_globale_restante", label: "Qté Rest.", w: 70, type: "number" },
  { key: "unite", label: "Unité", w: 50 },
  { key: "pu", label: "PU (€)", w: 70, type: "number" },
  { key: "cr", label: "CR", w: 50 },
  { key: "maj", label: "Maj.", w: 50 },
  { key: "pu_ref", label: "PU Réf", w: 60 },
  { key: "montant", label: "Montant (€)", w: 90, type: "number" },
];

function EditableCell({ value, onChange, type = "text", readOnly = false, className = "" }) {
  const [editing, setEditing] = useState(false);
  const [local, setLocal] = useState(value);
  const ref = useRef();

  const start = () => {
    if (readOnly) return;
    setLocal(value);
    setEditing(true);
    setTimeout(() => ref.current?.select(), 0);
  };

  const commit = () => {
    setEditing(false);
    const val = type === "number" ? (local === "" ? 0 : parseFloat(local) || 0) : local;
    if (val !== value) onChange(val);
  };

  if (editing) {
    return (
      <input
        ref={ref}
        type={type === "number" ? "number" : type === "date" ? "date" : "text"}
        value={local ?? ""}
        onChange={e => setLocal(e.target.value)}
        onBlur={commit}
        onKeyDown={e => { if (e.key === "Enter") commit(); if (e.key === "Escape") { setEditing(false); } }}
        className={`w-full h-full px-1 py-0.5 text-xs border border-blue-400 outline-none bg-blue-50 ${className}`}
        style={{ minWidth: 0 }}
        autoFocus
      />
    );
  }

  const display = type === "number" ? fmt(value) : value || "";
  const isNeg = type === "number" && value < 0;
  const isPos = type === "number" && value > 0 && ["montant", "quantite_releve"].includes("");

  return (
    <div
      onDoubleClick={start}
      onClick={start}
      className={`w-full h-full px-1 py-0.5 text-xs cursor-default select-none overflow-hidden whitespace-nowrap truncate ${readOnly ? "text-slate-500 bg-slate-50" : "hover:bg-amber-50/60"} ${isNeg ? "text-red-600" : ""} ${className}`}
      title={display}
    >
      {display}
    </div>
  );
}

function GroupRow({ label, montant, level = 0, collapsed, onToggle, color = "bg-slate-100" }) {
  return (
    <tr className={`${color} font-semibold`}>
      <td
        colSpan={21}
        className="px-2 py-1 text-xs cursor-pointer select-none"
        style={{ paddingLeft: 8 + level * 12 }}
        onClick={onToggle}
      >
        <span className="inline-flex items-center gap-1">
          {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          {label}
        </span>
      </td>
      <td className="px-1 py-1 text-xs text-right font-mono whitespace-nowrap">
        {montant != null ? fmt(montant) : ""}
      </td>
    </tr>
  );
}

function ResizableHeader({ col, width, onResize }) {
  const startX = useRef(null);
  const startW = useRef(null);

  const onMouseDown = (e) => {
    startX.current = e.clientX;
    startW.current = width;
    e.preventDefault();

    const onMove = (ev) => {
      const delta = ev.clientX - startX.current;
      onResize(Math.max(40, startW.current + delta));
    };
    const onUp = () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  };

  return (
    <th
      style={{ width, minWidth: width }}
      className="relative px-1 py-1.5 text-left font-semibold border-r border-white/10 whitespace-nowrap overflow-hidden"
    >
      <span className="truncate block pr-2">{col.label}</span>
      <div
        onMouseDown={onMouseDown}
        className="absolute top-0 right-0 h-full w-2 cursor-col-resize hover:bg-amber-400/60 flex items-center justify-center"
      >
        <div className="w-0.5 h-4 bg-white/30 rounded" />
      </div>
    </th>
  );
}

export default function TableauSaisie({ marcheId }) {
  const queryClient = useQueryClient();
  const [collapsed, setCollapsed] = useState({});
  const [pendingChanges, setPendingChanges] = useState({});
  const [saving, setSaving] = useState(false);
  const [colWidths, setColWidths] = useState(() => Object.fromEntries(COLS.map(c => [c.key, c.w])));

  const handleResize = (key, w) => setColWidths(prev => ({ ...prev, [key]: w }));

  const { data: decomptes = [] } = useQuery({
    queryKey: ["decomptes", marcheId],
    queryFn: () => base44.entities.DecompteTravaux.filter({ marche_id: marcheId }),
    enabled: !!marcheId,
  });

  const { data: releves = [] } = useQuery({
    queryKey: ["releves", marcheId],
    queryFn: () => base44.entities.RelevesTravaux.filter({ marche_id: marcheId }),
    enabled: !!marcheId,
  });

  const { data: lignes = [] } = useQuery({
    queryKey: ["lignes_decompte", marcheId],
    queryFn: () => base44.entities.LigneDecompte.filter({ marche_id: marcheId }),
    enabled: !!marcheId,
  });

  const addLigneMutation = useMutation({
    mutationFn: (data) => base44.entities.LigneDecompte.create(data),
    onSuccess: () => queryClient.invalidateQueries(["lignes_decompte", marcheId]),
  });

  const deleteLigneMutation = useMutation({
    mutationFn: (id) => base44.entities.LigneDecompte.delete(id),
    onSuccess: () => queryClient.invalidateQueries(["lignes_decompte", marcheId]),
  });

  // Grouper : PDM > Source > Décompte > Lignes
  const decompteMap = Object.fromEntries(decomptes.map(d => [d.id, d]));
  const releveMap = Object.fromEntries(releves.map(r => [r.id, r]));

  // group by releve_id > source > decompte_id
  const grouped = {};
  lignes.forEach(l => {
    const rid = l.releve_id || "__no_releve__";
    const src = l.source || "__no_source__";
    const did = l.decompte_id || "__no_decompte__";
    if (!grouped[rid]) grouped[rid] = {};
    if (!grouped[rid][src]) grouped[rid][src] = {};
    if (!grouped[rid][src][did]) grouped[rid][src][did] = [];
    grouped[rid][src][did].push(l);
  });

  const toggle = (key) => setCollapsed(c => ({ ...c, [key]: !c[key] }));

  const handleCellChange = (ligneId, field, val) => {
    setPendingChanges(prev => ({
      ...prev,
      [ligneId]: { ...(prev[ligneId] || {}), [field]: val },
    }));
  };

  const saveAll = async () => {
    setSaving(true);
    await Promise.all(
      Object.entries(pendingChanges).map(([id, changes]) =>
        base44.entities.LigneDecompte.update(id, changes)
      )
    );
    setPendingChanges({});
    queryClient.invalidateQueries(["lignes_decompte", marcheId]);
    setSaving(false);
  };

  const addLigne = (decompteId, releveId, source) => {
    addLigneMutation.mutate({
      marche_id: marcheId,
      decompte_id: decompteId,
      releve_id: releveId,
      source,
      designation: "",
      montant: 0,
    });
  };

  const hasPending = Object.keys(pendingChanges).length > 0;

  // Totaux globaux
  const totalMontant = lignes.reduce((s, l) => s + (l.montant || 0), 0);

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 bg-white border-b border-slate-200 shrink-0">
        <span className="text-xs text-slate-500">
          {lignes.length} ligne(s) — Double-clic pour éditer une cellule
        </span>
        <div className="flex gap-2">
          {hasPending && (
            <button
              onClick={saveAll}
              disabled={saving}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-medium rounded-lg"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? "Enregistrement…" : `Enregistrer (${Object.keys(pendingChanges).length})`}
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <table className="border-collapse text-xs" style={{ minWidth: COLS.reduce((s, c) => s + c.w, 0) + 40 }}>
          <thead className="sticky top-0 z-20">
            <tr className="bg-[#1e293b] text-white">
              {COLS.map(col => (
                <ResizableHeader
                  key={col.key}
                  col={col}
                  width={colWidths[col.key]}
                  onResize={(w) => handleResize(col.key, w)}
                />
              ))}
              <th className="px-1 py-1.5 w-16 text-center border-r border-white/10">Actions</th>
            </tr>
          </thead>

          <tbody>
            {Object.entries(grouped).map(([rid, sourcesMap]) => {
              const releve = releveMap[rid];
              const releveLabel = releve ? `PDM - ${releve.numero || releve.nature || rid}` : `PDM ${rid}`;
              const releveMontant = Object.values(sourcesMap).flatMap(s => Object.values(s).flat()).reduce((s, l) => s + (l.montant || 0), 0);
              const ridCollapsed = collapsed[`r_${rid}`];

              return [
                <GroupRow
                  key={`r_${rid}`}
                  label={releveLabel}
                  montant={releveMontant}
                  level={0}
                  collapsed={ridCollapsed}
                  onToggle={() => toggle(`r_${rid}`)}
                  color="bg-[#d9e1f2] text-slate-800"
                />,
                ...(!ridCollapsed ? Object.entries(sourcesMap).flatMap(([src, decomptesMap]) => {
                  const srcLabel = src === "__no_source__" ? "(sans source)" : src;
                  const srcMontant = Object.values(decomptesMap).flat().reduce((s, l) => s + (l.montant || 0), 0);
                  const srcCollapsed = collapsed[`s_${rid}_${src}`];

                  return [
                    <GroupRow
                      key={`s_${rid}_${src}`}
                      label={srcLabel}
                      montant={srcMontant}
                      level={1}
                      collapsed={srcCollapsed}
                      onToggle={() => toggle(`s_${rid}_${src}`)}
                      color="bg-[#fff2cc] text-slate-700"
                    />,
                    ...(!srcCollapsed ? Object.entries(decomptesMap).flatMap(([did, rows]) => {
                      const dec = decompteMap[did];
                      const decLabel = dec ? dec.designation : did;
                      const decMontant = rows.reduce((s, l) => s + (l.montant || 0), 0);
                      const decCollapsed = collapsed[`d_${did}`];

                      return [
                        <GroupRow
                          key={`d_${did}`}
                          label={decLabel}
                          montant={decMontant}
                          level={2}
                          collapsed={decCollapsed}
                          onToggle={() => toggle(`d_${did}`)}
                          color="bg-slate-50 text-slate-600"
                        />,
                        ...(!decCollapsed ? rows.map((ligne, li) => {
                          const pending = pendingChanges[ligne.id] || {};
                          const merged = { ...ligne, ...pending };
                          const isModified = !!pendingChanges[ligne.id];
                          return (
                            <tr
                              key={ligne.id}
                              className={`border-b border-slate-100 hover:bg-amber-50/30 ${isModified ? "bg-yellow-50" : li % 2 === 0 ? "bg-white" : "bg-slate-50/40"}`}
                            >
                              {COLS.map(col => (
                                <td key={col.key} style={{ width: colWidths[col.key], minWidth: colWidths[col.key] }} className="border-r border-slate-100 p-0 h-6">
                                  <EditableCell
                                    value={col.key === "decompte_label" ? decLabel : merged[col.key]}
                                    onChange={val => handleCellChange(ligne.id, col.key, val)}
                                    type={col.type || "text"}
                                    readOnly={col.readOnly}
                                  />
                                </td>
                              ))}
                              <td className="w-16 p-0 text-center border-r border-slate-100">
                                <button
                                  onClick={() => deleteLigneMutation.mutate(ligne.id)}
                                  className="p-1 text-red-400 hover:text-red-600"
                                  title="Supprimer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </td>
                            </tr>
                          );
                        }) : []),
                        // Bouton ajouter ligne dans ce décompte
                        ...(!decCollapsed ? [
                          <tr key={`add_${did}`}>
                            <td colSpan={COLS.length + 1} className="py-0.5 px-3">
                              <button
                                onClick={() => addLigne(did, rid === "__no_releve__" ? "" : rid, src === "__no_source__" ? "" : src)}
                                className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-700"
                              >
                                <Plus className="w-3 h-3" /> Ajouter une ligne
                              </button>
                            </td>
                          </tr>
                        ] : []),
                      ];
                    }) : []),
                  ];
                }) : []),
              ];
            })}

            {/* Ligne totale */}
            {lignes.length > 0 && (
              <tr className="bg-[#1e293b] text-white font-bold sticky bottom-0">
                <td colSpan={COLS.length} className="px-2 py-1.5 text-xs">TOTAL GÉNÉRAL</td>
                <td className="px-2 py-1.5 text-xs text-right font-mono">{fmt(totalMontant)}</td>
              </tr>
            )}

            {lignes.length === 0 && (
              <tr>
                <td colSpan={COLS.length + 1} className="py-16 text-center text-slate-400 text-sm">
                  Aucune ligne — importez un fichier Excel ou ajoutez des lignes manuellement.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}