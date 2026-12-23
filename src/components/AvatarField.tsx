import { get } from "lodash";
import { useEffect, useState } from "react"; // watcha+

import { Avatar } from "@mui/material";
import { useRecordContext } from "react-admin";

import { defaultAvatarSx, initialOf } from "../watcha/defaultAvatar"; // watcha+
import { authenticatedThumbnail } from "../watcha/identity"; // watcha+

const AvatarField = ({ source, ...rest }) => {
  const record = useRecordContext(rest);
  const src = get(record, source)?.toString();
  const { alt, classes, sizes, sx, variant } = rest;
  // watcha+ Synapse ne sert plus les médias sans jeton : vignette authentifiée tirée de avatar_url
  const mxc = record?.avatar_url as string | undefined;
  const [authSrc, setAuthSrc] = useState<string>();
  useEffect(() => {
    let alive = true;
    if (mxc)
      authenticatedThumbnail(mxc).then(url => {
        if (alive) setAuthSrc(url);
      });
    return () => {
      alive = false;
    };
  }, [mxc]);
  // Sans image, la lettre et la couleur d'Element.
  const id = String(record?.id ?? record?.name ?? "");
  const label = rest.initialFrom ?? record?.displayname ?? record?.name ?? record?.canonical_alias ?? id;
  // +watcha
  return (
    // watcha!
    <Avatar
      alt={alt}
      classes={classes}
      sizes={sizes}
      src={authSrc ?? src}
      sx={[defaultAvatarSx(id), ...(Array.isArray(sx) ? sx : [sx])]}
      variant={variant}
    >
      {initialOf(label)}
    </Avatar>
  );
};

export default AvatarField;
