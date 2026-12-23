import AssignmentIndIcon from "@mui/icons-material/AssignmentInd";
import ContactMailIcon from "@mui/icons-material/ContactMail";
import DevicesIcon from "@mui/icons-material/Devices";
import GetAppIcon from "@mui/icons-material/GetApp";
import UserIcon from "@mui/icons-material/Group";
import NotificationsIcon from "@mui/icons-material/Notifications";
import PermMediaIcon from "@mui/icons-material/PermMedia";
import PersonPinIcon from "@mui/icons-material/PersonPin";
import SettingsInputComponentIcon from "@mui/icons-material/SettingsInputComponent";
import ViewListIcon from "@mui/icons-material/ViewList";
import {
  ArrayField,
  ArrayInput,
  BooleanField,
  BooleanInput,
  BooleanInputProps,
  BulkDeleteButton,
  Button,
  Create,
  CreateButton,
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
  SearchInput,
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

import { useWatch } from "react-hook-form"; // watcha+

import AvatarField from "../components/AvatarField";
import { ServerNoticeBulkButton, ServerNoticeButton } from "../components/ServerNotices";
import { DATE_FORMAT } from "../components/date";
import { DeviceRemoveButton } from "../components/devices";
import { MediaIDField, ProtectMediaButton, QuarantineMediaButton } from "../components/media";
import { WatchaUserCreate } from "../watcha/UserCreate"; // watcha+
import { WatchaUserOverview } from "../watcha/UserOverview"; // watcha+
import { PartnerField } from "../watcha/PartnerField"; // watcha+
import { WatchaEraseConfirmContent } from "../watcha/EraseConfirm"; // watcha+
import { FilterCaption } from "../watcha/FilterCaption"; // watcha+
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
      <CreateButton />
      <ExportButton disabled={isPending || total === 0} maxResults={10000} />
      <Button to="/import_users" label="watcha.users.csv_import">
        <GetAppIcon sx={{ transform: "rotate(180deg)", fontSize: "20px" }} />
      </Button>
    </TopToolbar>
  );
};

const UserPagination = () => <Pagination rowsPerPageOptions={[10, 25, 50, 100, 500, 1000]} />;

// watcha+
const INACTIVE_CHOICES = [30, 90, 180, 365].map(days => ({
  id: days,
  name: `watcha.users.filters.inactive_${days}`,
}));
const STATUS_CHOICES = [
  { id: "disabled", name: "watcha.users.filters.status_disabled" },
  { id: "deleted", name: "watcha.users.filters.status_deleted" },
];

// un statut choisi l'emporte sur les interrupteurs Désactivés et Supprimés : ils sont grisés
const StatusToggle = (props: BooleanInputProps) => {
  const statusOnly = useWatch({ name: "status_only" });
  return <BooleanInput {...props} disabled={!!statusOnly} />;
};
// +watcha

// watcha! une seule ligne : recherche, inactivité, puis « Afficher : » et trois interrupteurs courts
const userFilters = [
  <SearchInput source="name" alwaysOn />,
  // comptes à relancer : plus vus depuis N jours, ou sans trace (Synapse oublie les connexions après 28 j)
  <SelectInput
    label={false}
    hiddenLabel // même hauteur que la recherche : le texte affiché dit ce que filtre le menu
    source="inactive_days"
    choices={INACTIVE_CHOICES}
    emptyText="watcha.users.filters.inactive_any"
    helperText={false}
    slotProps={{ select: { displayEmpty: true } }}
    sx={{ minWidth: 260 }}
    alwaysOn
  />,
  <SelectInput
    label={false}
    hiddenLabel
    source="status_only"
    choices={STATUS_CHOICES}
    emptyText="watcha.users.filters.status_any"
    helperText={false}
    slotProps={{ select: { displayEmpty: true } }}
    sx={{ minWidth: 220 }}
    alwaysOn
  />,
  <FilterCaption source="__show" label="watcha.users.filters.show" alwaysOn />,
  <BooleanInput label="watcha.users.filters.show_partners" source="partners" helperText={false} alwaysOn />,
  // locked = « Désactivé », deactivated = compte supprimé (vocabulaire de la fiche)
  <StatusToggle label="watcha.users.filters.show_disabled" source="locked" helperText={false} alwaysOn />,
  <StatusToggle label="watcha.users.filters.show_deleted" source="deactivated" helperText={false} alwaysOn />,
];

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

// watcha+ une colonne n'apparaît que si son interrupteur « Afficher » est activé : sinon elle ne contiendrait que des « non »
const UserDataTable = () => {
  const { filterValues = {} } = useListContext();
  return (
    <DataTable
      bulkActionButtons={<UserBulkActionButtons />}
      rowClick="edit"
      sx={USER_LIST_COLUMNS} // watcha+
    >
      <DataTable.Col source="avatar_src" label="resources.users.fields.avatar">
        <AvatarField source="avatar_src" sx={{ height: "40px", width: "40px" }} />
      </DataTable.Col>
      <DataTable.Col source="id" />
      <DataTable.Col source="displayname" />
      {/* watcha! Partenaire à la place de Visiteur (pas d'invités sur Watcha) */}
      {filterValues.partners !== false && (
        <DataTable.Col source="is_partner" label="watcha.users.fields.partner" disableSort>
          <PartnerField />
        </DataTable.Col>
      )}
      <DataTable.Col source="admin" field={BooleanField} />
      {/* watcha! même vocabulaire que la fiche */}
      {filterValues.locked && (
        <DataTable.Col source="locked" field={BooleanField} label="watcha.users.fields.disabled" />
      )}
      {filterValues.deactivated && (
        <DataTable.Col source="deactivated" field={BooleanField} label="watcha.users.fields.deleted" />
      )}
      {/* watcha! colonne « Effacé » retirée : Synapse ne trie pas sur erased (400) */}
      <DataTable.Col source="creation_ts" label="resources.users.fields.creation_ts_ms">
        <DateField source="creation_ts" showTime options={DATE_FORMAT} />
      </DataTable.Col>
      {/* watcha+ */}
      <DataTable.Col source="last_seen_ts" label="watcha.users.fields.last_seen">
        <DateField source="last_seen_ts" showTime options={DATE_FORMAT} emptyText="watcha.users.never_seen" />
      </DataTable.Col>
    </DataTable>
  );
};
// +watcha

export const UserList = (props: ListProps) => (
  <List
    {...props}
    filters={userFilters}
    exporter={watchaUserExporter} // watcha+ e-mail, domaine et salons
    sx={{
      "& .RaList-actions, & .RaList-actions form": { alignItems: "center" },
      "& .RaList-actions form": { rowGap: 1 },
    }} // watcha+ filtres et boutons centrés, de l'air quand les filtres passent sur deux lignes
    filterDefaultValues={{ partners: true, deactivated: false, locked: false }}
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
