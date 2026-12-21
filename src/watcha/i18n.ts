// Watcha messages, merged over each Ketesa locale; locales other than fr fall back to en.

export const watchaMessages = {
  en: {
    watcha: {
      users: {
        fields: {
          email: "Email address",
          send_email: "Send the welcome email",
          disabled: "Disabled",
        },
        helper: {
          optional_id:
            "Optional. Fill it in if the account already exists in the directory: it will be created in the messaging and the document space under this identifier. Left empty, the account is created in all three, and the directory assigns its identifier.",
          send_email:
            "It carries the account password. With no identifier given, the person signs in with that password.",
          disabled:
            "Blocks sign-in to the messaging, the document space and the directory. Reversible: nothing is deleted, the person gets everything back as it was.",
        },
        errors: {
          already_exists:
            "An account already exists for this address, possibly deactivated. Find it in the user list to edit it.",
        },
      },
      import: {
        mode_keycloak:
          "Let the identity provider mint the identifier (the file's identifier becomes the Keycloak username)",
      },
    },
  },
  fr: {
    watcha: {
      users: {
        fields: {
          email: "Adresse électronique",
          send_email: "Envoyer l'email de bienvenue",
          disabled: "Désactivé",
        },
        helper: {
          optional_id:
            "Facultatif. À renseigner si le compte existe déjà dans l'annuaire : il sera créé dans la messagerie et l'espace documentaire sous cet identifiant. Laissé vide, le compte est créé dans les trois, et l'annuaire lui attribue son identifiant.",
          send_email:
            "Il porte le mot de passe du compte. Sans identifiant saisi, la personne se connecte avec ce mot de passe.",
          disabled:
            "Empêche la connexion à la messagerie, à l'espace documentaire et à l'annuaire. Réversible : rien n'est supprimé, la personne retrouve tout en l'état.",
        },
        errors: {
          already_exists:
            "Un compte existe déjà pour cette adresse, peut-être désactivé. Retrouvez-le dans la liste des utilisateurs pour le modifier.",
        },
      },
      import: {
        mode_keycloak:
          "Laisser le fournisseur d'identité fabriquer l'identifiant (l'identifiant du fichier devient le nom d'utilisateur Keycloak)",
      },
    },
  },
};
