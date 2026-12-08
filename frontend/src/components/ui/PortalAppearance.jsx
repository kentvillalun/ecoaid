import { cookies } from "next/headers";
import { decodeJwt } from "jose";
import { appearanceScript } from "@/lib/appearance";
import { AppearanceSync } from "./AppearanceSync";

// The id only names the saved setting. proxy.js and the API check the token.
const readAccountId = (token) => {
  try {
    return token ? decodeJwt(token).id : null;
  } catch {
    return null;
  }
};

export const PortalAppearance = async ({ cookieName, children }) => {
  const cookieStore = await cookies();
  const accountId = readAccountId(cookieStore.get(cookieName)?.value);

  return (
    <AppearanceSync accountId={accountId}>
      <script dangerouslySetInnerHTML={{ __html: appearanceScript(accountId) }} />
      {children}
    </AppearanceSync>
  );
};
