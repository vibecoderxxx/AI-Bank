import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

const isNative = Platform.OS === "ios" || Platform.OS === "android";

const safe = (fn: () => Promise<unknown>) => {
  if (!isNative) return;
  fn().catch(() => {});
};

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const haptics = {
  tap: () => safe(() => Haptics.selectionAsync()),

  light: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  medium: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  heavy: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),

  success: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  error: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),

  moneySent: () =>
    safe(async () => {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      await wait(90);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await wait(110);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }),

  moneyReceived: () =>
    safe(async () => {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await wait(70);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await wait(70);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      await wait(120);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }),

  moneyRequested: () =>
    safe(async () => {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await wait(80);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }),

  cardSwipe: () =>
    safe(async () => {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await wait(40);
      await Haptics.selectionAsync();
    }),

  cardLock: () =>
    safe(async () => {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      await wait(80);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }),

  unlock: () =>
    safe(async () => {
      await Haptics.selectionAsync();
      await wait(60);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }),

  scanComplete: () =>
    safe(async () => {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await wait(60);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }),

  copy: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),

  delete: () =>
    safe(async () => {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      await wait(50);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }),

  toggle: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),

  buttonPress: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),

  keypad: () => safe(() => Haptics.selectionAsync()),

  send: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
};

export type Haptic = typeof haptics;
