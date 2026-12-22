// Watcha messages, merged over the synapse-admin locales; locales other than fr fall back to en.

export const watchaMessages = {
  en: {
    synapseadmin: { auth: { welcome: "Watcha administration console" } },
    resources: {
      dashboard: { name: "Dashboard |||| Dashboard" },
      security: { name: "Blocked extensions |||| Blocked extensions" },
      account_history: { name: "Account history |||| Account history" },
      message_retention: { name: "Message depth |||| Message depth" },
    },
    watcha: {
      users: {
        fields: {
          email: "Email address",
          send_email: "Send the welcome email",
          disabled: "Disabled",
          joined_rooms: "Rooms joined",
          deleted: "Deleted",
          partner: "Partner",
        },
        erase: {
          title: "Permanently delete this account? |||| Permanently delete these %{smart_count} accounts?",
          irreversible: "This cannot be undone. |||| This cannot be undone.",
          removes: "For this person, this deletes: |||| For each of these people, this deletes:",
          nextcloud: "their Nextcloud account, if any, with all their files;",
          keycloak: "their Keycloak account: they can no longer sign in;",
          synapse: "their messaging profile and data (GDPR erasure); the identifier stays taken and cannot be reused.",
          alternative: "To block access reversibly, use the « Disabled » switch instead.",
        },
        filters: {
          show_partners: "Show partners",
          show_disabled: "Show disabled users",
          show_deleted: "Show deleted accounts",
        },
        danger_zone: "Sensitive setting",
        helper: {
          optional_id:
            "Optional. Fill it in if the account already exists in the directory: it will be created in the messaging and the document space under this identifier. Left empty, the account is created in all three, and the directory assigns its identifier.",
          send_email:
            "It carries the account password. With no identifier given, the person signs in with that password.",
          disabled:
            "Blocks sign-in to the messaging, the document space and the directory. Reversible: nothing is deleted, the person gets everything back as it was.",
          admin: "Gives full access to this administration console and to the server's administration API.",
        },
        errors: {
          already_exists:
            "An account already exists for this address, possibly deactivated. Find it in the user list to edit it.",
        },
      },
      rooms: {
        overview: "Overview",
        room: "Room",
        space: "Space",
        encrypted: "Encrypted",
        in_directory: "In the room directory",
        is_admin: "Administrator",
        make_admin: {
          action: "Name an administrator",
          title: "Name an administrator of %{room}",
          helper: "The person joins the room if not a member yet, and gets the room's administration rights.",
          user: "User",
          type_more: "Type at least two characters",
          no_match: "No matching user",
          confirm: "Name administrator",
          done: "Administrator named.",
          no_local_admin: "No account of this server administers this room: Synapse cannot name anyone.",
          error: "Naming the administrator failed.",
        },
      },
      import: {
        mode_keycloak:
          "Let the identity provider mint the identifier (the file's identifier becomes the Keycloak username)",
      },
      module_not_installed: "This module is not installed on the server.",
      save_error: "Saving failed.",
      saved: "Saved.",
      dashboard: {
        title: "Dashboard",
        range: "Period",
        ranges: {
          "now-1h": "Last hour",
          "now-6h": "Last 6 hours",
          "now-24h": "Last 24 hours",
          "now-7d": "Last week",
          "now-30d": "Last month",
        },
        panels: {
          cpu: "CPU usage",
          memory: "Memory",
          bandwidth: "Bandwidth",
          users: "Total users",
          dau: "Daily active users",
          rooms: "Rooms overview",
          spaces: "Spaces overview",
          documents: "Shared documents",
          share_type: "Share type",
          federated_share: "Federated sharing",
          jitsi: "Jitsi calls",
          mobile_notifications: "Mobile notifications",
          usage: "Watcha usage",
        },
        charts: {
          partners: "Partner users",
          active_now: "Active users (5 min)",
          up: "Up",
          down: "Down",
          received: "Received",
          sent: "Sent",
          public_rooms: "Public rooms",
          private_rooms: "Private rooms",
          direct_messages: "Direct messages",
          public_spaces: "Public spaces",
          private_spaces: "Private spaces",
          others: "Others",
          no_data: "No data over this period.",
          unavailable:
            "This instance's Grafana cannot be read by the console (unreachable, or not open to anonymous reading).",
        },
      },
      extensions: {
        title: "Blocked file extensions",
        add_placeholder: "Add an extension",
        add: "Add",
        save: "Save the list",
      },
      retention: {
        title: "Message depth",
        intro:
          "Set the default retention period of messages for the server's rooms. Past this period, messages are purged (pinned messages are always kept). This period is also the maximum a room administrator can choose when per-room settings are allowed.",
        duration: "Default retention period",
        presets: {
          unlimited: "Unlimited",
          "1_month": "1 month",
          "3_months": "3 months",
          "6_months": "6 months",
          "9_months": "9 months",
          "1_year": "1 year",
          custom: "Custom (in days)",
        },
        days: "Number of days",
        invalid_days: "Enter a valid number of days (positive integer).",
        allow_override: "Allow room administrators to set the message history period",
        allow_override_help:
          "If enabled, a “Message retention” menu appears in each room's settings: the room administrator can then choose a shorter period, never above the default period. If disabled, this menu is hidden.",
      },
      history: {
        search: "Search",
        action: "Status",
        all_actions: "All statuses",
        actions: {
          CREATE: "Created",
          DEACTIVATE: "Disabled",
          REACTIVATE: "Re-enabled",
          DELETE: "Deleted",
        },
        fields: {
          user_id: "Identifier",
          display_name: "Display name",
          email: "Email address",
          timestamp: "Date and time",
        },
      },
    },
  },
  fr: {
    synapseadmin: { auth: { welcome: "Console d'administration Watcha" } },
    resources: {
      dashboard: { name: "Tableau de bord |||| Tableau de bord" },
      security: { name: "Extensions bloquées |||| Extensions bloquées" },
      account_history: { name: "Historique des comptes |||| Historique des comptes" },
      message_retention: { name: "Profondeur des messages |||| Profondeur des messages" },
      users: {
        fields: { user_type: "Type de compte" },
        helper: { password: "Changer le mot de passe déconnecte la personne de toutes ses sessions." },
      },
      destinations: { name: "Fédération" },
    },
    watcha: {
      users: {
        fields: {
          email: "Adresse électronique",
          send_email: "Envoyer l'email de bienvenue",
          disabled: "Désactivé",
          joined_rooms: "Salons rejoints",
          deleted: "Supprimé",
          partner: "Partenaire",
        },
        erase: {
          title: "Supprimer définitivement ce compte ? |||| Supprimer définitivement ces %{smart_count} comptes ?",
          irreversible: "Cette action est irréversible. |||| Cette action est irréversible.",
          removes: "Pour cette personne, elle supprime : |||| Pour chacune de ces personnes, elle supprime :",
          nextcloud: "son compte Nextcloud, s'il existe, avec tous ses fichiers ;",
          keycloak: "son compte Keycloak : elle ne pourra plus se connecter ;",
          synapse:
            "son profil et ses données de messagerie (effacement RGPD) ; l'identifiant reste réservé et ne pourra pas être réutilisé.",
          alternative: "Pour bloquer l'accès de façon réversible, utilisez plutôt l'interrupteur « Désactivé ».",
        },
        filters: {
          show_partners: "Afficher les partenaires",
          show_disabled: "Afficher les utilisateurs désactivés",
          show_deleted: "Afficher les comptes supprimés",
        },
        danger_zone: "Réglage sensible",
        helper: {
          optional_id:
            "Facultatif. À renseigner si le compte existe déjà dans l'annuaire : il sera créé dans la messagerie et l'espace documentaire sous cet identifiant. Laissé vide, le compte est créé dans les trois, et l'annuaire lui attribue son identifiant.",
          send_email:
            "Il porte le mot de passe du compte. Sans identifiant saisi, la personne se connecte avec ce mot de passe.",
          disabled:
            "Empêche la connexion à la messagerie, à l'espace documentaire et à l'annuaire. Réversible : rien n'est supprimé, la personne retrouve tout en l'état.",
          admin: "Donne un accès complet à cette console d'administration et à l'API d'administration du serveur.",
        },
        errors: {
          already_exists:
            "Un compte existe déjà pour cette adresse, peut-être désactivé. Retrouvez-le dans la liste des utilisateurs pour le modifier.",
        },
      },
      rooms: {
        overview: "Aperçu",
        room: "Salon",
        space: "Espace",
        encrypted: "Chiffré",
        in_directory: "Dans le répertoire des salons",
        is_admin: "Administrateur",
        make_admin: {
          action: "Nommer administrateur",
          title: "Nommer un administrateur de %{room}",
          helper:
            "La personne rejoint le salon si elle n'en est pas membre, et reçoit les droits d'administration du salon.",
          user: "Utilisateur",
          type_more: "Saisissez au moins deux caractères",
          no_match: "Aucun utilisateur correspondant",
          confirm: "Nommer administrateur",
          done: "Administrateur nommé.",
          no_local_admin: "Aucun compte de ce serveur n'administre ce salon : Synapse ne peut nommer personne.",
          error: "La nomination a échoué.",
        },
      },
      import: {
        mode_keycloak:
          "Laisser le fournisseur d'identité fabriquer l'identifiant (l'identifiant du fichier devient le nom d'utilisateur Keycloak)",
      },
      module_not_installed: "Ce module n'est pas installé sur le serveur.",
      save_error: "Erreur lors de la sauvegarde.",
      saved: "Enregistré.",
      dashboard: {
        title: "Tableau de bord",
        range: "Période",
        ranges: {
          "now-1h": "Dernière heure",
          "now-6h": "Dernières 6 heures",
          "now-24h": "Dernières 24 heures",
          "now-7d": "Dernière semaine",
          "now-30d": "Dernier mois",
        },
        panels: {
          cpu: "Utilisation du CPU",
          memory: "Mémoire",
          bandwidth: "Bande passante",
          users: "Utilisateurs totaux",
          dau: "Utilisateurs actifs quotidiens",
          rooms: "Vue d'ensemble des salons",
          spaces: "Vue d'ensemble des espaces",
          documents: "Documents partagés",
          share_type: "Type de partage",
          federated_share: "Partage fédéré",
          jitsi: "Appels Jitsi",
          mobile_notifications: "Notifications mobiles",
          usage: "Utilisation de Watcha",
        },
        charts: {
          partners: "Utilisateurs partenaires",
          active_now: "Utilisateurs actifs (5 min)",
          up: "Actives",
          down: "Hors service",
          received: "Reçu",
          sent: "Transmis",
          public_rooms: "Salons publics",
          private_rooms: "Salons privés",
          direct_messages: "Messages directs",
          public_spaces: "Espaces publics",
          private_spaces: "Espaces privés",
          others: "Autres",
          no_data: "Pas de données sur cette période.",
          unavailable:
            "Le Grafana de cette instance n'est pas lisible par la console (injoignable, ou fermé à la lecture anonyme).",
        },
      },
      extensions: {
        title: "Gestion des extensions de fichiers bloquées",
        add_placeholder: "Ajouter une extension",
        add: "Ajouter",
        save: "Enregistrer la liste",
      },
      retention: {
        title: "Profondeur des messages",
        intro:
          "Définissez la durée de conservation par défaut des messages pour les salons du serveur. Au-delà de cette durée, les messages sont purgés (les messages épinglés sont toujours conservés). Cette durée constitue aussi le maximum qu'un administrateur de salon peut choisir lorsque le paramétrage par salon est autorisé.",
        duration: "Durée de rétention par défaut",
        presets: {
          unlimited: "Illimité",
          "1_month": "1 mois",
          "3_months": "3 mois",
          "6_months": "6 mois",
          "9_months": "9 mois",
          "1_year": "1 an",
          custom: "Personnalisé (en jours)",
        },
        days: "Nombre de jours",
        invalid_days: "Veuillez saisir un nombre de jours valide (entier positif).",
        allow_override: "Autoriser les administrateurs des salons à paramétrer la durée de l'historique des messages",
        allow_override_help:
          "Si activé, un menu « Rétention des messages » apparaît dans les paramètres de chaque salon : l'administrateur du salon peut alors choisir une durée plus courte, sans jamais dépasser la durée par défaut ci-dessus. Si désactivé, ce menu est masqué.",
      },
      history: {
        search: "Rechercher",
        action: "État",
        all_actions: "Tous les états",
        actions: {
          CREATE: "Créé",
          DEACTIVATE: "Désactivé",
          REACTIVATE: "Réactivé",
          DELETE: "Supprimé",
        },
        fields: {
          user_id: "Identifiant",
          display_name: "Nom d'affichage",
          email: "Adresse électronique",
          timestamp: "Date et heure",
        },
      },
    },
  },
};
