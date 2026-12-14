/** Kiểu dữ liệu của assets/manifest.json (sinh bởi scripts/import-assets.mjs). */
export interface AssetEntry {
  id: string;
  category: string;
  file: string;
  version: number;
  pack: string;
  author: string;
  license: string;
  licenseUrl?: string;
  sourceUrl?: string;
  attribution?: string;
  tags: string[];
  bytes: number;
  triangles: number;
  skinned: boolean;
  animations: string[];
  textures: { name: string; mime: string; size: number }[];
  animLibrary?: string;
}

export interface AssetManifest {
  schemaVersion: number;
  project: string;
  generatedAt: string;
  assets: AssetEntry[];
}

let manifestP: Promise<AssetManifest> | null = null;
let manifest: AssetManifest | null = null;

export function assetBase() {
  return (import.meta.env?.BASE_URL ?? '/').replace(/\/$/, '') + '/';
}

export function loadManifest(): Promise<AssetManifest> {
  manifestP ??= fetch(assetBase() + 'assets/manifest.json')
    .then((r) => {
      if (!r.ok) throw new Error('Không tải được assets/manifest.json');
      return r.json();
    })
    .then((m: AssetManifest) => (manifest = m));
  return manifestP;
}

export function getManifest(): AssetManifest {
  if (!manifest) throw new Error('Manifest chưa được tải');
  return manifest;
}

export function assetEntry(id: string): AssetEntry | undefined {
  return manifest?.assets.find((a) => a.id === id);
}
