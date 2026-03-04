import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Plus, Search, Pencil, Trash2, FileText, TrendingUp, DollarSign, FileSpreadsheet, FolderOpen, LayoutGrid, BarChart3, Link2, GripVertical, X, LayoutList, TableProperties } from "lucide-react";
import { useMarche } from "@/components/shared/MarcheContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import PageHeader from "@/components/shared/PageHeader";
import { formatCurrency } from "@/components/shared/FormatCurrency";
import { NotificationService } from "@/components/notifications/NotificationService";
import RapportsAvances from "@/components/marches/RapportsAvances.jsx";
import ImportDGDModal from "@/components/marches/ImportDGDModal.jsx";
import ProjetCard from "@/components/marches/ProjetCard.jsx";
import MarchesDuProjet from "@/components/marches/MarchesDuProjet.jsx";
import ProjetListView from "@/components/marches/ProjetListView.jsx";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";

const EMPTY_MARCHE = {
  objet_marche: "", titulaire: "", cps_numero: "", maitre_ouvrage: "",
  mandataire: "", emplacement_travaux: "", numero_erp: "", numero_ctc: "", numero_ctr: "",
  numero_compte: "", type_decompte: "Décompte Général", type_reception: "Réception",
  type_commande: "Commande", type_groupement: "", statut: "En préparation",
  taux_tva: 0.2, dg_sur_table: false,
  date_notification: "", date_achevement: "", date_procedure_reception: "",
  date_notification_reception: "", date_levee_reserves: "", date_reception_pdf: "",
  projet_id: "",
};

const EMPTY_PROJET = {
  nom: "", description: "", maitre_ouvrage: "", emplacement: "",
  date_debut: "", date_fin_prevue: "", statut: "En cours", budget_global: 0,
};

const statutColor = {
  "Clôturé": "bg-green-100 text-green-700 border-green-300",
  "En cours": "bg-blue-100 text-blue-700 border-blue-300",
  "Notifié": "bg-amber-100 text-amber-700 border-amber-300",
  "Accepté": "bg-purple-100 text-purple-700 border-purple-300",
  "En préparation": "bg-slate-100 text-slate-600 border-slate-300",
};

export default function Marches() {
  const { selectedMarcheId, selectMarche } = useMarche();
  const [projets, setProjets] = useState([]);
  const [marches, setMarches] = useState([]);
  const [masseInitiales, setMasseInitiales] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("projets");
  const [selectedProjet, setSelectedProjet] = useState(null);
  const [highlightedProjetId, setHighlightedProjetId] = useState(null);
  const [projetViewMode, setProjetViewMode] = useState("cards"); // "cards" | "list"
  const [isDragging, setIsDragging] = useState(false);

  // Dialogs
  const [marcheDialog, setMarcheDialog] = useState(false);
  const [marcheForm, setMarcheForm] = useState(EMPTY_MARCHE);
  const [marcheEditId, setMarcheEditId] = useState(null);

  const [projetDialog, setProjetDialog] = useState(false);
  const [projetForm, setProjetForm] = useState(EMPTY_PROJET);
  const [projetEditId, setProjetEditId] = useState(null);

  // Rattachement rapide
  const [rattachDialog, setRattachDialog] = useState(false);
  const [rattachMarche, setRattachMarche] = useState(null);
  const [rattachProjetId, setRattachProjetId] = useState("");

  const [importOpen, setImportOpen] = useState(false);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    const [projetsData, marchesData, masseData] = await Promise.all([
      base44.entities.Projet.list("-created_date"),
      base44.entities.Marche.list("-created_date"),
      base44.entities.MasseInitiale.list(),
    ]);
    setProjets(projetsData);
    setMarches(marchesData);

    const masseByMarche = {};
    masseData.forEach(m => {
      if (!masseByMarche[m.marche_id]) masseByMarche[m.marche_id] = [];
      masseByMarche[m.marche_id].push(m);
    });
    setMasseInitiales(masseByMarche);

    const savedId = localStorage.getItem("selectedMarcheId");
    if (savedId) {
      const found = marchesData.find(m => m.id === savedId);
      if (found) selectMarche(savedId, found);
    }
    setLoading(false);
  }

  // --- Projet CRUD ---
  function openNewProjet() { setProjetForm(EMPTY_PROJET); setProjetEditId(null); setProjetDialog(true); }
  function openEditProjet(p) { setProjetForm({ ...EMPTY_PROJET, ...p }); setProjetEditId(p.id); setProjetDialog(true); }
  async function saveProjet() {
    if (projetEditId) await base44.entities.Projet.update(projetEditId, projetForm);
    else await base44.entities.Projet.create(projetForm);
    setProjetDialog(false);
    loadData();
  }
  async function deleteProjet(id) {
    if (confirm("Supprimer ce projet ? Les marchés associés ne seront pas supprimés.")) {
      await base44.entities.Projet.delete(id);
      if (selectedProjet?.id === id) setSelectedProjet(null);
      loadData();
    }
  }

  // --- Marché CRUD ---
  function openNewMarche(projetId = "") { setMarcheForm({ ...EMPTY_MARCHE, projet_id: projetId }); setMarcheEditId(null); setMarcheDialog(true); }
  function openEditMarche(m) { setMarcheForm({ ...EMPTY_MARCHE, ...m }); setMarcheEditId(m.id); setMarcheDialog(true); }
  async function saveMarche() {
    if (marcheEditId) {
      const old = marches.find(m => m.id === marcheEditId);
      await base44.entities.Marche.update(marcheEditId, marcheForm);
      if (old && old.statut !== marcheForm.statut)
        await NotificationService.notifyStatusChange({ ...marcheForm, id: marcheEditId }, old.statut, marcheForm.statut);
    } else {
      await base44.entities.Marche.create(marcheForm);
    }
    setMarcheDialog(false);
    loadData();
  }
  async function deleteMarche(id) {
    if (confirm("Supprimer ce marché ?")) { await base44.entities.Marche.delete(id); loadData(); }
  }

  // --- Rattachement ---
  function openRattach(marche) { setRattachMarche(marche); setRattachProjetId(marche.projet_id || ""); setRattachDialog(true); }
  async function saveRattach() {
    await base44.entities.Marche.update(rattachMarche.id, { ...rattachMarche, projet_id: rattachProjetId });
    setRattachDialog(false);
    loadData();
  }

  // --- Drag & Drop ---
  async function onDragEnd(result) {
    setIsDragging(false);
    if (!result.destination) return;
    const { draggableId, destination } = result;
    const projetId = destination.droppableId === "orphans" ? "" : destination.droppableId;
    const marche = marches.find(m => m.id === draggableId);
    if (!marche || marche.projet_id === projetId) return;
    await base44.entities.Marche.update(draggableId, { ...marche, projet_id: projetId });
    loadData();
  }

  // Helpers
  const getMarchesOfProjet = (projetId) => marches.filter(m => m.projet_id === projetId);
  const getMasseTotal = (projetId) => getMarchesOfProjet(projetId)
    .reduce((sum, m) => sum + (masseInitiales[m.id] || []).reduce((s, mi) => s + (mi.montant_ht || 0), 0), 0);
  const marchesOrphans = marches.filter(m => !m.projet_id);

  const filteredProjets = projets.filter(p =>
    [p.nom, p.maitre_ouvrage, p.description].some(v => (v || "").toLowerCase().includes(search.toLowerCase()))
  );
  const filteredMarches = marches.filter(m =>
    [m.objet_marche, m.titulaire, m.cps_numero].some(v => (v || "").toLowerCase().includes(search.toLowerCase()))
  );

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <PageHeader title="Projets & Marchés" description="Gérer vos projets et marchés de travaux">
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setImportOpen(true)} className="border-amber-300 text-amber-700 hover:bg-amber-50">
            <FileSpreadsheet className="w-4 h-4 mr-2" /> Importer DGD
          </Button>
          <Button variant="outline" onClick={openNewProjet} className="border-slate-300">
            <FolderOpen className="w-4 h-4 mr-2" /> Nouveau Projet
          </Button>
          <Button onClick={() => openNewMarche()} className="bg-amber-500 hover:bg-amber-600 text-white">
            <Plus className="w-4 h-4 mr-2" /> Nouveau Marché
          </Button>
        </div>
      </PageHeader>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-slate-500 flex items-center gap-1.5"><FolderOpen className="w-4 h-4" />Projets</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{projets.length}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-slate-500 flex items-center gap-1.5"><FileText className="w-4 h-4" />Marchés</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{marches.length}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-slate-500 flex items-center gap-1.5"><TrendingUp className="w-4 h-4" />En Cours</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-blue-600">{marches.filter(m => m.statut === "En cours").length}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-slate-500 flex items-center gap-1.5"><DollarSign className="w-4 h-4" />Budget Total</CardTitle></CardHeader><CardContent><div className="text-xl font-bold text-amber-600">{formatCurrency(marches.reduce((s, m) => s + (masseInitiales[m.id] || []).reduce((ss, mi) => ss + (mi.montant_ht || 0), 0), 0))}</div></CardContent></Card>
      </div>

      <Tabs value={activeTab} onValueChange={v => { setActiveTab(v); setSelectedProjet(null); }}>
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <TabsList>
            <TabsTrigger value="projets"><FolderOpen className="w-4 h-4 mr-1.5" />Projets</TabsTrigger>
            <TabsTrigger value="tous"><LayoutGrid className="w-4 h-4 mr-1.5" />Tous les Marchés</TabsTrigger>
            <TabsTrigger value="rapports"><BarChart3 className="w-4 h-4 mr-1.5" />Rapports</TabsTrigger>
          </TabsList>
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input placeholder="Rechercher…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
        </div>

        {/* ===== ONGLET PROJETS ===== */}
        <TabsContent value="projets" className="mt-0">
          {!selectedProjet && (
            <div className="flex justify-end mb-3">
              <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
                <button
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${projetViewMode === "cards" ? "bg-amber-500 text-white" : "text-slate-500 hover:bg-slate-50"}`}
                  onClick={() => setProjetViewMode("cards")}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Cartes
                </button>
                <button
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${projetViewMode === "list" ? "bg-amber-500 text-white" : "text-slate-500 hover:bg-slate-50"}`}
                  onClick={() => setProjetViewMode("list")}
                >
                  <TableProperties className="w-3.5 h-3.5" /> Tableau
                </button>
              </div>
            </div>
          )}
          {selectedProjet ? (
            <MarchesDuProjet
              projet={selectedProjet}
              marches={getMarchesOfProjet(selectedProjet.id)}
              masseInitiales={masseInitiales}
              onBack={() => setSelectedProjet(null)}
              onNewMarche={() => openNewMarche(selectedProjet.id)}
              onEditMarche={openEditMarche}
              onDeleteMarche={deleteMarche}
              onImportDGD={() => setImportOpen(true)}
            />
          ) : projetViewMode === "list" ? (
            filteredProjets.length === 0 ? (
              <div className="py-14 text-center text-slate-400">
                <FolderOpen className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                <p className="mb-4">Aucun projet.</p>
                <Button onClick={openNewProjet} className="bg-amber-500 hover:bg-amber-600 text-white"><Plus className="w-4 h-4 mr-2" /> Créer un projet</Button>
              </div>
            ) : (
              <ProjetListView
                projets={filteredProjets}
                marches={marches}
                masseInitiales={masseInitiales}
                selectedMarcheId={selectedMarcheId}
                onSelectMarche={(id, m) => selectMarche(id, m)}
                onEditProjet={openEditProjet}
                onDeleteProjet={deleteProjet}
                onEditMarche={openEditMarche}
                onDeleteMarche={deleteMarche}
                onRattach={openRattach}
                onNewMarche={openNewMarche}
                onOpenProjet={(p) => { setHighlightedProjetId(p.id); setSelectedProjet(p); }}
              />
            )
          ) : (
            <DragDropContext onDragStart={() => setIsDragging(true)} onDragEnd={onDragEnd}>
              {/* Indication glisser */}
              {isDragging && (
                <div className="mb-4 p-3 bg-amber-50 border border-amber-300 rounded-lg text-sm text-amber-700 text-center">
                  Glissez le marché vers un projet pour le rattacher
                </div>
              )}

              {/* Grille de projets (zones de dépôt) */}
              {filteredProjets.length === 0 ? (
                <Card>
                  <CardContent className="py-14 text-center">
                    <FolderOpen className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                    <p className="text-slate-500 mb-4">Aucun projet. Créez votre premier projet pour regrouper vos marchés.</p>
                    <Button onClick={openNewProjet} className="bg-amber-500 hover:bg-amber-600 text-white">
                      <Plus className="w-4 h-4 mr-2" /> Créer un projet
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredProjets.map(projet => (
                    <Droppable key={projet.id} droppableId={projet.id}>
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.droppableProps}
                          className={`rounded-xl transition-all ${snapshot.isDraggingOver ? "ring-2 ring-amber-400 bg-amber-50/50" : ""}`}
                        >
                          <ProjetCard
                            projet={projet}
                            marcheCount={getMarchesOfProjet(projet.id).length}
                            totalBudget={getMasseTotal(projet.id)}
                            selected={highlightedProjetId === projet.id}
                            onClick={() => setHighlightedProjetId(highlightedProjetId === projet.id ? null : projet.id)}
                            onDoubleClick={() => { setHighlightedProjetId(projet.id); setSelectedProjet(projet); }}
                            onEdit={() => openEditProjet(projet)}
                            onDelete={() => deleteProjet(projet.id)}
                          />
                          {provided.placeholder}
                        </div>
                      )}
                    </Droppable>
                  ))}
                </div>
              )}

              {/* Marchés orphelins — zone de dépôt + bouton rattacher */}
              {marchesOrphans.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-sm font-semibold text-slate-500 mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Marchés non rattachés à un projet ({marchesOrphans.length})
                    <span className="text-xs font-normal text-slate-400 ml-1">— Glissez vers un projet ou cliquez sur <Link2 className="w-3 h-3 inline" /></span>
                  </h3>
                  <Droppable droppableId="orphans" direction="horizontal">
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 min-h-[80px] p-2 rounded-xl border-2 border-dashed transition-all ${snapshot.isDraggingOver ? "border-amber-400 bg-amber-50" : "border-slate-200"}`}
                      >
                        {marchesOrphans
                          .filter(m => [m.objet_marche, m.titulaire].some(v => (v || "").toLowerCase().includes(search.toLowerCase())))
                          .map((marche, index) => {
                            const masseTotal = (masseInitiales[marche.id] || []).reduce((s, mi) => s + (mi.montant_ht || 0), 0);
                            const isSelected = selectedMarcheId === marche.id;
                            return (
                              <Draggable key={marche.id} draggableId={marche.id} index={index}>
                                {(provided, snapshot) => (
                                  <div
                                    ref={provided.innerRef}
                                    {...provided.draggableProps}
                                    className={`rounded-xl ${snapshot.isDragging ? "opacity-80 rotate-1 shadow-xl" : ""}`}
                                  >
                                    <Card
                                      className={`cursor-pointer hover:shadow-md transition-all ${isSelected ? "ring-2 ring-amber-500" : ""}`}
                                      onClick={() => selectMarche(isSelected ? "" : marche.id, isSelected ? null : marche)}
                                    >
                                      <CardHeader className="pb-2">
                                        <div className="flex justify-between items-start gap-2">
                                          <div className="flex items-center gap-2 flex-1 min-w-0">
                                            <div {...provided.dragHandleProps} className="shrink-0 text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing" onClick={e => e.stopPropagation()}>
                                              <GripVertical className="w-4 h-4" />
                                            </div>
                                            <CardTitle className="text-sm line-clamp-2">{marche.objet_marche}</CardTitle>
                                          </div>
                                          {isSelected && <span className="text-xs bg-amber-500 text-white px-2 py-0.5 rounded-full shrink-0">Actif</span>}
                                        </div>
                                        <p className="text-xs text-slate-400 pl-6">{marche.titulaire}</p>
                                      </CardHeader>
                                      <CardContent className="pt-0">
                                        <div className="flex items-center justify-between text-xs mb-2">
                                          <Badge variant="outline" className={`${statutColor[marche.statut] || statutColor["En préparation"]} border text-xs`}>{marche.statut || "En préparation"}</Badge>
                                          {masseTotal > 0 && <span className="font-semibold text-slate-700">{formatCurrency(masseTotal)}</span>}
                                        </div>
                                        <div className="flex gap-1 pt-2 border-t">
                                          <Button
                                            variant="outline" size="sm"
                                            className="flex-1 text-xs h-7 border-amber-300 text-amber-700 hover:bg-amber-50"
                                            onClick={e => { e.stopPropagation(); openRattach(marche); }}
                                          >
                                            <Link2 className="w-3 h-3 mr-1" /> Rattacher
                                          </Button>
                                          <Link to={createPageUrl("RecapDG") + `?marcheId=${marche.id}`}>
                                            <Button variant="outline" size="sm" className="text-xs h-7" onClick={e => e.stopPropagation()}>
                                              <FileText className="w-3 h-3" />
                                            </Button>
                                          </Link>
                                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={e => { e.stopPropagation(); openEditMarche(marche); }}><Pencil className="w-3.5 h-3.5" /></Button>
                                          <Button variant="ghost" size="icon" className="h-7 w-7 text-red-400" onClick={e => { e.stopPropagation(); deleteMarche(marche.id); }}><Trash2 className="w-3.5 h-3.5" /></Button>
                                        </div>
                                      </CardContent>
                                    </Card>
                                  </div>
                                )}
                              </Draggable>
                            );
                          })}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </div>
              )}
            </DragDropContext>
          )}
        </TabsContent>

        {/* ===== ONGLET TOUS LES MARCHÉS ===== */}
        <TabsContent value="tous" className="mt-0">
          {filteredMarches.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-slate-400"><FileText className="w-10 h-10 mx-auto mb-3 text-slate-300" /><p>Aucun marché trouvé</p></CardContent></Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredMarches.map(marche => {
                const masseTotal = (masseInitiales[marche.id] || []).reduce((s, mi) => s + (mi.montant_ht || 0), 0);
                const isSelected = selectedMarcheId === marche.id;
                const projet = projets.find(p => p.id === marche.projet_id);
                return (
                  <Card key={marche.id}
                    className={`cursor-pointer hover:shadow-lg transition-all ${isSelected ? "ring-2 ring-amber-500 shadow-lg shadow-amber-100" : ""}`}
                    onClick={() => selectMarche(isSelected ? "" : marche.id, isSelected ? null : marche)}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          {projet && <p className="text-xs text-amber-600 font-medium mb-1"><FolderOpen className="w-3 h-3 inline mr-1" />{projet.nom}</p>}
                          <CardTitle className="text-sm line-clamp-2">{marche.objet_marche}</CardTitle>
                          <p className="text-xs text-slate-400 mt-0.5">{marche.titulaire}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          {isSelected && <span className="text-xs bg-amber-500 text-white px-2 py-0.5 rounded-full">Actif</span>}
                          <Badge variant="outline" className="text-xs">{marche.statut || "En préparation"}</Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0 space-y-2 text-xs">
                      {masseTotal > 0 && <div className="flex justify-between border-t pt-2"><span className="text-slate-400">Masse initiale</span><span className="font-semibold">{formatCurrency(masseTotal)}</span></div>}
                      <div className="flex gap-1 pt-1 border-t">
                        {!marche.projet_id && (
                          <Button variant="outline" size="sm" className="flex-1 h-7 text-xs border-amber-300 text-amber-700 hover:bg-amber-50" onClick={e => { e.stopPropagation(); openRattach(marche); }}>
                            <Link2 className="w-3 h-3 mr-1" /> Rattacher
                          </Button>
                        )}
                        <Link to={createPageUrl("RecapDG") + `?marcheId=${marche.id}`} className={!marche.projet_id ? "" : "flex-1"}>
                          <Button variant="outline" size="sm" className="w-full h-7 text-xs" onClick={e => e.stopPropagation()}><FileText className="w-3 h-3 mr-1" />DG</Button>
                        </Link>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={e => { e.stopPropagation(); openEditMarche(marche); }}><Pencil className="w-3.5 h-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-red-400" onClick={e => { e.stopPropagation(); deleteMarche(marche.id); }}><Trash2 className="w-3.5 h-3.5" /></Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* RAPPORTS */}
        <TabsContent value="rapports" className="mt-0">
          <RapportsAvances marches={marches} />
        </TabsContent>
      </Tabs>

      <ImportDGDModal open={importOpen} onClose={() => setImportOpen(false)} onSuccess={() => { setImportOpen(false); loadData(); }} />

      {/* Dialog Rattachement rapide */}
      <Dialog open={rattachDialog} onOpenChange={setRattachDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Link2 className="w-4 h-4 text-amber-500" />Rattacher à un projet</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-500 mt-2">Marché : <span className="font-medium text-slate-700">{rattachMarche?.objet_marche}</span></p>
          <div className="mt-4">
            <Label>Projet</Label>
            <Select value={rattachProjetId} onValueChange={setRattachProjetId}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Sélectionner un projet…" /></SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>Aucun (marché indépendant)</SelectItem>
                {projets.map(p => <SelectItem key={p.id} value={p.id}>{p.nom}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setRattachDialog(false)}>Annuler</Button>
            <Button onClick={saveRattach} className="bg-amber-500 hover:bg-amber-600 text-white">Confirmer</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Projet */}
      <Dialog open={projetDialog} onOpenChange={setProjetDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{projetEditId ? "Modifier le projet" : "Nouveau projet"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div className="sm:col-span-2">
              <Label>Nom du Projet *</Label>
              <Input value={projetForm.nom} onChange={e => setProjetForm({...projetForm, nom: e.target.value})} />
            </div>
            <div className="sm:col-span-2">
              <Label>Description</Label>
              <Input value={projetForm.description} onChange={e => setProjetForm({...projetForm, description: e.target.value})} />
            </div>
            <div>
              <Label>Maître d'Ouvrage</Label>
              <Input value={projetForm.maitre_ouvrage} onChange={e => setProjetForm({...projetForm, maitre_ouvrage: e.target.value})} />
            </div>
            <div>
              <Label>Emplacement</Label>
              <Input value={projetForm.emplacement} onChange={e => setProjetForm({...projetForm, emplacement: e.target.value})} />
            </div>
            <div>
              <Label>Date début</Label>
              <Input type="date" value={projetForm.date_debut} onChange={e => setProjetForm({...projetForm, date_debut: e.target.value})} />
            </div>
            <div>
              <Label>Date fin prévue</Label>
              <Input type="date" value={projetForm.date_fin_prevue} onChange={e => setProjetForm({...projetForm, date_fin_prevue: e.target.value})} />
            </div>
            <div>
              <Label>Statut</Label>
              <Select value={projetForm.statut} onValueChange={v => setProjetForm({...projetForm, statut: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["En préparation", "En cours", "Terminé", "Suspendu"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Budget global (€)</Label>
              <Input type="number" value={projetForm.budget_global} onChange={e => setProjetForm({...projetForm, budget_global: parseFloat(e.target.value) || 0})} />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setProjetDialog(false)}>Annuler</Button>
            <Button onClick={saveProjet} className="bg-amber-500 hover:bg-amber-600 text-white" disabled={!projetForm.nom}>
              {projetEditId ? "Mettre à jour" : "Créer"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Marché */}
      <Dialog open={marcheDialog} onOpenChange={setMarcheDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{marcheEditId ? "Modifier le marché" : "Nouveau marché"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div className="sm:col-span-2">
              <Label>Projet</Label>
              <Select value={marcheForm.projet_id || ""} onValueChange={v => setMarcheForm({...marcheForm, projet_id: v})}>
                <SelectTrigger><SelectValue placeholder="Aucun projet (marché indépendant)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>Aucun projet</SelectItem>
                  {projets.map(p => <SelectItem key={p.id} value={p.id}>{p.nom}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label>Objet du Marché *</Label>
              <Input value={marcheForm.objet_marche} onChange={e => setMarcheForm({...marcheForm, objet_marche: e.target.value})} />
            </div>
            <div>
              <Label>Titulaire *</Label>
              <Input value={marcheForm.titulaire} onChange={e => setMarcheForm({...marcheForm, titulaire: e.target.value})} />
            </div>
            <div>
              <Label>Maître d'Ouvrage</Label>
              <Input value={marcheForm.maitre_ouvrage} onChange={e => setMarcheForm({...marcheForm, maitre_ouvrage: e.target.value})} />
            </div>
            <div>
              <Label>CPS n°</Label>
              <Input value={marcheForm.cps_numero} onChange={e => setMarcheForm({...marcheForm, cps_numero: e.target.value})} />
            </div>
            <div>
              <Label>Mandataire</Label>
              <Input value={marcheForm.mandataire} onChange={e => setMarcheForm({...marcheForm, mandataire: e.target.value})} />
            </div>
            <div>
              <Label>N° ERP</Label>
              <Input value={marcheForm.numero_erp} onChange={e => setMarcheForm({...marcheForm, numero_erp: e.target.value})} />
            </div>
            <div>
              <Label>N° CTC</Label>
              <Input value={marcheForm.numero_ctc} onChange={e => setMarcheForm({...marcheForm, numero_ctc: e.target.value})} />
            </div>
            <div>
              <Label>N° CTR</Label>
              <Input value={marcheForm.numero_ctr} onChange={e => setMarcheForm({...marcheForm, numero_ctr: e.target.value})} />
            </div>
            <div>
              <Label>N° Compte</Label>
              <Input value={marcheForm.numero_compte} onChange={e => setMarcheForm({...marcheForm, numero_compte: e.target.value})} />
            </div>
            <div>
              <Label>Statut</Label>
              <Select value={marcheForm.statut} onValueChange={v => setMarcheForm({...marcheForm, statut: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["En préparation", "En cours", "Notifié", "Accepté", "Clôturé"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Date de notification</Label>
              <Input type="date" value={marcheForm.date_notification} onChange={e => setMarcheForm({...marcheForm, date_notification: e.target.value})} />
            </div>
            <div>
              <Label>Date d'achèvement</Label>
              <Input type="date" value={marcheForm.date_achevement} onChange={e => setMarcheForm({...marcheForm, date_achevement: e.target.value})} />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={() => setMarcheDialog(false)}>Annuler</Button>
            <Button onClick={saveMarche} className="bg-amber-500 hover:bg-amber-600 text-white" disabled={!marcheForm.objet_marche || !marcheForm.titulaire}>
              {marcheEditId ? "Mettre à jour" : "Créer"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}