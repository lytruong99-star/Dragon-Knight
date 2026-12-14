import { useEffect, useRef } from 'react';
import { session } from '../game/session';
import { audio } from '../audio/audio';
import { useGame } from './common';
import { TitleScreen } from './screens/Title';
import { CreateCharacter } from './screens/CreateCharacter';
import { WorldHud } from './hud/WorldHud';
import { BattleHud } from './hud/BattleHud';
import { ResultScreen } from './screens/Result';
import { NpcDialog } from './screens/NpcDialog';
import { QuestDone } from './screens/QuestDone';
import { Loading } from './screens/Loading';
import { Toasts } from './hud/Toasts';
import { PanelHost } from './panels/PanelHost';

export function App() {
  const s = useGame();
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    session.attach(stageRef.current!, canvasRef.current!);
    void session.boot();
    const unlock = () => audio.unlock();
    window.addEventListener('pointerdown', unlock, { capture: true });
    window.addEventListener('keydown', unlock, { capture: true });
    return () => { window.removeEventListener('pointerdown', unlock, { capture: true }); window.removeEventListener('keydown', unlock, { capture: true }); };
  }, []);

  const ui = s.ui;
  return (
    <>
      <div className="stage" ref={stageRef}><canvas ref={canvasRef} /></div>
      <div className={`ui-root screen-${ui.screen}`}>
        {ui.screen === 'boot' && <div className="boot-splash"><h1 className="logo">Tàn Lửa Long Vực</h1></div>}
        {ui.screen === 'title' && <TitleScreen />}
        {ui.screen === 'create' && <CreateCharacter />}
        {ui.screen === 'world' && s.save && !ui.loading && <WorldHud />}
        {ui.screen === 'battle' && ui.battle && <BattleHud />}
        {ui.result && <ResultScreen />}
        {ui.dialog && <NpcDialog />}
        {ui.questDone && <QuestDone />}
        {ui.panel && s.save && <PanelHost />}
        {ui.loading && <Loading />}
        {ui.error && (
          <div className="modal-wrap"><div className="modal ornate"><h3>Lỗi</h3><p>{ui.error}</p><button className="btn btn-primary" onClick={() => { ui.error = null; void s.toTitle(); }}>Về màn hình chính</button></div></div>
        )}
        <Toasts />
      </div>
    </>
  );
}
