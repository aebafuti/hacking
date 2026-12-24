import '@fontsource/zen-kaku-gothic-new/500.css';
import '@fontsource/zen-kaku-gothic-new/700.css';
import './styles/main.css';
import { Game } from '@/game/Game';
import { AudioManager } from '@/audio/AudioManager';
import { voiceFiles, voiceFilesOf } from '@/data/lines';
import { TitleScreen } from '@/ui/TitleScreen';

const app = document.querySelector<HTMLDivElement>('#app')!;
const stage = document.createElement('div');
stage.id = 'stage';
app.appendChild(stage);

const audio = new AudioManager();
void audio.loadAll(voiceFiles(), voiceFilesOf('start'));

const game = new Game(stage, audio);

// タイトル画面をタップしたらゲーム開始（このタップで音声も有効になる）
new TitleScreen(stage, () => {
  audio.unlock();
  audio.play('gameStart');
  game.start();
});
