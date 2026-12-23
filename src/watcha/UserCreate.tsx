import CloseIcon from "@mui/icons-material/Close";
import {
  BooleanInput,
  Button,
  Create,
  CreateProps,
  FormDataConsumer,
  SaveButton,
  SimpleForm,
  TextInput,
  Toolbar,
  email,
  maxLength,
  regex,
  required,
  useCreate,
  useNotify,
  useRedirect,
} from "react-admin";
import { Link } from "react-admin";

import { userCreateErrorMessage } from "./users";

const CreateToolbar = () => (
  <Toolbar sx={{ gap: 1 }}>
    <SaveButton />
    <Button component={Link} to="/users" label="ra.action.cancel" size="medium">
      <CloseIcon />
    </Button>
  </Toolbar>
);

export const WatchaUserCreate = (props: CreateProps) => {
  // The identifier is optional: given, it pre-provisions an account that already exists in the directory.
  const validateOptionalUser = [maxLength(253), regex(/^[a-z0-9._=\-+/]+$/, "synapseadmin.users.invalid_user_id")];
  const validateEmail = [required(), email(), maxLength(255)];
  const notify = useNotify();
  const redirect = useRedirect();
  const [create] = useCreate();

  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  const onSubmit = (data: Record<string, any>) =>
    create(
      "users",
      { data },
      {
        onSuccess: (record: { id: unknown }) => {
          notify("ra.notification.created", { messageArgs: { smart_count: 1 } });
          redirect(() => `users/${encodeURIComponent(record.id as string)}`);
        },
        onError: (error: unknown) => notify(userCreateErrorMessage(error), { type: "error" }),
      }
    );

  return (
    <Create {...props} sx={{ "& .RaCreate-card": { maxWidth: 720 } }}>
      <SimpleForm onSubmit={onSubmit} toolbar={<CreateToolbar />}>
        <TextInput source="email" type="email" label="watcha.users.fields.email" validate={validateEmail} />
        <TextInput
          source="id"
          autoComplete="off"
          validate={validateOptionalUser}
          helperText="watcha.users.helper.optional_id"
        />
        <TextInput source="displayname" validate={maxLength(256)} />
        {/* The welcome email carries the password: it only makes sense for an account the hub creates. */}
        <FormDataConsumer>
          {({ formData }) =>
            !formData.id && (
              <BooleanInput
                source="send_email"
                label="watcha.users.fields.send_email"
                defaultValue={true}
                helperText="watcha.users.helper.send_email"
              />
            )
          }
        </FormDataConsumer>
        <BooleanInput source="admin" />
      </SimpleForm>
    </Create>
  );
};
