import {
  google,
  drive_v3,
} from "googleapis";

import { db } from "./supabase";
import { decryptText } from "./crypto";

export function oauthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
}

export function driveAuthUrl(
  state: string
) {
  return oauthClient().generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: true,
    state,

    // Read existing studio folders/photos + upload/create files
    scope: [
      "https://www.googleapis.com/auth/drive.readonly",
      "https://www.googleapis.com/auth/drive.file",
    ],
  });
}

export async function getDriveForAdmin(
  uid: string
): Promise<drive_v3.Drive> {
  const { data, error } =
    await db()
      .from("drive_connections")
      .select("refresh_token")
      .eq("user_id", uid)
      .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  const connection =
    data as
      | {
          refresh_token:
            | string
            | null;
        }
      | null;

  if (!connection?.refresh_token) {
    throw new Error(
      "Google Drive is not connected."
    );
  }

  const client = oauthClient();

  client.setCredentials({
    refresh_token: decryptText(
      connection.refresh_token
    ),
  });

  return google.drive({
    version: "v3",
    auth: client,
  });
}

export async function listDriveFolders(
  uid: string,
  parentId = "root"
) {
  const drive =
    await getDriveForAdmin(uid);

  const folders: Array<{
    id: string;
    name: string;
  }> = [];

  let pageToken:
    | string
    | undefined;

  do {
    const response =
      await drive.files.list({
        q: `'${parentId.replaceAll(
          "'",
          "\\'"
        )}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`,

        fields:
          "nextPageToken,files(id,name)",

        orderBy: "name",
        pageSize: 1000,
        pageToken,
      });

    for (
      const folder of
        response.data.files || []
    ) {
      if (
        folder.id &&
        folder.name
      ) {
        folders.push({
          id: folder.id,
          name: folder.name,
        });
      }
    }

    pageToken =
      response.data.nextPageToken ||
      undefined;
  } while (pageToken);

  return folders;
}
export async function verifyDriveConnection(
  uid: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const { data, error } =
      await db()
        .from("drive_connections")
        .select("refresh_token")
        .eq("user_id", uid)
        .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    const token = (
      data as
        | {
            refresh_token:
              | string
              | null;
          }
        | null
    )?.refresh_token;

    if (!token) {
      return {
        ok: false,
        error: "Google Drive is not connected.",
      };
    }

    const client = oauthClient();

    client.setCredentials({
      refresh_token:
        decryptText(token),
    });

    const result =
      await client.getAccessToken();

    if (!result.token) {
      return {
        ok: false,
        error:
          "Google Drive authorization expired.",
      };
    }

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Google Drive connection failed.",
    };
  }
}

export async function getDriveForGallery(): Promise<drive_v3.Drive> {
  const { data, error } = await db()
    .from("drive_connections")
    .select("refresh_token")
    .eq("connected", true)
    .order("updated_at", {
      ascending: false,
    })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  const connection = data as
    | {
        refresh_token: string | null;
      }
    | null;

  if (!connection?.refresh_token) {
    throw new Error(
      "Google Drive is not connected."
    );
  }

  const client = oauthClient();

  client.setCredentials({
    refresh_token: decryptText(
      connection.refresh_token
    ),
  });

  return google.drive({
    version: "v3",
    auth: client,
  });
}