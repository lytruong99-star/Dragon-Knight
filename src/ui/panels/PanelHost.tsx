import { lazy, Suspense } from 'react';
import { useGame } from '../common';
import { CharacterPanel, BagPanel } from './CharacterBag';
import { PetsPanel, AlbumPanel, FormationPanel } from './Pets';
import { SkillsPanel, EmblemPanel, MountPanel, QuestsPanel, AchievementsPanel } from './Progress';
import { ShopPanel, ForgePanel, StoragePanel, FarmPanel, FashionPanel, GuildPanel, ArenaPanel } from './Services';
import { MapPanel, SettingsPanel } from './WorldSettings';

const DevPanel = lazy(() => import('./Dev').then((m) => ({ default: m.DevPanel })));

export function PanelHost() {
  const s = useGame();
  const close = () => s.openPanel(null);
  switch (s.ui.panel) {
    case 'character': return <CharacterPanel onClose={close} />;
    case 'bag': return <BagPanel onClose={close} />;
    case 'pets': return <PetsPanel onClose={close} />;
    case 'album': return <AlbumPanel onClose={close} />;
    case 'formation': return <FormationPanel onClose={close} />;
    case 'skills': return <SkillsPanel onClose={close} />;
    case 'emblem': return <EmblemPanel onClose={close} />;
    case 'mount': return <MountPanel onClose={close} />;
    case 'quests': return <QuestsPanel onClose={close} />;
    case 'achievements': return <AchievementsPanel onClose={close} />;
    case 'shop': return <ShopPanel onClose={close} />;
    case 'forge': return <ForgePanel onClose={close} />;
    case 'storage': return <StoragePanel onClose={close} />;
    case 'farm': return <FarmPanel onClose={close} />;
    case 'fashion': return <FashionPanel onClose={close} />;
    case 'guild': return <GuildPanel onClose={close} />;
    case 'arena': return <ArenaPanel onClose={close} />;
    case 'map': return <MapPanel onClose={close} />;
    case 'settings': return <SettingsPanel onClose={close} />;
    case 'dev': return <Suspense fallback={null}><DevPanel onClose={close} /></Suspense>;
    default: return null;
  }
}
