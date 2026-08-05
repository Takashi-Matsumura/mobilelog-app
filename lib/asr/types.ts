export interface TranscriptionProvider {
  readonly id: string;
  transcribe(audio: { data: ArrayBuffer; mimeType: string }): Promise<{ text: string }>;
}
