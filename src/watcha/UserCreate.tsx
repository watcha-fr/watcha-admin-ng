import {
  BooleanInput,
  Create,
  CreateProps,
  FormDataConsumer,
  SimpleForm,
  TextInput,
  email,
  maxLength,
  regex,
  required,
  useCreate,
  useNotify,
  useRedirect,
  useTranslate,
} from "react-admin";

import { useDocTitle } from "../components/hooks/useDocTitle";
import { User } from "../providers/types";
import { userCreateErrorMessage } from "./users";

export const WatchaUserCreate = (props: CreateProps) => {
  // The identifier is optional: given, it pre-provisions an account that already exists in the directory.
  const validateOptionalUser = [maxLength(253), regex(/^[a-z0-9._=\-+/]+$/, "ketesa.users.invalid_user_id")];
  const validateEmail = [required(), email(), maxLength(255)];
  const translate = useTranslate();
  const notify = useNotify();
  const redirect = useRedirect();
  const [create] = useCreate();

  useDocTitle(translate("ra.action.create_item", { item: translate("resources.users.name", { smart_count: 1 }) }));

  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  const onSubmit = (data: Record<string, any>) =>
    create(
      "users",
      { data },
      {
        onSuccess: (record: User) => {
          notify("ra.notification.created", { messageArgs: { smart_count: 1 } });
          redirect(() => `users/${encodeURIComponent(record.id as string)}`);
        },
        onError: (error: unknown) => notify(userCreateErrorMessage(error), { type: "error" }),
      }
    );

  return (
    <Create {...props}>
      <SimpleForm onSubmit={onSubmit}>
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
