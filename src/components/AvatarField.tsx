import { get } from "lodash";
import { useEffect, useState } from "react"; // watcha+

import { Avatar } from "@mui/material";
import { useRecordContext } from "react-admin";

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
  // +watcha
  return <Avatar alt={alt} classes={classes} sizes={sizes} src={authSrc ?? src} sx={sx} variant={variant} />; // watcha!
};

export default AvatarField;
