import AssignmentIndIcon from "@mui/icons-material/AssignmentInd";
import ContactMailIcon from "@mui/icons-material/ContactMail";
import DevicesIcon from "@mui/icons-material/Devices";
import GetAppIcon from "@mui/icons-material/GetApp";
import UserIcon from "@mui/icons-material/Group";
import NotificationsIcon from "@mui/icons-material/Notifications";
import PermMediaIcon from "@mui/icons-material/PermMedia";
import PersonPinIcon from "@mui/icons-material/PersonPin";
import SettingsInputComponentIcon from "@mui/icons-material/SettingsInputComponent";
import SearchIcon from "@mui/icons-material/Search";
import ViewListIcon from "@mui/icons-material/ViewList";
import { InputAdornment } from "@mui/material";
import {
  ArrayField,
  ArrayInput,
  BooleanField,
  BooleanInput,
  BulkDeleteButton,
  Button,
  Create,
  CreateButton,
  ColumnsButton,
  CreateProps,
  DataTable,
  DateField,
  DeleteButton,
  Edit,
  EditProps,
  ExportButton,
  FormTab,
  List,
  ListProps,
  NumberField,
  Pagination,
  PasswordInput,
  ReferenceField,
  ReferenceManyField,
  ResourceProps,
  SaveButton,
  SelectInput,
  SimpleForm,
  SimpleFormIterator,
  TabbedForm,
  TabbedFormTabs,
  TextField,
  TextInput,
  Toolbar,
  TopToolbar,
  maxLength,
  regex,
  required,
  useCreatePath,
  useListContext,
  useRecordContext,
  useTranslate,
} from "react-admin";
import { Link } from "react-admin"; // watcha+

import AvatarField from "../components/AvatarField";
import { ServerNoticeBulkButton, ServerNoticeButton } from "../components/ServerNotices";
import { DATE_FORMAT } from "../components/date";
import { DeviceRemoveButton } from "../components/devices";
import { MediaIDField, ProtectMediaButton, QuarantineMediaButton } from "../components/media";
import { BackButton } from "../watcha/BackButton"; // watcha+
import { WatchaUserCreate } from "../watcha/UserCreate"; // watcha+
import { WatchaUserOverview } from "../watcha/UserOverview"; // watcha+
import { PartnerField } from "../watcha/PartnerField"; // watcha+
import { WatchaEraseConfirmContent } from "../watcha/EraseConfirm"; // watcha+
import { watchaUserExporter } from "../watcha/userExport"; // watcha+

const choices_medium = [
  { id: "email", name: "resources.users.email" },
  { id: "msisdn", name: "resources.users.msisdn" },
];

const choices_type = [
  { id: "bot", name: "bot" },
  { id: "support", name: "support" },
];

const UserListActions = () => {
  const { isPending, total } = useListContext();

  return (
    <TopToolbar>
      <ColumnsButton /> {/* watcha+ */}
      <CreateButton />
      <ExportButton disabled={isPending || total === 0} maxResults={10000} />
      <Button component={Link} to="/import_users" label="watcha.users.csv_import">
        {/* watcha! le `to` seul ne donne pas d'adresse au lien */}
        <GetAppIcon sx={{ transform: "rotate(180deg)", fontSize: "20px" }} />
      </Button>
    </TopToolbar>
  );
};

const UserPagination = () => <Pagination rowsPerPageOptions={[10, 25, 50, 100, 500, 1000]} />;

// watcha+ menus titrés : recherche, comptes, type, dernière connexion ; les colonnes se choisissent à part
const INACTIVE_CHOICES = [30, 90, 180, 365].map(days => ({
  id: days,
  name: `watcha.users.filters.inactive_${days}`,
}));
const ACCOUNT_CHOICES = ["with_disabled", "disabled", "deleted", "all"].map(id => ({
  id,
  name: `watcha.users.filters.accounts_${id}`,
}));
const TYPE_CHOICES = ["internal", "partners"].map(id => ({
  id,
  name: `watcha.users.filters.type_${id}`,
}));

const FILTER_MENU = {
  helperText: false,
  alwaysOn: true,
  slotProps: { select: { displayEmpty: true }, inputLabel: { shrink: true } },
} as const;

// même hauteur et même titre que les menus ; le texte d'aide se traduit ici, TextInput ne traduit pas le placeholder
const UserSearchInput = ({ source }: { source: string; alwaysOn?: boolean }) => {
  const translate = useTranslate();
  return (
    <TextInput
      source={source}
      label="watcha.users.filters.search"
      placeholder={translate("watcha.users.filters.search_placeholder")}
      helperText={false}
      sx={{ minWidth: 260 }}
      slotProps={{
        inputLabel: { shrink: true },
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <SearchIcon color="disabled" />
            </InputAdornment>
          ),
        },
      }}
    />
  );
};

const userFilters = [
  <UserSearchInput source="name" alwaysOn />,
  // locked = « Désactivé », deactivated = compte supprimé (vocabulaire de la fiche)
  <SelectInput
    {...FILTER_MENU}
    label="watcha.users.filters.accounts"
    source="accounts"
    choices={ACCOUNT_CHOICES}
    emptyText="watcha.users.filters.accounts_active"
    sx={{ minWidth: 220 }}
  />,
  <SelectInput
    {...FILTER_MENU}
    label="watcha.users.filters.type"
    source="type"
    choices={TYPE_CHOICES}
    emptyText="watcha.users.filters.type_all"
    sx={{ minWidth: 170 }}
  />,
  // comptes à relancer : plus vus depuis N jours, ou jamais vus
  <SelectInput
    {...FILTER_MENU}
    label="watcha.users.filters.inactive_since"
    source="inactive_days"
    choices={INACTIVE_CHOICES}
    emptyText="watcha.users.filters.inactive_any"
    sx={{ minWidth: 220 }}
  />,
];
// +watcha

// watcha+ confirmation explicite : Nextcloud et Keycloak sont supprimés aussi
const WatchaBulkEraseButton = () => {
  const { selectedIds = [] } = useListContext();
  return (
    <BulkDeleteButton
      label="resources.users.action.erase"
      confirmTitle="watcha.users.erase.title"
      confirmContent={<WatchaEraseConfirmContent count={Math.max(selectedIds.length, 1)} />}
      mutationMode="pessimistic"
    />
  );
};
// +watcha

const UserBulkActionButtons = () => (
  <>
    <ServerNoticeBulkButton />
    <WatchaBulkEraseButton />
  </>
);

// watcha+ largeurs stables : sans ça, la table se recalcule sur le contenu de chaque page
const USER_LIST_COLUMNS = {
  "& th, & .column-creation_ts, & .column-last_seen_ts": { whiteSpace: "nowrap" },
  "& td.column-id": { maxWidth: 260, overflowWrap: "anywhere" },
  "& td.column-displayname": { maxWidth: 260, overflowWrap: "anywhere" },
};
// +watcha

// watcha+ colonnes au choix (bouton « Colonnes »), Désactivé et Supprimé masquées d'abord
const UserDataTable = () => (
  <DataTable
    bulkActionButtons={<UserBulkActionButtons />}
    rowClick="edit"
    sx={USER_LIST_COLUMNS}
    hiddenColumns={["locked", "deactivated"]}
  >
    <DataTable.Col source="avatar_src" label="resources.users.fields.avatar">
      <AvatarField source="avatar_src" sx={{ height: "40px", width: "40px" }} />
    </DataTable.Col>
    <DataTable.Col source="id" />
    <DataTable.Col source="displayname" />
    {/* watcha! Partenaire à la place de Visiteur (pas d'invités sur Watcha) */}
    <DataTable.Col source="is_partner" label="watcha.users.fields.partner" disableSort>
      <PartnerField />
    </DataTable.Col>
    <DataTable.Col source="admin" field={BooleanField} />
    {/* watcha! même vocabulaire que la fiche */}
    <DataTable.Col source="locked" field={BooleanField} label="watcha.users.fields.disabled" />
    <DataTable.Col source="deactivated" field={BooleanField} label="watcha.users.fields.deleted" />
    {/* watcha! colonne « Effacé » retirée : Synapse ne trie pas sur erased (400) */}
    <DataTable.Col source="creation_ts" label="resources.users.fields.creation_ts_ms">
      <DateField source="creation_ts" showTime options={DATE_FORMAT} />
    </DataTable.Col>
    <DataTable.Col source="last_seen_ts" label="watcha.users.fields.last_seen">
      <DateField source="last_seen_ts" showTime options={DATE_FORMAT} emptyText="watcha.users.never_seen" />
    </DataTable.Col>
  </DataTable>
);
// +watcha

export const UserList = (props: ListProps) => (
  <List
    {...props}
    filters={userFilters}
    exporter={watchaUserExporter} // watcha+ e-mail, domaine et salons
    sx={{
      "& .RaList-actions": { alignItems: "center", flexWrap: "wrap" },
      "& .RaList-actions form": { alignItems: "center", flex: "1 1 100%", order: 2 },
      "& .RaList-actions > :not(form)": { order: 1, marginLeft: "auto" },
    }} // watcha+ boutons en haut à droite, filtres sur toute la largeur en dessous
    sort={{ field: "name", order: "ASC" }}
    actions={<UserListActions />}
    pagination={<UserPagination />}
  >
    <UserDataTable />
  </List>
);

const validateUser = [required(), maxLength(253), regex(/^[a-z0-9._=\-/]+$/, "synapseadmin.users.invalid_user_id")];
const validateAddress = [required(), maxLength(255)];

const UserEditActions = () => {
  const record = useRecordContext();
  const translate = useTranslate();

  return (
    <TopToolbar>
      <BackButton to="/users" /> {/* watcha+ */}
      {!record?.deactivated && <ServerNoticeButton />}
      <DeleteButton
        label="resources.users.action.erase"
        confirmTitle={translate("watcha.users.erase.title", { smart_count: 1 })} // watcha!
        confirmContent={<WatchaEraseConfirmContent />} // watcha+
        mutationMode="pessimistic"
      />
    </TopToolbar>
  );
};

export const UserCreate = (props: CreateProps) => (
  <Create {...props} redirect="edit">
    <SimpleForm>
      <TextInput source="id" autoComplete="off" validate={validateUser} />
      <TextInput source="displayname" validate={maxLength(256)} />
      <PasswordInput source="password" autoComplete="new-password" validate={maxLength(512)} />
      <SelectInput source="user_type" choices={choices_type} translateChoice={false} resettable />
      <BooleanInput source="admin" />
      <ArrayInput source="threepids">
        <SimpleFormIterator disableReordering>
          <SelectInput source="medium" choices={choices_medium} validate={required()} />
          <TextInput source="address" validate={validateAddress} />
        </SimpleFormIterator>
      </ArrayInput>
      <ArrayInput source="external_ids" label="synapseadmin.users.tabs.sso">
        <SimpleFormIterator disableReordering>
          <TextInput source="auth_provider" validate={required()} />
          <TextInput source="external_id" label="resources.users.fields.id" validate={required()} />
        </SimpleFormIterator>
      </ArrayInput>
    </SimpleForm>
  </Create>
);

const UserTitle = () => {
  const record = useRecordContext();
  const translate = useTranslate();

  return (
    <span>
      {translate("resources.users.name", {
        smart_count: 1,
      })}{" "}
      {record ? `"${record.displayname}"` : ""}
    </span>
  );
};

// watcha+ seul « Effacer les données » (en haut) supprime : pas de second bouton à côté d'Enregistrer
const UserEditToolbar = () => (
  <Toolbar>
    <SaveButton />
  </Toolbar>
);
// +watcha

export const UserEdit = (props: EditProps) => {
  const translate = useTranslate();
  const createPath = useCreatePath();

  return (
    <Edit {...props} title={<UserTitle />} actions={<UserEditActions />} mutationMode="pessimistic">
      {/* watcha! fiche en deux colonnes (mise en page Ketesa), onglets défilants */}
      <TabbedForm
        toolbar={<UserEditToolbar />}
        tabs={<TabbedFormTabs variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile />}
      >
        <FormTab label={translate("resources.users.name", { smart_count: 1 })} icon={<PersonPinIcon />}>
          <WatchaUserOverview />
        </FormTab>

        <FormTab label="resources.users.threepid" icon={<ContactMailIcon />} path="threepid">
          <ArrayInput source="threepids">
            <SimpleFormIterator disableReordering>
              <SelectInput source="medium" choices={choices_medium} />
              <TextInput source="address" />
            </SimpleFormIterator>
          </ArrayInput>
        </FormTab>

        <FormTab label="synapseadmin.users.tabs.sso" icon={<AssignmentIndIcon />} path="sso">
          <ArrayInput source="external_ids" label={false}>
            <SimpleFormIterator disableReordering>
              <TextInput source="auth_provider" validate={required()} />
              <TextInput source="external_id" label="resources.users.fields.id" validate={required()} />
            </SimpleFormIterator>
          </ArrayInput>
        </FormTab>

        <FormTab label={translate("resources.devices.name", { smart_count: 2 })} icon={<DevicesIcon />} path="devices">
          <ReferenceManyField reference="devices" target="user_id" label={false}>
            <DataTable>
              <DataTable.Col source="device_id" />
              <DataTable.Col source="display_name" />
              <DataTable.Col source="last_seen_ip" />
              <DataTable.Col source="last_seen_ts">
                <DateField source="last_seen_ts" showTime options={DATE_FORMAT} />
              </DataTable.Col>
              <DataTable.Col>
                <DeviceRemoveButton />
              </DataTable.Col>
            </DataTable>
          </ReferenceManyField>
        </FormTab>

        <FormTab label="resources.connections.name" icon={<SettingsInputComponentIcon />} path="connections">
          <ReferenceField reference="connections" source="id" label={false} link={false}>
            <ArrayField source="devices[].sessions[0].connections" label="resources.connections.name">
              <DataTable bulkActionButtons={false}>
                <DataTable.Col source="ip" />
                <DataTable.Col source="last_seen">
                  <DateField source="last_seen" showTime options={DATE_FORMAT} />
                </DataTable.Col>
                <DataTable.Col source="user_agent" />
              </DataTable>
            </ArrayField>
          </ReferenceField>
        </FormTab>

        <FormTab
          label={translate("resources.users_media.name", { smart_count: 2 })}
          icon={<PermMediaIcon />}
          path="media"
        >
          <ReferenceManyField
            reference="users_media"
            target="user_id"
            label={false}
            pagination={<UserPagination />}
            perPage={50}
            sort={{ field: "created_ts", order: "DESC" }}
          >
            <DataTable>
              <DataTable.Col source="media_id" field={MediaIDField} />
              <DataTable.Col source="created_ts">
                <DateField source="created_ts" showTime options={DATE_FORMAT} />
              </DataTable.Col>
              <DataTable.Col source="last_access_ts">
                <DateField source="last_access_ts" showTime options={DATE_FORMAT} />
              </DataTable.Col>
              <DataTable.Col source="media_length" field={NumberField} />
              <DataTable.Col source="media_type" />
              <DataTable.Col source="upload_name" />
              <DataTable.Col source="quarantined_by" />
              <DataTable.Col label="resources.quarantine_media.action.name">
                <QuarantineMediaButton label="resources.quarantine_media.action.name" />
              </DataTable.Col>
              <DataTable.Col label="resources.users_media.fields.safe_from_quarantine">
                <ProtectMediaButton label="resources.users_media.fields.safe_from_quarantine" />
              </DataTable.Col>
              <DataTable.Col>
                <DeleteButton mutationMode="pessimistic" redirect={false} />
              </DataTable.Col>
            </DataTable>
          </ReferenceManyField>
        </FormTab>

        <FormTab label={translate("resources.rooms.name", { smart_count: 2 })} icon={<ViewListIcon />} path="rooms">
          <ReferenceManyField reference="joined_rooms" target="user_id" label={false}>
            <DataTable rowClick={id => createPath({ resource: "rooms", id, type: "show" })} bulkActionButtons={false}>
              <DataTable.Col source="id" label="resources.rooms.fields.room_id" />
              <DataTable.Col label="resources.rooms.fields.name">
                <ReferenceField source="id" reference="rooms" link={false}>
                  <TextField source="name" />
                </ReferenceField>
              </DataTable.Col>
            </DataTable>
          </ReferenceManyField>
        </FormTab>

        <FormTab
          label={translate("resources.pushers.name", { smart_count: 2 })}
          icon={<NotificationsIcon />}
          path="pushers"
        >
          <ReferenceManyField reference="pushers" target="user_id" label={false}>
            <DataTable bulkActionButtons={false}>
              <DataTable.Col source="kind" />
              <DataTable.Col source="app_display_name" />
              <DataTable.Col source="app_id" />
              <DataTable.Col source="data.url" />
              <DataTable.Col source="device_display_name" />
              <DataTable.Col source="lang" />
              <DataTable.Col source="profile_tag" />
              <DataTable.Col source="pushkey" />
            </DataTable>
          </ReferenceManyField>
        </FormTab>
      </TabbedForm>
    </Edit>
  );
};

const resource = {
  name: "users",
  icon: UserIcon,
  list: UserList,
  edit: UserEdit,
  create: WatchaUserCreate, // watcha! (était UserCreate)
  recordRepresentation: (record: { displayname?: string; id: string }) => record.displayname || record.id,
} satisfies ResourceProps;

export default resource;
