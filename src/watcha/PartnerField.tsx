// Partner flag of a user: empty until the server's Synapse sends is_partner (Watcha patch), rather than a false "no".

import { BooleanField, useRecordContext } from "react-admin";

export const PartnerField = () => {
  const record = useRecordContext();
  return record?.is_partner === undefined ? null : <BooleanField source="is_partner" />;
};
