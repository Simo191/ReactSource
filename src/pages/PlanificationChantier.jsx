import { useState } from "react";
import { Calendar, Plus, Save, Trash2, Users, Euro, Clock, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import PageHeader from "@/components/shared/PageHeader";
import { formatCurrency } from "@/components/shared/FormatCurrency";

export default function PlanificationChantier() {
  const [viewMode, setViewMode] = useState("semaine"); // semaine, mois, année
  const [dialogOpen, setDialogOpen] = useState(false);
  const [subTaskDialogOpen, setSubTaskDialogOpen] = useState(false);
  const [selectedParentTask, setSelectedParentTask] = useState(null);
  const [expandedTasks, setExpandedTasks] = useState({});
  const [taches, setTaches] = useState([
    {
      id: 1,
      nom: "Préparation du chantier",
      dateDebut: "2024-03-01",
      dateFin: "2024-03-15",
      progression: 100,
      responsable: "Jean Dupont",
      budget: 25000,
      depense: 24500,
      couleur: "#3b82f6",
      sousTaches: [
        {
          id: 101,
          nom: "Installation clôture",
          dateDebut: "2024-03-01",
          dateFin: "2024-03-05",
          progression: 100,
          responsable: "Jean Dupont",
          budget: 8000,
          depense: 8000,
          couleur: "#60a5fa"
        },
        {
          id: 102,
          nom: "Préparation équipements",
          dateDebut: "2024-03-06",
          dateFin: "2024-03-15",
          progression: 100,
          responsable: "Jean Dupont",
          budget: 17000,
          depense: 16500,
          couleur: "#60a5fa"
        }
      ]
    },
    {
      id: 2,
      nom: "Terrassement",
      dateDebut: "2024-03-16",
      dateFin: "2024-04-05",
      progression: 75,
      responsable: "Marie Martin",
      budget: 45000,
      depense: 33750,
      couleur: "#f59e0b",
      sousTaches: []
    },
    {
      id: 3,
      nom: "Fondations",
      dateDebut: "2024-04-06",
      dateFin: "2024-04-30",
      progression: 50,
      responsable: "Pierre Dubois",
      budget: 80000,
      depense: 40000,
      couleur: "#10b981",
      sousTaches: []
    },
    {
      id: 4,
      nom: "Structure béton",
      dateDebut: "2024-05-01",
      dateFin: "2024-06-15",
      progression: 20,
      responsable: "Sophie Laurent",
      budget: 120000,
      depense: 24000,
      couleur: "#8b5cf6",
      sousTaches: []
    },
    {
      id: 5,
      nom: "Charpente",
      dateDebut: "2024-06-16",
      dateFin: "2024-07-10",
      progression: 0,
      responsable: "Luc Bernard",
      budget: 65000,
      depense: 0,
      couleur: "#ec4899",
      sousTaches: []
    },
    {
      id: 6,
      nom: "Couverture",
      dateDebut: "2024-07-11",
      dateFin: "2024-08-05",
      progression: 0,
      responsable: "Anne Petit",
      budget: 55000,
      depense: 0,
      couleur: "#06b6d4",
      sousTaches: []
    },
    {
      id: 7,
      nom: "Menuiseries extérieures",
      dateDebut: "2024-08-06",
      dateFin: "2024-08-30",
      progression: 0,
      responsable: "Marc Roux",
      budget: 40000,
      depense: 0,
      couleur: "#f97316",
      sousTaches: []
    },
    {
      id: 8,
      nom: "Électricité",
      dateDebut: "2024-09-01",
      dateFin: "2024-09-25",
      progression: 0,
      responsable: "Claire Moreau",
      budget: 35000,
      depense: 0,
      couleur: "#eab308",
      sousTaches: []
    },
    {
      id: 9,
      nom: "Plomberie",
      dateDebut: "2024-09-01",
      dateFin: "2024-09-25",
      progression: 0,
      responsable: "Thomas Simon",
      budget: 38000,
      depense: 0,
      couleur: "#14b8a6",
      sousTaches: []
    },
    {
      id: 10,
      nom: "Revêtements intérieurs",
      dateDebut: "2024-09-26",
      dateFin: "2024-10-20",
      progression: 0,
      responsable: "Julie Michel",
      budget: 45000,
      depense: 0,
      couleur: "#a855f7",
      sousTaches: []
    },
    {
      id: 11,
      nom: "Peinture",
      dateDebut: "2024-10-21",
      dateFin: "2024-11-10",
      progression: 0,
      responsable: "David Lefebvre",
      budget: 28000,
      depense: 0,
      couleur: "#6366f1",
      sousTaches: []
    },
    {
      id: 12,
      nom: "Finitions",
      dateDebut: "2024-11-11",
      dateFin: "2024-11-30",
      progression: 0,
      responsable: "Emma Garnier",
      budget: 32000,
      depense: 0,
      couleur: "#22c55e",
      sousTaches: []
    }
  ]);

  const [subTaskForm, setSubTaskForm] = useState({
    nom: "",
    dateDebut: "",
    dateFin: "",
    responsable: "",
    budget: 0,
    couleur: "#60a5fa"
  });

  const [form, setForm] = useState({
    nom: "",
    dateDebut: "",
    dateFin: "",
    responsable: "",
    budget: 0,
    couleur: "#3b82f6"
  });

  const totalBudget = taches.reduce((sum, t) => sum + t.budget, 0);
  const totalDepense = taches.reduce((sum, t) => sum + t.depense, 0);

  // Calcul des dates pour l'affichage
  const getDateRange = () => {
    if (taches.length === 0) return { debut: new Date(), fin: new Date() };
    const dates = taches.flatMap(t => [new Date(t.dateDebut), new Date(t.dateFin)]);
    return {
      debut: new Date(Math.min(...dates)),
      fin: new Date(Math.max(...dates))
    };
  };

  const dateRange = getDateRange();

  // Générer les colonnes selon le mode
  const generateColumns = () => {
    const columns = [];
    const debut = new Date(dateRange.debut);
    const fin = new Date(dateRange.fin);

    if (viewMode === "semaine") {
      let current = new Date(debut);
      while (current <= fin) {
        const weekStart = new Date(current);
        const weekEnd = new Date(current);
        weekEnd.setDate(weekEnd.getDate() + 6);
        columns.push({
          label: `S${getWeekNumber(current)}`,
          start: new Date(weekStart),
          end: new Date(weekEnd)
        });
        current.setDate(current.getDate() + 7);
      }
    } else if (viewMode === "mois") {
      let current = new Date(debut.getFullYear(), debut.getMonth(), 1);
      while (current <= fin) {
        const monthEnd = new Date(current.getFullYear(), current.getMonth() + 1, 0);
        columns.push({
          label: current.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
          start: new Date(current),
          end: new Date(monthEnd)
        });
        current = new Date(current.getFullYear(), current.getMonth() + 1, 1);
      }
    } else if (viewMode === "année") {
      const startYear = debut.getFullYear();
      const endYear = fin.getFullYear();
      for (let year = startYear; year <= endYear; year++) {
        columns.push({
          label: year.toString(),
          start: new Date(year, 0, 1),
          end: new Date(year, 11, 31)
        });
      }
    }
    return columns;
  };

  const columns = generateColumns();

  function getWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  }

  function calculatePosition(tache, column) {
    const tacheDebut = new Date(tache.dateDebut);
    const tacheFin = new Date(tache.dateFin);
    const colDebut = column.start;
    const colFin = column.end;

    if (tacheFin < colDebut || tacheDebut > colFin) return null;

    const overlapDebut = tacheDebut > colDebut ? tacheDebut : colDebut;
    const overlapFin = tacheFin < colFin ? tacheFin : colFin;

    const colDuration = colFin - colDebut;
    const overlapStart = overlapDebut - colDebut;
    const overlapDuration = overlapFin - overlapDebut;

    const leftPercent = (overlapStart / colDuration) * 100;
    const widthPercent = (overlapDuration / colDuration) * 100;

    return { left: leftPercent, width: widthPercent };
  }

  function openDialog() {
    setForm({
      nom: "",
      dateDebut: "",
      dateFin: "",
      responsable: "",
      budget: 0,
      couleur: "#3b82f6"
    });
    setDialogOpen(true);
  }

  function saveTache() {
    const newTache = {
      id: Date.now(),
      ...form,
      progression: 0,
      depense: 0,
      sousTaches: []
    };
    setTaches([...taches, newTache]);
    setDialogOpen(false);
  }

  function openSubTaskDialog(tache) {
    setSelectedParentTask(tache);
    setSubTaskForm({
      nom: "",
      dateDebut: tache.dateDebut,
      dateFin: tache.dateFin,
      responsable: tache.responsable,
      budget: 0,
      couleur: tache.couleur.replace('#', '#60')
    });
    setSubTaskDialogOpen(true);
  }

  function saveSubTask() {
    const newSubTask = {
      id: Date.now(),
      ...subTaskForm,
      progression: 0,
      depense: 0
    };

    setTaches(taches.map(t => 
      t.id === selectedParentTask.id 
        ? { ...t, sousTaches: [...(t.sousTaches || []), newSubTask] }
        : t
    ));
    setSubTaskDialogOpen(false);
    setExpandedTasks({ ...expandedTasks, [selectedParentTask.id]: true });
  }

  function deleteSubTask(tacheId, subTaskId) {
    setTaches(taches.map(t => 
      t.id === tacheId 
        ? { ...t, sousTaches: t.sousTaches.filter(st => st.id !== subTaskId) }
        : t
    ));
  }

  function toggleExpanded(tacheId) {
    setExpandedTasks({ ...expandedTasks, [tacheId]: !expandedTasks[tacheId] });
  }

  function deleteTache(id) {
    setTaches(taches.filter(t => t.id !== id));
  }

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Planification Chantier" 
        description="Diagramme de Gantt et suivi des ressources"
      >
        <div className="flex gap-2">
          <Select value={viewMode} onValueChange={setViewMode}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semaine">Semaine</SelectItem>
              <SelectItem value="mois">Mois</SelectItem>
              <SelectItem value="année">Année</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={openDialog} className="bg-amber-500 hover:bg-amber-600 text-white">
            <Plus className="w-4 h-4 mr-2" /> Ajouter Tâche
          </Button>
        </div>
      </PageHeader>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Tâches
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{taches.length}</div>
            <p className="text-xs text-slate-500 mt-1">Total planifiées</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
              <Euro className="w-4 h-4" />
              Budget Total
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{formatCurrency(totalBudget)}</div>
            <p className="text-xs text-slate-500 mt-1">Prévu</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
              <Euro className="w-4 h-4" />
              Dépensé
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{formatCurrency(totalDepense)}</div>
            <p className="text-xs text-slate-500 mt-1">
              {totalBudget > 0 ? ((totalDepense / totalBudget) * 100).toFixed(1) : 0}% du budget
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
              <Users className="w-4 h-4" />
              Ressources
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">
              {new Set(taches.map(t => t.responsable)).size}
            </div>
            <p className="text-xs text-slate-500 mt-1">Personnes assignées</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="gantt" className="w-full">
        <TabsList>
          <TabsTrigger value="gantt">Diagramme de Gantt</TabsTrigger>
          <TabsTrigger value="ressources">Ressources</TabsTrigger>
          <TabsTrigger value="financier">Suivi Financier</TabsTrigger>
        </TabsList>

        {/* Diagramme de Gantt */}
        <TabsContent value="gantt" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Planning des Travaux</span>
                <div className="text-sm font-normal text-slate-500">
                  {dateRange.debut.toLocaleDateString('fr-FR')} - {dateRange.fin.toLocaleDateString('fr-FR')}
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <div className="min-w-max">
                  {/* Header */}
                  <div className="flex border-b border-slate-200">
                    <div className="w-64 p-3 bg-slate-50 border-r border-slate-200 font-semibold text-sm">
                      Tâche
                    </div>
                    <div className="w-32 p-3 bg-slate-50 border-r border-slate-200 font-semibold text-sm text-center">
                      Responsable
                    </div>
                    <div className="w-24 p-3 bg-slate-50 border-r border-slate-200 font-semibold text-sm text-center">
                      Progrès
                    </div>
                    <div className="flex-1 flex bg-slate-50">
                      {columns.map((col, idx) => (
                        <div 
                          key={idx} 
                          className="flex-1 p-3 border-r border-slate-200 text-xs text-center font-medium"
                          style={{ minWidth: '80px' }}
                        >
                          {col.label}
                        </div>
                      ))}
                    </div>
                    <div className="w-16 p-3 bg-slate-50 font-semibold text-sm text-center">
                      Actions
                    </div>
                  </div>

                  {/* Rows */}
                  {taches.map((tache) => (
                    <div key={tache.id}>
                      <div className="flex border-b border-slate-100 hover:bg-slate-50">
                        <div className="w-64 p-3 border-r border-slate-200">
                          <div className="flex items-center gap-2">
                            {tache.sousTaches?.length > 0 && (
                              <button 
                                onClick={() => toggleExpanded(tache.id)}
                                className="text-slate-400 hover:text-slate-600"
                              >
                                {expandedTasks[tache.id] ? 
                                  <ChevronDown className="w-4 h-4" /> : 
                                  <ChevronUp className="w-4 h-4" />
                                }
                              </button>
                            )}
                            <div className="flex-1">
                              <div className="text-sm font-medium text-slate-700 flex items-center gap-2">
                                {tache.nom}
                                {tache.sousTaches?.length > 0 && (
                                  <span className="text-xs bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded">
                                    {tache.sousTaches.length}
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-400 mt-0.5">
                                {new Date(tache.dateDebut).toLocaleDateString('fr-FR')} - {new Date(tache.dateFin).toLocaleDateString('fr-FR')}
                              </div>
                            </div>
                          </div>
                        </div>
                      <div className="w-32 p-3 border-r border-slate-200 text-xs text-center flex items-center justify-center">
                        {tache.responsable}
                      </div>
                      <div className="w-24 p-3 border-r border-slate-200 flex items-center justify-center">
                        <div className="w-full bg-slate-200 rounded-full h-2">
                          <div 
                            className="bg-green-500 h-2 rounded-full"
                            style={{ width: `${tache.progression}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex-1 flex relative" style={{ height: '60px' }}>
                        {columns.map((col, idx) => {
                          const position = calculatePosition(tache, col);
                          return (
                            <div 
                              key={idx} 
                              className="flex-1 border-r border-slate-100 relative"
                              style={{ minWidth: '80px' }}
                            >
                              {position && (
                                <div
                                  className="absolute top-1/2 -translate-y-1/2 h-8 rounded-lg shadow-sm flex items-center justify-center text-white text-xs font-medium"
                                  style={{
                                    left: `${position.left}%`,
                                    width: `${position.width}%`,
                                    backgroundColor: tache.couleur,
                                    minWidth: '4px'
                                  }}
                                >
                                  {position.width > 15 && `${tache.progression}%`}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                        <div className="w-16 p-3 flex items-center justify-center gap-1">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-7 w-7 text-blue-500 hover:text-blue-600"
                            onClick={() => openSubTaskDialog(tache)}
                            title="Ajouter une sous-tâche"
                          >
                            <Layers className="w-3 h-3" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-7 w-7 text-red-500 hover:text-red-600"
                            onClick={() => deleteTache(tache.id)}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>

                      {/* Sous-tâches */}
                      {expandedTasks[tache.id] && tache.sousTaches?.map((subTask) => (
                        <div key={subTask.id} className="flex border-b border-slate-100 bg-slate-50/50 hover:bg-slate-100/50">
                          <div className="w-64 p-3 border-r border-slate-200 pl-12">
                            <div className="text-sm text-slate-600 flex items-center gap-1">
                              <span className="text-slate-400">└</span> {subTask.nom}
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5 ml-3">
                              {new Date(subTask.dateDebut).toLocaleDateString('fr-FR')} - {new Date(subTask.dateFin).toLocaleDateString('fr-FR')}
                            </div>
                          </div>
                          <div className="w-32 p-3 border-r border-slate-200 text-xs text-center flex items-center justify-center">
                            {subTask.responsable}
                          </div>
                          <div className="w-24 p-3 border-r border-slate-200 flex items-center justify-center">
                            <div className="w-full bg-slate-200 rounded-full h-2">
                              <div 
                                className="bg-blue-500 h-2 rounded-full"
                                style={{ width: `${subTask.progression}%` }}
                              />
                            </div>
                          </div>
                          <div className="flex-1 flex relative" style={{ height: '60px' }}>
                            {columns.map((col, idx) => {
                              const position = calculatePosition(subTask, col);
                              return (
                                <div 
                                  key={idx} 
                                  className="flex-1 border-r border-slate-100 relative"
                                  style={{ minWidth: '80px' }}
                                >
                                  {position && (
                                    <div
                                      className="absolute top-1/2 -translate-y-1/2 h-6 rounded shadow-sm flex items-center justify-center text-white text-xs font-medium"
                                      style={{
                                        left: `${position.left}%`,
                                        width: `${position.width}%`,
                                        backgroundColor: subTask.couleur,
                                        minWidth: '4px'
                                      }}
                                    >
                                      {position.width > 15 && `${subTask.progression}%`}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                          <div className="w-16 p-3 flex items-center justify-center">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-7 w-7 text-red-500 hover:text-red-600"
                              onClick={() => deleteSubTask(tache.id, subTask.id)}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Ressources Humaines */}
        <TabsContent value="ressources" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Allocation des Ressources Humaines</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Array.from(new Set(taches.map(t => t.responsable))).map(responsable => {
                  const tachesResponsable = taches.filter(t => t.responsable === responsable);
                  const budgetTotal = tachesResponsable.reduce((s, t) => s + t.budget, 0);
                  const enCours = tachesResponsable.filter(t => t.progression > 0 && t.progression < 100).length;
                  const terminees = tachesResponsable.filter(t => t.progression === 100).length;

                  return (
                    <div key={responsable} className="p-4 border border-slate-200 rounded-lg">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <Users className="w-5 h-5 text-blue-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800">{responsable}</p>
                            <p className="text-xs text-slate-500">{tachesResponsable.length} tâche{tachesResponsable.length > 1 ? 's' : ''}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-slate-700">{formatCurrency(budgetTotal)}</p>
                          <p className="text-xs text-slate-500">Budget assigné</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-3 text-sm">
                        <div className="bg-slate-50 p-2 rounded">
                          <p className="text-xs text-slate-500">En cours</p>
                          <p className="font-semibold text-blue-600">{enCours}</p>
                        </div>
                        <div className="bg-slate-50 p-2 rounded">
                          <p className="text-xs text-slate-500">Terminées</p>
                          <p className="font-semibold text-green-600">{terminees}</p>
                        </div>
                        <div className="bg-slate-50 p-2 rounded">
                          <p className="text-xs text-slate-500">À venir</p>
                          <p className="font-semibold text-slate-600">{tachesResponsable.length - enCours - terminees}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Suivi Financier */}
        <TabsContent value="financier" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Suivi Financier par Tâche</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      <th className="py-2 px-4 text-left text-xs font-semibold text-slate-500 uppercase">Tâche</th>
                      <th className="py-2 px-4 text-right text-xs font-semibold text-slate-500 uppercase">Budget</th>
                      <th className="py-2 px-4 text-right text-xs font-semibold text-slate-500 uppercase">Dépensé</th>
                      <th className="py-2 px-4 text-right text-xs font-semibold text-slate-500 uppercase">Reste</th>
                      <th className="py-2 px-4 text-center text-xs font-semibold text-slate-500 uppercase">Progression</th>
                      <th className="py-2 px-4 text-center text-xs font-semibold text-slate-500 uppercase">État</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {taches.map(tache => {
                      const reste = tache.budget - tache.depense;
                      const ecart = tache.progression - ((tache.depense / tache.budget) * 100);
                      const etat = ecart > 10 ? "retard" : ecart < -10 ? "avance" : "normal";

                      return (
                        <tr key={tache.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4">
                            <div className="text-sm font-medium text-slate-700">{tache.nom}</div>
                            <div className="text-xs text-slate-400">{tache.responsable}</div>
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono text-sm">{formatCurrency(tache.budget)}</td>
                          <td className="py-2.5 px-4 text-right font-mono text-sm">{formatCurrency(tache.depense)}</td>
                          <td className="py-2.5 px-4 text-right font-mono text-sm font-medium">
                            <span className={reste < 0 ? "text-red-600" : "text-green-600"}>
                              {formatCurrency(reste)}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            <span className="text-sm font-semibold">{tache.progression}%</span>
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                              etat === "retard" ? "bg-red-100 text-red-700" :
                              etat === "avance" ? "bg-blue-100 text-blue-700" :
                              "bg-green-100 text-green-700"
                            }`}>
                              {etat === "retard" ? "En retard" : etat === "avance" ? "En avance" : "Dans les temps"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-300 bg-slate-50 font-semibold">
                      <td className="py-3 px-4">TOTAL</td>
                      <td className="py-3 px-4 text-right font-mono">{formatCurrency(totalBudget)}</td>
                      <td className="py-3 px-4 text-right font-mono">{formatCurrency(totalDepense)}</td>
                      <td className="py-3 px-4 text-right font-mono">
                        <span className={totalBudget - totalDepense < 0 ? "text-red-600" : "text-green-600"}>
                          {formatCurrency(totalBudget - totalDepense)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {totalBudget > 0 ? ((totalDepense / totalBudget) * 100).toFixed(1) : 0}%
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Ajouter une Tâche</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div className="col-span-2">
              <Label>Nom de la tâche *</Label>
              <Input 
                value={form.nom} 
                onChange={e => setForm({...form, nom: e.target.value})} 
                placeholder="Ex: Terrassement"
              />
            </div>
            <div>
              <Label>Date de début *</Label>
              <Input 
                type="date" 
                value={form.dateDebut} 
                onChange={e => setForm({...form, dateDebut: e.target.value})} 
              />
            </div>
            <div>
              <Label>Date de fin *</Label>
              <Input 
                type="date" 
                value={form.dateFin} 
                onChange={e => setForm({...form, dateFin: e.target.value})} 
              />
            </div>
            <div>
              <Label>Responsable *</Label>
              <Input 
                value={form.responsable} 
                onChange={e => setForm({...form, responsable: e.target.value})} 
                placeholder="Ex: Jean Dupont"
              />
            </div>
            <div>
              <Label>Budget (€)</Label>
              <Input 
                type="number" 
                step="0.01"
                value={form.budget} 
                onChange={e => setForm({...form, budget: parseFloat(e.target.value) || 0})} 
              />
            </div>
            <div className="col-span-2">
              <Label>Couleur</Label>
              <div className="flex gap-2 mt-2">
                {['#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316', '#eab308'].map(color => (
                  <button
                    key={color}
                    onClick={() => setForm({...form, couleur: color})}
                    className={`w-8 h-8 rounded-full border-2 ${form.couleur === color ? 'border-slate-800' : 'border-slate-200'}`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
            <Button 
              onClick={saveTache} 
              className="bg-amber-500 hover:bg-amber-600 text-white"
              disabled={!form.nom || !form.dateDebut || !form.dateFin || !form.responsable}
            >
              <Save className="w-4 h-4 mr-2" /> Enregistrer
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Sous-tâche */}
      <Dialog open={subTaskDialogOpen} onOpenChange={setSubTaskDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Ajouter une Sous-tâche à : {selectedParentTask?.nom}
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div className="col-span-2">
              <Label>Nom de la sous-tâche *</Label>
              <Input 
                value={subTaskForm.nom} 
                onChange={e => setSubTaskForm({...subTaskForm, nom: e.target.value})} 
                placeholder="Ex: Installation clôture"
              />
            </div>
            <div>
              <Label>Date de début *</Label>
              <Input 
                type="date" 
                value={subTaskForm.dateDebut} 
                onChange={e => setSubTaskForm({...subTaskForm, dateDebut: e.target.value})} 
              />
            </div>
            <div>
              <Label>Date de fin *</Label>
              <Input 
                type="date" 
                value={subTaskForm.dateFin} 
                onChange={e => setSubTaskForm({...subTaskForm, dateFin: e.target.value})} 
              />
            </div>
            <div>
              <Label>Responsable *</Label>
              <Input 
                value={subTaskForm.responsable} 
                onChange={e => setSubTaskForm({...subTaskForm, responsable: e.target.value})} 
                placeholder="Ex: Jean Dupont"
              />
            </div>
            <div>
              <Label>Budget (€)</Label>
              <Input 
                type="number" 
                step="0.01"
                value={subTaskForm.budget} 
                onChange={e => setSubTaskForm({...subTaskForm, budget: parseFloat(e.target.value) || 0})} 
              />
            </div>
            <div className="col-span-2">
              <Label>Couleur</Label>
              <div className="flex gap-2 mt-2">
                {['#60a5fa', '#fb923c', '#4ade80', '#a78bfa', '#f472b6', '#22d3ee', '#fb7185', '#fbbf24'].map(color => (
                  <button
                    key={color}
                    onClick={() => setSubTaskForm({...subTaskForm, couleur: color})}
                    className={`w-8 h-8 rounded-full border-2 ${subTaskForm.couleur === color ? 'border-slate-800' : 'border-slate-200'}`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={() => setSubTaskDialogOpen(false)}>Annuler</Button>
            <Button 
              onClick={saveSubTask} 
              className="bg-blue-500 hover:bg-blue-600 text-white"
              disabled={!subTaskForm.nom || !subTaskForm.dateDebut || !subTaskForm.dateFin || !subTaskForm.responsable}
            >
              <Save className="w-4 h-4 mr-2" /> Enregistrer
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}