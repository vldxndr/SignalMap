import esriId from '@arcgis/core/identity/IdentityManager';
import OAuthInfo from '@arcgis/core/identity/OAuthInfo';
import { environment } from '../../environments/environment';

/**
 * Acces la Feature Service-uri PRIVATE din ArcGIS Online fără API key.
 *
 * Conturile publice ArcGIS Online nu pot expune Feature Service-uri accesibile cu API key,
 * așa că aplicația se autentifică (OAuth 2.0) cu contul ArcGIS al echipei. Straturile
 * găzduite în ArcGIS Online sunt încărcate doar după conectare; până atunci se folosesc
 * datele locale (GeoJSON) sau serviciile OGC (GeoServer).
 *
 * Configurare: environment.arcgis.oauthAppId = Client ID-ul unei aplicații OAuth
 * (ArcGIS Online → Content → New item → Developer credentials → OAuth credentials),
 * cu Redirect URL-urile http://localhost:4200 și URL-ul de Firebase Hosting.
 */

const portalUrl = () => (environment.arcgis.portalUrl || 'https://www.arcgis.com').replace(/\/$/, '');
const sharingUrl = () => `${portalUrl()}/sharing`;

let signedInUser: string | null = null;

export function arcgisOAuthEnabled(): boolean {
  return !!environment.arcgis.oauthAppId;
}

/** Utilizatorul ArcGIS conectat (sau null). */
export function arcgisUser(): string | null {
  return signedInUser;
}

/**
 * Se apelează o singură dată, înainte de pornirea aplicației: înregistrează aplicația OAuth
 * și preia sesiunea existentă (inclusiv răspunsul de la redirect-ul de autentificare).
 */
export async function initArcgisAuth(): Promise<void> {
  if (!arcgisOAuthEnabled()) return;
  esriId.registerOAuthInfos([
    new OAuthInfo({
      appId: environment.arcgis.oauthAppId,
      portalUrl: portalUrl(),
      popup: false, // redirect complet: nu necesită pagină de callback separată
    }),
  ]);
  try {
    const cred = await esriId.checkSignInStatus(sharingUrl());
    signedInUser = cred.userId;
  } catch {
    signedInUser = null; // neconectat: straturile private rămân ascunse
  }
}

/** Redirecționează către pagina de login ArcGIS Online; revine apoi în aplicație. */
export async function arcgisSignIn(): Promise<void> {
  const cred = await esriId.getCredential(sharingUrl());
  signedInUser = cred.userId;
}

export function arcgisSignOut(): void {
  esriId.destroyCredentials();
  signedInUser = null;
  window.location.reload();
}

/**
 * Poate fi adăugat acum un strat găzduit în ArcGIS Online?
 * - cu API key: da (serviciu public sau partajat cu cheia);
 * - cu OAuth configurat: doar după conectare (serviciile sunt private);
 * - altfel: da (presupunem serviciu public).
 */
export function canUseArcgisHostedLayers(): boolean {
  if (environment.arcgis.apiKey) return true;
  if (arcgisOAuthEnabled()) return !!signedInUser;
  return true;
}
