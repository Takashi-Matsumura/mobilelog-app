export type VoiceResult = {
  text: string;
  source: "speech-api" | "server-asr";
};

/**
 * 音声入力の実装を切り替え可能にする契約。
 * - start() は同期呼び出しであること。iOS では recognition.start() を
 *   ユーザジェスチャ内で同期的に呼ぶ必要があるため（warmUp() で権限だけ
 *   先に済ませておき、start() 自体は待たせない）。
 * - stop() は失敗時に reject する。呼び出し側（use-voice-input）が
 *   フォールバック戦略への切り替えを判断する。
 */
export interface VoiceInputStrategy {
  readonly id: "speech-api" | "server-asr";
  isSupported(): boolean;
  warmUp(): Promise<void>;
  start(): void;
  stop(): Promise<VoiceResult>;
  cancel(): void;
  dispose(): void;
}
