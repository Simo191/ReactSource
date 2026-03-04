import { useState, useEffect } from "react";
import { useMarche } from "@/components/shared/MarcheContext";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, FileText, Calendar, TrendingUp, AlertCircle, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import PageHeader from "@/components/shared/PageHeader";
import DataTable from "@/components/shared/DataTable";
import MarcheSelector from "@/components/shared/MarcheSelector";
import { formatCurrency } from "@/components/shared/FormatCurrency";


export default function Avenants() {
  const { selectedMarcheId: globalMarcheId } = useMarche();
  const [selectedMarcheId, setSelectedMarcheId] = useState(globalMarcheId || "");

  useEffect(() => { if (globalMarcheId && !selectedMarcheId) setSelectedMarcheId(globalMarcheId); }, [globalMarcheId]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAvenant, setEditingAvenant] = useState(null);
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    numero_avenant: "",
    objet: "",
    type_avenant: "Prix",
    date_notification: "",
    date_signature: "",
    montant_ht: 0,
    delai_supplementaire: 0,
    motif: "",
    statut: "En préparation",
    fichier_url: ""
  });

  const { data: avenants = [], isLoading } = useQuery({
    queryKey: ['avenants', selectedMarcheId],
    queryFn: () => selectedMarcheId 
      ? base44.entities.Avenant.filter({ marche_id: selectedMarcheId })
      : base44.entities.Avenant.list(),
    enabled: true
  });

  const { data: marches = [] } = useQuery({
    queryKey: ['marches'],
    queryFn: () => base44.entities.Marche.list()
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Avenant.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['avenants'] });
      closeDialog();
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Avenant.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['avenants'] });
      closeDialog();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Avenant.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['avenants'] });
    }
  });

  function openDialog(avenant = null) {
    if (avenant) {
      setEditingAvenant(avenant);
      setForm({
        numero_avenant: avenant.numero_avenant || "",
        objet: avenant.objet || "",
        type_avenant: avenant.type_avenant || "Prix",
        date_notification: avenant.date_notification || "",
        date_signature: avenant.date_signature || "",
        montant_ht: avenant.montant_ht || 0,
        delai_supplementaire: avenant.delai_supplementaire || 0,
        motif: avenant.motif || "",
        statut: avenant.statut || "En préparation",
        fichier_url: avenant.fichier_url || ""
      });
    } else {
      setEditingAvenant(null);
      setForm({
        numero_avenant: "",
        objet: "",
        type_avenant: "Prix",
        date_notification: "",
        date_signature: "",
        montant_ht: 0,
        delai_supplementaire: 0,
        motif: "",
        statut: "En préparation",
        fichier_url: ""
      });
    }
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setEditingAvenant(null);
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const result = await base44.integrations.Core.UploadFile({ file });
      setForm({ ...form, fichier_url: result.file_url });
    } catch (error) {
      alert("Erreur lors du téléchargement du fichier");
    }
  }

  function handleSubmit() {
    if (!selectedMarcheId) {
      alert("Veuillez sélectionner un marché");
      return;
    }

    const data = {
      ...form,
      marche_id: selectedMarcheId,
      montant_ht: parseFloat(form.montant_ht) || 0,
      delai_supplementaire: parseInt(form.delai_supplementaire) || 0
    };

    if (editingAvenant) {
      updateMutation.mutate({ id: editingAvenant.id, data });
    } else {
      createMutation.mutate(data);
    }
  }

  function handleDelete(id) {
    if (confirm("Confirmer la suppression de cet avenant ?")) {
      deleteMutation.mutate(id);
    }
  }

  const totalMontant = avenants.reduce((sum, a) => sum + (a.montant_ht || 0), 0);
  const totalDelai = avenants.reduce((sum, a) => sum + (a.delai_supplementaire || 0), 0);
  const avenantsSigned = avenants.filter(a => a.statut === "Signé" || a.statut === "Exécuté").length;

  const columns = [
    { 
      key: "numero_avenant", 
      label: "N° Avenant",
      render: (avenant) => (
        <div>
          <div className="font-medium text-slate-700">{avenant.numero_avenant}</div>
          <div className="text-xs text-slate-400">{avenant.objet}</div>
        </div>
      )
    },
    { 
      key: "type_avenant", 
      label: "Type",
      render: (avenant) => (
        <span className={`text-xs px-2 py-1 rounded-full font-medium ${
          avenant.type_avenant === "Prix" ? "bg-blue-100 text-blue-700" :
          avenant.type_avenant === "Délai" ? "bg-amber-100 text-amber-700" :
          avenant.type_avenant === "Mixte (Prix + Délai)" ? "bg-purple-100 text-purple-700" :
          avenant.type_avenant === "Technique" ? "bg-green-100 text-green-700" :
          "bg-slate-100 text-slate-700"
        }`}>
          {avenant.type_avenant}
        </span>
      )
    },
    { 
      key: "date_notification", 
      label: "Date Notification",
      render: (avenant) => avenant.date_notification ? 
        new Date(avenant.date_notification).toLocaleDateString('fr-FR') : "—"
    },
    { 
      key: "montant_ht", 
      label: "Montant HT",
      render: (avenant) => (
        <div className={`text-right font-mono text-sm font-medium ${
          avenant.montant_ht > 0 ? "text-red-600" : avenant.montant_ht < 0 ? "text-green-600" : "text-slate-600"
        }`}>
          {avenant.montant_ht > 0 ? "+" : ""}{formatCurrency(avenant.montant_ht)}
        </div>
      )
    },
    { 
      key: "delai_supplementaire", 
      label: "Délai (j)",
      render: (avenant) => (
        <div className="text-center">
          {avenant.delai_supplementaire > 0 ? `+${avenant.delai_supplementaire}` : 
           avenant.delai_supplementaire < 0 ? avenant.delai_supplementaire : "—"}
        </div>
      )
    },
    { 
      key: "statut", 
      label: "Statut",
      render: (avenant) => (
        <span className={`text-xs px-2 py-1 rounded-full font-medium ${
          avenant.statut === "Signé" || avenant.statut === "Exécuté" ? "bg-green-100 text-green-700" :
          avenant.statut === "Notifié" ? "bg-blue-100 text-blue-700" :
          avenant.statut === "En validation" ? "bg-amber-100 text-amber-700" :
          "bg-slate-100 text-slate-700"
        }`}>
          {avenant.statut}
        </span>
      )
    },
    {
      key: "actions",
      label: "Actions",
      render: (avenant) => (
        <div className="flex gap-1 justify-end">
          {avenant.fichier_url && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-7 w-7"
              onClick={(e) => {
                e.stopPropagation();
                window.open(avenant.fichier_url, '_blank');
              }}
            >
              <FileText className="w-3 h-3" />
            </Button>
          )}
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-7 w-7"
            onClick={(e) => {
              e.stopPropagation();
              openDialog(avenant);
            }}
          >
            <Pencil className="w-3 h-3" />
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-7 w-7 text-red-500 hover:text-red-600"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(avenant.id);
            }}
          >
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      )
    }
  ];

  const getMarcheLabel = (marcheId) => {
    const marche = marches.find(m => m.id === marcheId);
    return marche?.objet_marche || "Marché inconnu";
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Avenants" 
        description="Gestion des avenants aux marchés de travaux"
      >
        <Button 
          onClick={() => openDialog()} 
          className="bg-amber-500 hover:bg-amber-600 text-white"
          disabled={!selectedMarcheId}
        >
          <Plus className="w-4 h-4 mr-2" /> Nouvel Avenant
        </Button>
      </PageHeader>

      {/* Sélecteur de marché */}
      <Card>
        <CardContent className="pt-6">
          <Label>Marché *</Label>
          <MarcheSelector 
            value={selectedMarcheId}
            onChange={setSelectedMarcheId}
          />
        </CardContent>
      </Card>

      {selectedMarcheId && (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Avenants
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900">{avenants.length}</div>
                <p className="text-xs text-slate-500 mt-1">Total</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Impact Financier
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${
                  totalMontant > 0 ? 'text-red-600' : totalMontant < 0 ? 'text-green-600' : 'text-slate-600'
                }`}>
                  {totalMontant > 0 ? "+" : ""}{formatCurrency(totalMontant)}
                </div>
                <p className="text-xs text-slate-500 mt-1">Cumul HT</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Impact Délai
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${
                  totalDelai > 0 ? 'text-amber-600' : totalDelai < 0 ? 'text-green-600' : 'text-slate-600'
                }`}>
                  {totalDelai > 0 ? "+" : ""}{totalDelai}j
                </div>
                <p className="text-xs text-slate-500 mt-1">Total</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  Signés
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{avenantsSigned}</div>
                <p className="text-xs text-slate-500 mt-1">
                  {avenants.length > 0 ? ((avenantsSigned / avenants.length) * 100).toFixed(0) : 0}% du total
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Table */}
          <Card>
            <CardHeader>
              <CardTitle>
                Avenants pour : {getMarcheLabel(selectedMarcheId)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
                <DataTable 
                  columns={columns}
                  data={avenants}
                  emptyMessage="Aucun avenant pour ce marché"
                />
              )}
            </CardContent>
          </Card>
        </>
      )}

      {!selectedMarcheId && (
        <Card>
          <CardContent className="py-12 text-center">
            <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-400">Sélectionnez un marché pour voir les avenants</p>
          </CardContent>
        </Card>
      )}

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingAvenant ? "Modifier l'Avenant" : "Nouvel Avenant"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div>
              <Label>N° d'Avenant *</Label>
              <Input 
                value={form.numero_avenant}
                onChange={(e) => setForm({...form, numero_avenant: e.target.value})}
                placeholder="Ex: AV-001"
              />
            </div>
            <div>
              <Label>Type d'Avenant *</Label>
              <Select value={form.type_avenant} onValueChange={(val) => setForm({...form, type_avenant: val})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Prix">Prix</SelectItem>
                  <SelectItem value="Délai">Délai</SelectItem>
                  <SelectItem value="Mixte (Prix + Délai)">Mixte (Prix + Délai)</SelectItem>
                  <SelectItem value="Technique">Technique</SelectItem>
                  <SelectItem value="Administratif">Administratif</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label>Objet *</Label>
              <Input 
                value={form.objet}
                onChange={(e) => setForm({...form, objet: e.target.value})}
                placeholder="Ex: Modification du délai d'exécution"
              />
            </div>
            <div>
              <Label>Date de Notification</Label>
              <Input 
                type="date"
                value={form.date_notification}
                onChange={(e) => setForm({...form, date_notification: e.target.value})}
              />
            </div>
            <div>
              <Label>Date de Signature</Label>
              <Input 
                type="date"
                value={form.date_signature}
                onChange={(e) => setForm({...form, date_signature: e.target.value})}
              />
            </div>
            <div>
              <Label>Montant HT (€)</Label>
              <Input 
                type="number"
                step="0.01"
                value={form.montant_ht}
                onChange={(e) => setForm({...form, montant_ht: e.target.value})}
                placeholder="Positif = augmentation, négatif = diminution"
              />
            </div>
            <div>
              <Label>Délai Supplémentaire (jours)</Label>
              <Input 
                type="number"
                value={form.delai_supplementaire}
                onChange={(e) => setForm({...form, delai_supplementaire: e.target.value})}
                placeholder="Positif = prolongation, négatif = réduction"
              />
            </div>
            <div className="col-span-2">
              <Label>Motif Détaillé</Label>
              <Textarea 
                value={form.motif}
                onChange={(e) => setForm({...form, motif: e.target.value})}
                placeholder="Justification de l'avenant..."
                rows={3}
              />
            </div>
            <div>
              <Label>Statut</Label>
              <Select value={form.statut} onValueChange={(val) => setForm({...form, statut: val})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="En préparation">En préparation</SelectItem>
                  <SelectItem value="En validation">En validation</SelectItem>
                  <SelectItem value="Notifié">Notifié</SelectItem>
                  <SelectItem value="Signé">Signé</SelectItem>
                  <SelectItem value="Exécuté">Exécuté</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Document</Label>
              <div className="flex gap-2">
                <Input 
                  type="file"
                  onChange={handleFileUpload}
                  accept=".pdf,.doc,.docx"
                />
                {form.fichier_url && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => window.open(form.fichier_url, '_blank')}
                  >
                    <FileText className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={closeDialog}>
              Annuler
            </Button>
            <Button 
              onClick={handleSubmit}
              className="bg-amber-500 hover:bg-amber-600 text-white"
              disabled={!form.numero_avenant || !form.objet || createMutation.isPending || updateMutation.isPending}
            >
              {editingAvenant ? "Modifier" : "Créer"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}