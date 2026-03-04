import { base44 } from "@/api/base44Client";

export const NotificationService = {
  // Créer une notification pour tous les utilisateurs
  async createForAll(data) {
    try {
      const users = await base44.entities.User.list();
      const notifications = users.map(user => ({
        user_email: user.email,
        ...data
      }));
      await base44.entities.Notification.bulkCreate(notifications);
    } catch (error) {
      console.error("Erreur création notifications:", error);
    }
  },

  // Créer une notification pour un utilisateur spécifique
  async createForUser(userEmail, data) {
    try {
      await base44.entities.Notification.create({
        user_email: userEmail,
        ...data
      });
    } catch (error) {
      console.error("Erreur création notification:", error);
    }
  },

  // Notifier changement de statut marché
  async notifyStatusChange(marche, oldStatus, newStatus) {
    await this.createForAll({
      type: "status_change",
      title: `Changement de statut - ${marche.objet_marche}`,
      message: `Le marché est passé de "${oldStatus}" à "${newStatus}"`,
      marche_id: marche.id,
      link: `/Marches`,
      priority: newStatus === "Clôturé" ? "high" : "medium"
    });
  },

  // Notifier upload de données
  async notifyDataUpload(marche, dataType, count) {
    await this.createForAll({
      type: "data_upload",
      title: `Nouvelles données - ${marche.objet_marche}`,
      message: `${count} ligne${count > 1 ? 's' : ''} ${dataType} ${count > 1 ? 'ont' : 'a'} été importée${count > 1 ? 's' : ''}`,
      marche_id: marche.id,
      link: dataType === "P0" ? `/PrixObjectif` : `/PrixMandataire`,
      priority: "low"
    });
  },

  // Vérifier les échéances proches et créer des notifications
  async checkUpcomingDeadlines() {
    try {
      const marches = await base44.entities.Marche.list();
      const today = new Date();
      const thirtyDaysFromNow = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

      for (const marche of marches) {
        // Vérifier date d'achèvement
        if (marche.date_achevement) {
          const achevement = new Date(marche.date_achevement);
          const daysUntil = Math.ceil((achevement - today) / (1000 * 60 * 60 * 24));
          
          if (daysUntil > 0 && daysUntil <= 30) {
            // Vérifier si notification existe déjà
            const existing = await base44.entities.Notification.filter({
              marche_id: marche.id,
              type: "deadline",
              title: `Échéance proche - ${marche.objet_marche}`
            });

            if (existing.length === 0) {
              await this.createForAll({
                type: "deadline",
                title: `Échéance proche - ${marche.objet_marche}`,
                message: `Date d'achèvement prévue dans ${daysUntil} jour${daysUntil > 1 ? 's' : ''} (${achevement.toLocaleDateString('fr-FR')})`,
                marche_id: marche.id,
                link: `/Marches`,
                priority: daysUntil <= 7 ? "high" : "medium"
              });
            }
          }
        }

        // Vérifier date de réception
        if (marche.date_notification_reception) {
          const reception = new Date(marche.date_notification_reception);
          const daysUntil = Math.ceil((reception - today) / (1000 * 60 * 60 * 24));
          
          if (daysUntil > 0 && daysUntil <= 15) {
            const existing = await base44.entities.Notification.filter({
              marche_id: marche.id,
              type: "deadline",
              title: `Réception proche - ${marche.objet_marche}`
            });

            if (existing.length === 0) {
              await this.createForAll({
                type: "deadline",
                title: `Réception proche - ${marche.objet_marche}`,
                message: `Date de notification de réception dans ${daysUntil} jour${daysUntil > 1 ? 's' : ''} (${reception.toLocaleDateString('fr-FR')})`,
                marche_id: marche.id,
                link: `/Marches`,
                priority: daysUntil <= 3 ? "high" : "medium"
              });
            }
          }
        }
      }
    } catch (error) {
      console.error("Erreur vérification échéances:", error);
    }
  }
};