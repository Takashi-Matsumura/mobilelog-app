"use client";

let sharedPermission: Promise<void> | null = null;

/**
 * 1画面に複数の音声入力フィールドが同時にマウントされても、マイク許可の
 * ダイアログは1回しか出さないための共有 Promise。
 * 拒否された場合はその Promise がそのままキャッシュされる（拒否後の再プロンプトは
 * ブラウザ側でも通常不可能なため、これは正しい挙動）。
 */
export function ensureMicPermission(): Promise<void> {
  if (!sharedPermission) {
    sharedPermission = navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
      // 許可を得るのが目的なのでトラックはすぐ止める
      // （iOS のオレンジ色の録音インジケータを出しっぱなしにしない）。
      stream.getTracks().forEach((track) => track.stop());
    });
  }
  return sharedPermission;
}
